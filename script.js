/* HelpingPaws — 原生 JS + PocketBase */
(() => {
  'use strict';

  const pb = new PocketBase(window.location.origin);
  pb.autoCancellation(false);

  const $ = (sel) => document.querySelector(sel);
  const { t } = I18n;
  const state = { family: null, members: [], kids: [], chores: [], rewards: [], logs: [], today: [], kidId: localStorage.getItem('hp.kid'), tab: 'chores', busy: false };

  const me = () => pb.authStore.record;
  const kid = () => state.kids.find((k) => k.id === state.kidId);

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function celebrate(emoji) {
    const box = $('#burst');
    for (let i = 0; i < 14; i++) {
      const s = el('span', { textContent: i % 2 ? '🐾' : emoji });
      s.style.left = `${Math.random() * 92}%`;
      s.style.animationDelay = `${Math.random() * 0.35}s`;
      box.append(s);
      setTimeout(() => s.remove(), 2000);
    }
    const score = $('#score');
    score.classList.remove('pop');
    void score.offsetWidth; // 重新触发动画
    score.classList.add('pop');
  }

  function ask(text) {
    const d = $('#confirm');
    $('#confirm-text').textContent = text;
    d.returnValue = 'no';
    d.showModal();
    return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue === 'yes'), { once: true }));
  }

  // ---------- 家长验证 ----------
  // 页面默认只读。打卡、兑换、管理前要输当前账号的密码，之后半小时内免输；隔天重新输。
  const UNLOCK_MS = 30 * 60 * 1000;
  let lockTimer;

  function unlocked() {
    const saved = JSON.parse(localStorage.getItem('hp.unlock') || 'null');
    if (!saved || saved.id !== me()?.id) return false;
    const age = Date.now() - saved.at;
    return age >= 0 && age < UNLOCK_MS && new Date(saved.at).toDateString() === new Date().toDateString();
  }

  function renderLock() {
    clearTimeout(lockTimer);
    const open = unlocked();
    $('#lock-btn').hidden = !open;
    if (open) lockTimer = setTimeout(renderLock, 15000); // 到时间后收起“锁定”按钮
  }

  function lock() {
    localStorage.removeItem('hp.unlock');
    renderLock();
  }

  // 已验证返回 true；否则弹出密码框，取消返回 false
  // title 说明这次要做什么：unlockChore / unlockRedeem / unlockManage
  async function requireParent(title = 'unlockManage') {
    if (unlocked()) return true;
    $('#unlock-title').dataset.i18n = title;
    $('#unlock-title').textContent = t(title);
    const d = $('#unlock');
    $('#unlock-form').reset();
    $('#unlock-error').textContent = '';
    $('#unlock-account').textContent = me().email;
    d.returnValue = 'no';
    d.showModal();
    return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue === 'yes'), { once: true }));
  }

  let checking = false;
  async function submitUnlock(e) {
    e.preventDefault();
    if (checking) return;
    checking = true;
    const input = e.target.elements.password;
    const account = me();
    try {
      await pb.collection('parents').authWithPassword(account.email, input.value);
      if (!$('#unlock').open) return; // 验证期间已取消
      localStorage.setItem('hp.unlock', JSON.stringify({ id: account.id, at: Date.now() }));
      renderLock();
      $('#unlock').close('yes');
    } catch (err) {
      $('#unlock-error').textContent = t(err.status === 400 ? 'badPassword' : err.status === 429 ? 'tooManyLogin' : 'serverDown');
      input.select();
    } finally {
      checking = false;
    }
  }

  function fail(err) {
    console.error(err);
    if (err.status === 401 || err.status === 403) return logout('expired');
    if (err.status === 429) return toast(t('tooFast'));
    if (/limit_reached/i.test(err.response?.message)) return toast(t('errLimit'));
    if (err.status === 0) return toast(t('offline'));
    toast(t('failed'));
  }

  // ---------- 图标选择 ----------
  const FALLBACK = { chores: 'star', rewards: 'gift' };

  function pickIcon(set, current) {
    const d = $('#picker');
    $('#picker-grid').replaceChildren(...PawIcons.sets[set].map((key) => el('button', {
      type: 'button',
      className: `pick${key === current ? ' active' : ''}`,
      onclick: () => d.close(key),
    }, PawIcons.svg(key), el('span', { textContent: PawIcons.name(key) }))));
    d.returnValue = '';
    d.showModal();
    return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue), { once: true }));
  }

  function setFormIcon(form, key) {
    form.elements.icon.value = key;
    form.querySelector('[data-pick]').replaceChildren(PawIcons.svg(key));
  }

  // ---------- 数据 ----------
  async function loadAll() {
    const { token } = pb.authStore;
    const [family, members, kids, chores, rewards] = await Promise.all([
      pb.collection('families').getOne(me().family),
      pb.collection('parents').getFullList({ sort: '-is_owner,email' }),
      pb.collection('kids').getFullList({ sort: 'created' }),
      pb.collection('chores').getFullList({ sort: 'created' }),
      pb.collection('rewards').getFullList({ sort: 'cost' }),
    ]);
    if (token !== pb.authStore.token) return; // 期间退出或换了账号
    const invite = family.invite_code && new Date(family.invite_expires.replace(' ', 'T')) > new Date() ? family.invite_code : '';
    Object.assign(state, { family, members, invite, kids, chores, rewards });
    if (!kid()) state.kidId = kids[0]?.id || null;
    await loadKidLogs();
    if (token === pb.authStore.token) render();
  }

  async function loadKidLogs() {
    const id = state.kidId;
    if (!id) { state.logs = []; state.today = []; return; }
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const [recent, today] = await Promise.all([
      pb.collection('logs').getList(1, 50, { filter: pb.filter('kid_id = {:id}', { id }), sort: '-created' }),
      pb.collection('logs').getFullList({ filter: pb.filter('kid_id = {:id} && created >= {:t}', { id, t: midnight }) }),
    ]);
    if (id !== state.kidId) return; // 期间切换了小朋友
    state.logs = recent.items;
    state.today = today;
  }

  // 改积分和写记录放在一个事务里，要么都成功要么都失败
  async function changePoints(delta, title, choreId = '') {
    const batch = pb.createBatch();
    batch.collection('kids').update(state.kidId, delta > 0 ? { 'points+': delta } : { 'points-': -delta });
    batch.collection('logs').create({ kid_id: state.kidId, title, points_change: delta, chore_id: choreId });
    await batch.send();
  }

  // 防止连点：上一个操作完成前忽略新的点击
  async function exclusive(fn, title) {
    if (state.busy) return;
    state.busy = true;
    try { if (await requireParent(title)) await fn(); } catch (err) { fail(err); } finally { state.busy = false; }
  }

  // PawMeow.unlock 必须在点击的当下调用，不能等输完密码之后
  const doChore = (chore) => (PawMeow.unlock(), exclusive(async () => {
    if (!kid()) return;
    if (!(await ask(t('askChore', { name: kid().name, title: chore.title })))) return;
    await changePoints(chore.points, chore.title, chore.id);
    PawMeow.play();
    await loadAll();
    celebrate('⭐');
    const cheers = t('cheers');
    toast(`${cheers[Math.floor(Math.random() * cheers.length)]} ${t('earned', { n: chore.points })}`);
  }, 'unlockChore'));

  const redeem = (reward) => exclusive(async () => {
    if (!kid()) return;
    if (!(await ask(t('askRedeem', { name: kid().name, n: reward.cost, title: reward.title })))) return;
    try {
      await changePoints(-reward.cost, reward.title);
    } catch (err) {
      if (err.status !== 400) throw err;
      await loadAll();
      return toast(t('notEnough'));
    }
    await loadAll();
    celebrate('🎁');
    toast(t('redeemOk', { title: reward.title }));
  }, 'unlockRedeem');

  // ---------- 界面 ----------
  // 星星：加分时同时得到，只能花在宠物上，兑换奖励不会减少
  function renderStars() {
    $('#stars').hidden = !kid();
    $('#stars').textContent = `⭐ ${kid()?.stars || 0}`;
    $('#stars').setAttribute('aria-label', t('starsLabel', { n: kid()?.stars || 0 }));
  }

  function render() {
    const current = kid();
    $('#kids').replaceChildren(...state.kids.map((k) => el('button', {
      className: `kid${k.id === state.kidId ? ' active' : ''}`,
      onclick: () => selectKid(k.id),
    }, el('span', { className: 'face', textContent: k.avatar || '🐶' }), el('span', { textContent: k.name }))));

    $('#score-name').textContent = current ? t('hasScore', { name: current.name }) : t('noKidYet');
    $('#score').textContent = current ? current.points : 0;
    renderStars();
    if (state.tab === 'pet') PawPet.show(current);

    const empty = (text) => [el('p', { className: 'empty', textContent: text })];
    const noKid = t('addKidFirst');
    const noteOf = (x) => (x.note ? [el('span', { className: 'tag', textContent: x.note })] : []);

    const choreTile = (c) => {
      const done = c.is_daily && state.today.some((l) => l.chore_id === c.id);
      return el('button', { className: `tile${done ? ' done' : ''}`, disabled: done, onclick: () => doChore(c) },
        PawIcons.svg(c.icon, 'star'),
        el('span', { textContent: c.title }),
        ...noteOf(c),
        el('span', { className: 'pts', textContent: done ? t('doneMark') : `+${c.points}` }),
        el('span', { className: 'tag', textContent: t(c.is_daily ? 'dailyTask' : 'anytime') }));
    };
    const group = (key, list) => (list.length ? [el('h2', { className: 'group', textContent: t(key) }), ...list.map(choreTile)] : []);

    $('#tab-chores').replaceChildren(...(!current ? empty(noKid) : !state.chores.length ? empty(t('noChores')) : [
      ...group('dailyGroup', state.chores.filter((c) => c.is_daily)),
      ...group('helperGroup', state.chores.filter((c) => !c.is_daily)),
    ]));

    $('#tab-rewards').replaceChildren(...(!current ? empty(noKid) : !state.rewards.length ? empty(t('noRewards')) : state.rewards.map((r) => {
      const short = r.cost - current.points;
      return el('button', { className: 'tile', disabled: short > 0, onclick: () => redeem(r) },
        PawIcons.svg(r.icon, 'gift'),
        el('span', { textContent: r.title }),
        ...noteOf(r),
        el('span', { className: 'pts', textContent: t('pts', { n: r.cost }) }),
        el('span', { className: 'tag', textContent: short > 0 ? t('short', { n: short }) : t('canRedeem') }));
    })));

    $('#tab-logs').replaceChildren(...(!state.logs.length ? empty(t('noLogs')) : state.logs.map((l) => el('div', { className: 'log' },
      el('div', {}, el('span', { textContent: l.points_change < 0 ? t('redeemed', { title: l.title }) : l.title }),
        el('small', { textContent: new Date(l.created.replace(' ', 'T')).toLocaleString(I18n.lang === 'zh' ? 'zh-CN' : 'en', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) })),
      el('span', { className: l.points_change > 0 ? 'plus' : 'minus', textContent: `${l.points_change > 0 ? '+' : ''}${l.points_change}` })))));

    renderManage();
    renderLock();
  }

  // 只在语言变化时重建，避免刷新数据时丢掉当前选择
  let presets = [];
  function renderPresets() {
    const select = $('#chore-preset');
    if (select.dataset.lang === I18n.lang) return;
    select.dataset.lang = I18n.lang;
    const { daily, helper } = PawPresets.chorePresets(I18n.lang);
    presets = [...daily, ...helper];
    const group = (key, list, offset) => el('optgroup', { label: t(key) },
      ...list.map((p, i) => el('option', { value: String(offset + i), textContent: `${p.title} +${p.points}` })));
    select.replaceChildren(el('option', { value: '', textContent: t('preset') }),
      group('dailyGroup', daily, 0), group('helperGroup', helper, daily.length));
  }

  function renderFamily() {
    const { family, members } = state;
    if (!family) return;
    const owner = me().is_owner;
    const input = $('#family-form').elements.name;
    if (document.activeElement !== input) input.value = family.name; // 不覆盖正在输入的内容
    input.readOnly = !owner;
    $('#family-form .btn').hidden = !owner;
    $('#invite').hidden = !owner;
    $('#invite-box').hidden = !owner || !state.invite;
    $('#invite-code').textContent = state.invite || '';
    $('#m-members').replaceChildren(...members.map((m) => el('li', {},
      el('span', { className: 'label', textContent: `${m.email}${m.id === me().id ? t('you') : ''}` }),
      ...(m.is_owner ? [el('span', { className: 'hint', textContent: t('ownerTag') })] : []),
      ...(owner && !m.is_owner ? [el('button', {
        className: 'btn small danger', textContent: t('remove'),
        onclick: () => exclusive(async () => {
          if (!(await ask(t('askRemove', { name: m.email })))) return;
          await pb.collection('parents').delete(m.id);
          await loadAll();
        }),
      })] : []))));
  }

  function renderManage() {
    renderPresets();
    renderFamily();
    const iconButton = (collection, record) => el('button', {
      className: 'icon-btn', ariaLabel: t('changeIcon'),
      onclick: async () => {
        const key = await pickIcon(collection, record.icon || FALLBACK[collection]);
        if (!key) return;
        exclusive(async () => {
          await pb.collection(collection).update(record.id, { icon: key });
          await loadAll();
        });
      },
    }, PawIcons.svg(record.icon, FALLBACK[collection]));

    const row = (collection, record, label, warning) => el('li', {},
      ...(FALLBACK[collection] ? [iconButton(collection, record)] : []),
      FALLBACK[collection]
        ? el('button', { type: 'button', className: 'label edit', title: t('edit'), textContent: `${label} ✏️`, onclick: () => startEdit(collection, record) })
        : el('span', { className: 'label', textContent: label }),
      el('button', {
        className: 'btn small danger', textContent: t('delete'),
        onclick: () => exclusive(async () => {
          if (!(await ask(warning))) return;
          await pb.collection(collection).delete(record.id);
          await loadAll();
        }),
      }));

    $('#m-kids').replaceChildren(...state.kids.map((k) => row('kids', k, t('kidRow', { avatar: k.avatar || '🐶', name: k.name, n: k.points }), t('askDeleteKid', { name: k.name }))));
    $('#m-chores').replaceChildren(...state.chores.map((c) => row('chores', c, `${c.title} +${c.points}${c.is_daily ? t('dailySuffix') : ''}`, t('askDeleteChore', { title: c.title }))));
    $('#m-rewards').replaceChildren(...state.rewards.map((r) => row('rewards', r, `${r.title} · ${t('pts', { n: r.cost })}`, t('askDeleteReward', { title: r.title }))));
  }

  // 修改：把项目填回对应的添加表单，按钮变成“保存”
  const FORMS = { chores: '#add-chore', rewards: '#add-reward' };

  function setEditing(form, id) {
    form.dataset.editing = id;
    const submit = form.querySelector('.primary');
    submit.dataset.i18n = id ? 'save' : 'add';
    submit.textContent = t(submit.dataset.i18n);
  }

  function resetForm(form, collection) {
    form.reset();
    setEditing(form, '');
    if (FALLBACK[collection]) setFormIcon(form, FALLBACK[collection]);
  }

  function startEdit(collection, record) {
    const form = $(FORMS[collection]);
    const { elements } = form;
    if (collection === 'chores') $('#chore-preset').value = '';
    elements.title.value = record.title;
    elements.note.value = record.note || '';
    if (collection === 'chores') {
      elements.points.value = record.points;
      elements.is_daily.checked = record.is_daily;
    } else {
      elements.cost.value = record.cost;
    }
    setFormIcon(form, record.icon || FALLBACK[collection]);
    setEditing(form, record.id);
    form.scrollIntoView({ block: 'center' });
  }

  async function importList() {
    const list = PawPresets.missing(I18n.lang, state.chores, state.rewards);
    if (!list.chores.length && !list.rewards.length) return toast(t('nothingToImport'));
    if (!(await ask(t('askImport', { c: list.chores.length, r: list.rewards.length })))) return;
    await exclusive(async () => {
      // 逐条写入，保持清单里的顺序；中途失败再点一次只会补缺的
      try {
        for (const name of ['chores', 'rewards']) {
          for (const item of list[name]) await pb.collection(name).create({ ...item, family: me().family });
        }
        toast(t('imported'));
      } finally {
        await loadAll();
      }
    });
  }

  function selectKid(id) {
    state.kidId = id;
    state.logs = [];
    state.today = [];
    localStorage.setItem('hp.kid', id);
    render();
    loadKidLogs().then(render).catch(fail);
  }

  function addForm(id, collection, toRecord) {
    $(id).addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const data = toRecord(new FormData(form));
      const editing = form.dataset.editing;
      exclusive(async () => {
        if (editing) await pb.collection(collection).update(editing, data);
        else await pb.collection(collection).create({ ...data, family: me().family });
        resetForm(form, collection);
        await loadAll();
        toast(t(editing ? 'saved' : 'added'));
      });
    });
  }

  // ---------- 登录 ----------
  let loginError = '';
  function setLoginError(key) {
    loginError = key;
    $('#login-error').textContent = key ? t(key) : '';
  }

  let loginOk = '';
  function setLoginOk(key) {
    loginOk = key;
    $('#login-ok').textContent = key ? t(key) : '';
    $('#login-ok').hidden = !key;
  }

  function showLogin(message = '') {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    $('#app').hidden = true;
    $('#login').hidden = false;
    setLoginError(message);
  }

  function showApp() {
    renderLock();
    $('#login').hidden = true;
    $('#app').hidden = false;
    loadAll().catch(fail);
  }

  function logout(message) {
    lock();
    pb.authStore.clear();
    // 清掉上一个家庭的内容，换账号登录时不会闪现
    Object.assign(state, { family: null, members: [], invite: '', kids: [], chores: [], rewards: [], logs: [], today: [] });
    $('#m-members').replaceChildren();
    PawPet.reset();
    render();
    showLogin(typeof message === 'string' ? message : '');
  }

  // 登录 / 注册家庭 / 用邀请码加入，共用一个表单
  const MODES = { login: ['parentLogin', 'login'], signup: ['signupTitle', 'signup'], join: ['joinTitle', 'join'], forgot: ['forgotTitle', 'forgot'], reset: ['resetTitle', 'reset'] };
  const API_ERRORS = { weak_password: 'errWeak', email_taken: 'errTaken', bad_invite: 'errInvite', bad_link: 'errLink', limit_reached: 'errLimit' };
  let mode = 'login';
  let quota = null;

  function setMode(next) {
    mode = next;
    const form = $('#login-form');
    const [title, submit] = MODES[mode];
    [['#login-title', title], ['#login-submit', submit], ['#password-label', mode === 'reset' ? 'newPassword' : 'password']].forEach(([sel, key]) => {
      $(sel).dataset.i18n = key;
      $(sel).textContent = t(key);
    });
    form.querySelectorAll('[data-mode]').forEach((n) => {
      n.hidden = !n.dataset.mode.split(' ').includes(mode);
      const input = n.querySelector('input');
      if (input) input.disabled = n.hidden; // 隐藏的必填项不参与校验
    });
    form.querySelectorAll('[data-go]').forEach((b) => { b.hidden = b.dataset.go === mode || (b.dataset.go === 'forgot' && mode !== 'login'); });
    form.password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    setLoginError('');
    setLoginOk('');
    renderQuota();
    if (mode === 'signup') loadQuota();
  }

  function renderQuota() {
    const show = mode === 'signup' && quota !== null;
    $('#quota').hidden = !show;
    if (show) $('#quota').textContent = quota > 0 ? t('quotaLeft', { n: quota }) : t('quotaFull');
    $('#login-submit').disabled = show && quota < 1;
  }

  async function loadQuota() {
    try { quota = (await pb.send('/api/hp/quota', {})).left; } catch (_) { quota = null; }
    renderQuota();
  }

  // 成功返回 true；失败时显示原因
  async function register(form) {
    const email = form.email.value.trim();
    const password = form.password.value;
    const body = {
      signup: { family: form.family.value.trim(), email, password },
      join: { code: form.code.value.trim(), email, password },
      forgot: { email, note: form.note.value.trim() },
      reset: { token: window.hpReset, password },
    }[mode];
    try {
      await pb.send(`/api/hp/${mode}`, { method: 'POST', body });
      return true;
    } catch (err) {
      const code = err.response?.message;
      if (code === 'quota_full') { quota = 0; renderQuota(); }
      else setLoginError(API_ERRORS[code] || (err.status === 400 ? 'errInvalid' : err.status === 429 ? 'tooManyLogin' : 'serverDown'));
      return false;
    }
  }

  let submitting = false;
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    submitting = true;
    try { await submitLogin(e.target); } finally { submitting = false; }
  });

  async function submitLogin(form) {
    setLoginError('');
    setLoginOk('');
    if (mode === 'forgot' || mode === 'reset') {
      const done = mode === 'forgot' ? 'forgotSent' : 'resetDone';
      if (!(await register(form))) return;
      form.reset();
      setMode('login');
      setLoginOk(done);
      return;
    }
    const isNew = mode !== 'login';
    if (isNew) {
      if (!(await register(form))) return;
      setMode('login'); // 账号已建好；万一自动登录失败，用户可以直接登录
    }
    try {
      await pb.collection('parents').authWithPassword(form.email.value.trim(), form.password.value);
      form.reset();
      lock(); // 刚登录也是只读
      showApp();
    } catch (err) {
      setLoginError(isNew ? 'created' : err.status === 400 ? 'badLogin' : err.status === 429 ? 'tooManyLogin' : 'serverDown');
    }
  }

  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.go)));

  $('#family-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.target.elements.name;
    input.blur();
    exclusive(async () => {
      await pb.collection('families').update(me().family, { name: input.value.trim() });
      await loadAll();
      toast(t('saved'));
    });
  });

  $('#invite').addEventListener('click', () => exclusive(async () => {
    state.invite = (await pb.send('/api/hp/invite', { method: 'POST' })).code;
    renderFamily();
  }));

  $('#invite-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/#join=${state.invite}`);
      toast(t('copied'));
    } catch (_) { toast(t('copyFailed')); }
  });

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    state.tab = b.dataset.tab;
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
    ['chores', 'rewards', 'pet', 'logs'].forEach((t) => { $(`#tab-${t}`).hidden = t !== state.tab; });
    if (state.tab === 'pet') PawPet.show(kid(), true);
  }));

  $('#manage-btn').addEventListener('click', async () => {
    if (await requireParent()) $('#manage').showModal();
  });
  $('#lock-btn').addEventListener('click', lock);
  $('#unlock-form').addEventListener('submit', submitUnlock);
  $('#unlock-cancel').addEventListener('click', () => $('#unlock').close('no'));
  $('[data-close]').addEventListener('click', () => $('#manage').close());
  $('#import').addEventListener('click', importList);
  $('#chore-preset').addEventListener('change', (e) => {
    const preset = presets[e.target.value];
    if (e.target.value === '' || !preset) return;
    const form = $('#add-chore');
    const { elements } = form;
    setEditing(form, ''); // 选预设表示新增，不覆盖正在修改的项目
    elements.title.value = preset.title;
    elements.points.value = preset.points;
    elements.note.value = preset.note;
    elements.is_daily.checked = preset.is_daily;
    setFormIcon(form, preset.icon);
  });
  // 关闭家长管理时放弃未保存的修改
  $('#manage').addEventListener('close', () => Object.entries(FORMS).forEach(([collection, id]) => resetForm($(id), collection)));
  $('#logout').addEventListener('click', logout);
  document.querySelectorAll('[data-answer]').forEach((b) => b.addEventListener('click', () => $('#confirm').close(b.dataset.answer)));

  addForm('#add-kid', 'kids', (f) => ({ name: f.get('name').trim(), avatar: f.get('avatar').trim(), points: 0 }));
  addForm('#add-chore', 'chores', (f) => ({ title: f.get('title').trim(), icon: f.get('icon'), points: Number(f.get('points')), note: f.get('note').trim(), is_daily: f.has('is_daily') }));
  addForm('#add-reward', 'rewards', (f) => ({ title: f.get('title').trim(), icon: f.get('icon'), cost: Number(f.get('cost')), note: f.get('note').trim() }));

  $('#picker-close').addEventListener('click', () => $('#picker').close(''));
  document.querySelectorAll('[data-pick]').forEach((button) => {
    const set = button.dataset.pick;
    const form = button.closest('form');
    setFormIcon(form, FALLBACK[set]);
    button.addEventListener('click', async () => {
      const key = await pickIcon(set, form.elements.icon.value);
      if (!key) return;
      setFormIcon(form, key);
      // 名称还空着时，顺手填上图标的名字
      if (!form.elements.title.value) form.elements.title.value = PawIcons.name(key);
    });
  });

  // 回到前台时刷新（其他设备可能改过数据，或者已经过了一天）
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && pb.authStore.isValid) {
      renderLock();
      loadAll().then(() => { if (state.tab === 'pet') PawPet.show(kid(), true); }).catch(fail);
    }
  });

  async function start() {
    if (window.hpReset) {
      logout();
      return setMode('reset');
    }
    if (!pb.authStore.isValid || me()?.collectionName !== 'parents') {
      logout();
      if (window.hpInvite) {
        setMode('join');
        $('#login-form').code.value = window.hpInvite;
      }
      return;
    }
    try {
      await pb.collection('parents').authRefresh();
    } catch (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) return logout('expired');
    }
    showApp();
  }

  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => {
    I18n.toggle();
    setLoginError(loginError);
    setLoginOk(loginOk);
    renderQuota();
    if (!$('#app').hidden) render();
  }));

  PawPet.init({ pb, toast, fail, celebrate, onStars: renderStars });
  I18n.apply();
  start();
})();
