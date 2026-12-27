/* 宠物页面：领养、照顾、升级、商店。改自 Meowtiply。所有改动由服务器计算（/api/hp/pet），这里只负责显示 */
(() => {
  'use strict';
  const { SPECIES, CATALOG, OUTFITS, LEVELS, TITLES, RULES, find, isSick } = window.PetCore;
  const { t } = I18n;
  const $ = (sel) => document.querySelector(sel);
  const word = (pair) => pair[I18n.lang === 'zh' ? 0 : 1];
  const picture = (item) => (item.slot ? PetArt.outfitIcon(item.id) : PetItems.icon(item.id));
  const CATEGORIES = ['food', 'toy', 'outfit', 'furniture', 'medicine'];

  let app;               // script.js 传进来的 { pb, toast, fail, celebrate, onStars }
  let kid = null;
  let pets = null;       // null 表示还没读到
  let loadedFor = '';
  let petId = '';
  let adopting = null;   // 领养表单的内容 { species, coat, name }
  let shopTab = 'food';
  let mood = '';         // 短暂的反应
  let say = '';
  let moodTimer;
  let busy = false;

  const pet = () => pets?.find((p) => p.id === petId);
  const root = () => $('#tab-pet');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => { if (k.startsWith('aria-')) node.setAttribute(k, v); else node[k] = v; });
    node.append(...children.filter((c) => c !== null));
    return node;
  }

  // 只放我们自己画的 SVG，不含用户输入的文字
  const art = (options) => el('div', { className: 'pet-art', innerHTML: PetArt.draw(options) });
  const img = (item, size) => el('img', { src: picture(item), alt: '', width: size, height: size });

  function today() {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  }

  // ---------- 和服务器通信 ----------
  async function send(body) {
    const owner = kid;
    const result = await app.pb.send('/api/hp/pet', { method: 'POST', body: { kid: owner.id, day: today(), ...body } });
    owner.stars = result.stars;
    owner.wardrobe = result.wardrobe;
    if (kid?.id !== owner.id) return null; // 期间换了小朋友
    if (kid !== owner) Object.assign(kid, { stars: result.stars, wardrobe: result.wardrobe });
    const i = pets.findIndex((p) => p.id === result.pet.id);
    if (i < 0) pets.push(result.pet); else pets[i] = result.pet;
    app.onStars();
    return result.event;
  }

  async function run(body, after) {
    if (busy) return;
    busy = true;
    try {
      const event = await send(body);
      if (event) after(event);
    } catch (err) {
      const code = err.response?.message;
      if (err.status !== 400) app.fail(err);
      else if (code === 'limit_reached') app.fail(err);
      else {
        app.toast(t(code === 'not_enough' ? 'petNotEnough' : 'failed'));
        load(); // 可能在别的设备上改过，重新读一次
      }
    } finally {
      busy = false;
    }
  }

  async function load() {
    const { id } = kid;
    loadedFor = id;
    try {
      const list = await app.pb.collection('pets').getFullList({ filter: app.pb.filter('kid_id = {:id}', { id }), sort: 'created' });
      if (kid?.id !== id) return;
      pets = list;
      if (!pet()) petId = localStorage.getItem(`hp.pet.${id}`) || '';
      if (!pet()) petId = pets[0]?.id || '';
      if (pet()) await visit(); else render();
    } catch (err) {
      if (kid?.id !== id) return;
      loadedFor = '';
      app.fail(err);
    }
  }

  async function visit() {
    const event = await send({ action: 'visit', pet: petId });
    if (!event) return;
    if (event.code) react(event);
    render();
  }

  // ---------- 反应 ----------
  const MOODS = {
    adopted: 'love', back: 'love', cuddle: 'love', cuddleMax: 'love', eat: 'eat', heal: 'love', play: 'play', playMax: 'play', groom: 'love',
    newFurniture: 'love', newOutfit: 'love', newToy: 'play', wearOn: 'love', wearOff: 'happy', full: 'happy', notSick: 'happy', vitaminMax: 'happy',
  };

  function react(event, item) {
    const p = pet();
    if (MOODS[event.code]) {
      mood = MOODS[event.code];
      say = t(`pet_${event.code}`, { name: p.name, n: event.love, item: item ? word(item.name) : '', food: word(CATALOG[p.species][0].name), count: RULES.welcomeFood });
      clearTimeout(moodTimer);
      moodTimer = setTimeout(() => { mood = ''; say = ''; if (!root().hidden && !adopting) renderRoom(); }, 3000);
    }
    if (event.level) {
      const prize = OUTFITS.find((o) => o.level === event.level);
      app.celebrate('🎉');
      app.toast(t('petLevelUp', { name: p.name, n: event.level, title: title(p) }) + (prize ? t('petPrize', { item: word(prize.name) }) : ''));
      PawMeow.sound('fanfare');
    }
  }

  function baseMood(p) {
    if (isSick(p.state)) return 'sick';
    if (p.state.happy < RULES.sadBelow) return 'sad';
    const hour = new Date().getHours();
    return hour >= 21 || hour < 7 ? 'sleepy' : 'happy';
  }

  function chatter(p) {
    const params = { name: p.name };
    if (isSick(p.state)) return t('petSick', params);
    if (p.state.happy < RULES.sadBelow) return t('petMissed', params);
    if (p.state.health < RULES.levelNeeds) return t('petTired', params);
    if (p.state.happy < RULES.levelNeeds) return t('petBored', params);
    return t(baseMood(p) === 'sleepy' ? 'petSleepy' : 'petIdle', params);
  }

  const title = (p) => word(TITLES[p.state.level - 1]) + (I18n.lang === 'zh' ? '' : ' ') + word(SPECIES[p.species].name);
  const lookAtPet = () => root().scrollIntoView({ block: 'start', behavior: 'smooth' });

  // ---------- 动作 ----------
  // 声音要在点击的当下解锁，所以每个动作先调用 PawMeow.unlock()
  function cuddle() {
    PawMeow.unlock();
    run({ action: 'cuddle', pet: petId }, (event) => { PawMeow.sound(pet().species); react(event); render(); });
  }

  function use(item) {
    PawMeow.unlock();
    run({ action: 'use', pet: petId, item: item.id }, (event) => { PawMeow.sound('chime'); react(event, item); render(); lookAtPet(); });
  }

  function wear(item) {
    PawMeow.unlock();
    run({ action: 'wear', pet: petId, item: item.id }, (event) => { PawMeow.sound('pop'); react(event, item); render(); lookAtPet(); });
  }

  function buy(item) {
    PawMeow.unlock();
    run({ action: 'buy', pet: petId, item: item.id }, (event) => {
      PawMeow.sound('chime');
      if (event.code === 'bagged') app.toast(t('pet_bagged', { item: word(item.name) }));
      react(event, item);
      render();
      if (event.code !== 'bagged') lookAtPet();
    });
  }

  function confirmBuy(item) {
    const p = pet();
    const short = item.price - kid.stars;
    $('#pet-buy-title').textContent = word(item.name);
    $('#pet-buy-art').replaceChildren(item.cat === 'outfit' // 买之前先试穿
      ? art({ species: p.species, coat: p.coat, worn: Object.values({ ...p.state.worn, [item.slot]: item.id }) })
      : img(item, 96));
    $('#pet-buy-text').textContent = short > 0 ? t('petShort', { n: short }) : t('petAskBuy', { n: item.price, have: kid.stars });
    const yes = $('#pet-buy-yes');
    yes.hidden = short > 0;
    yes.onclick = () => { $('#pet-buy').close(); buy(item); };
    $('#pet-buy').showModal();
  }

  // ---------- 领养 ----------
  function startAdopt() {
    const species = Object.keys(SPECIES).find((s) => !pets.some((p) => p.species === s)) || 'cat';
    adopting = { species, coat: Object.keys(SPECIES[species].coats)[0], name: '' };
    render();
  }

  function adoptScreen() {
    const { species, coat } = adopting;
    const price = pets.length ? RULES.nextPetPrice : 0;
    const short = price - kid.stars;
    const chip = (on, onclick, ...content) => el('button', { type: 'button', className: `chip${on ? ' on' : ''}`, 'aria-pressed': String(on), onclick }, ...content);
    const change = (next) => { Object.assign(adopting, next); render(); };
    const input = el('input', { name: 'pet', maxLength: 12, placeholder: word(SPECIES[species].nick), autocomplete: 'off', value: adopting.name, 'aria-label': t('petNameLabel'), oninput: (e) => { adopting.name = e.target.value; } });
    return el('form', {
      className: 'panel adopt',
      onsubmit: (e) => {
        e.preventDefault();
        PawMeow.unlock();
        run({ action: 'adopt', species, coat, name: adopting.name.trim() || word(SPECIES[species].nick) }, (event) => {
          adopting = null;
          selectPet(pets[pets.length - 1].id);
          PawMeow.sound(species);
          app.celebrate('💗');
          react(event);
          render();
          lookAtPet();
        });
      },
    },
    el('h2', { textContent: t(pets.length ? 'petAdoptMore' : 'petAdoptTitle') }),
    el('p', { className: 'hint', textContent: price ? t('petAdoptPrice', { n: price, have: kid.stars }) : t('petAdoptHint') }),
    art({ species, coat }),
    el('div', { className: 'chips' }, ...Object.entries(SPECIES).map(([key, s]) => chip(key === species, () => change({ species: key, coat: Object.keys(s.coats)[0] }),
      el('span', { className: 'mini', innerHTML: PetArt.draw({ species: key }) }), word(s.name)))),
    el('div', { className: 'chips' }, ...Object.entries(SPECIES[species].coats).map(([key, c]) => {
      const dot = el('i');
      dot.style.background = c.mask || c.spot ? `linear-gradient(90deg, ${c.patch} 50%, ${c.base} 50%)` : c.dot || c.base;
      return chip(key === coat, () => change({ coat: key }), dot, word(c.name));
    })),
    el('label', {}, el('span', { textContent: t('petNameLabel') }), input),
    el('div', { className: 'row' },
      pets.length ? el('button', { type: 'button', className: 'btn', textContent: t('cancel'), onclick: () => { adopting = null; render(); } }) : null,
      el('button', { className: 'btn primary', disabled: short > 0, textContent: short > 0 ? t('petShortBtn', { n: short }) : t('petAdopt') })));
  }

  function selectPet(id) {
    petId = id;
    localStorage.setItem(`hp.pet.${kid.id}`, id);
    mood = '';
    say = '';
    clearTimeout(moodTimer);
  }

  // ---------- 界面 ----------
  function switcher() {
    const buttons = pets.map((p) => el('button', {
      className: `chip${p.id === petId ? ' on' : ''}`, 'aria-pressed': String(p.id === petId),
      onclick: () => {
        if (busy || p.id === petId) return;
        selectPet(p.id);
        render();
        busy = true;
        visit().catch(app.fail).finally(() => { busy = false; });
      },
    }, el('span', { className: 'mini', innerHTML: PetArt.draw({ species: p.species, coat: p.coat }) }), p.name));
    if (pets.length < RULES.maxPets) buttons.push(el('button', { className: 'chip', textContent: t('petAdd'), onclick: startAdopt }));
    return el('div', { className: 'chips pet-switch' }, ...buttons);
  }

  function room(p) {
    const face = mood || baseMood(p);
    return el('div', { className: 'room', id: 'pet-room' },
      el('p', { className: 'speech', 'aria-live': 'polite', textContent: say || chatter(p) }),
      ...CATALOG[p.species].filter((i) => i.cat === 'furniture' && p.state.owned[i.id])
        .map((i) => el('img', { className: `furn furn-${i.spot}`, src: picture(i), alt: word(i.name) })),
      el('button', { className: `pet-btn mood-${face} size-${Math.min(4, Math.ceil(p.state.level / 2))}`, 'aria-label': t('petCuddle', { name: p.name }), onclick: cuddle },
        art({ species: p.species, coat: p.coat, mood: face, worn: Object.values(p.state.worn) })));
  }

  function renderRoom() {
    const p = pet();
    if (p) $('#pet-room')?.replaceWith(room(p));
  }

  function meter(key, value, cls, text, mark) {
    const fill = el('div', { className: 'meter-fill' });
    fill.style.width = `${value}%`;
    const line = mark ? el('span', { className: 'meter-mark' }) : null;
    if (line) line.style.left = `${RULES.levelNeeds}%`;
    return el('div', { className: `meter ${cls}` },
      el('span', { textContent: t(key) }),
      el('div', { className: 'meter-bar' }, fill, line),
      el('span', { className: 'meter-num', textContent: text }));
  }

  function stats(p) {
    const s = p.state;
    const max = s.level >= LEVELS.length;
    const from = LEVELS[s.level - 1];
    const to = LEVELS[s.level];
    let hint = t('petTop');
    if (!max) {
      const need = [];
      if (s.affection < to) need.push(t('petNeedLove', { n: to - s.affection }));
      if (s.health < RULES.levelNeeds) need.push(t('petNeedHealth', { n: RULES.levelNeeds }));
      if (s.happy < RULES.levelNeeds) need.push(t('petNeedHappy', { n: RULES.levelNeeds }));
      const prize = OUTFITS.find((o) => o.level === s.level + 1);
      hint = t('petNext', { n: s.level + 1, need: need.join(t('comma')) }) + (prize ? t('petPrize', { item: word(prize.name) }) : '');
    }
    return el('div', { className: 'panel' },
      meter('petLove', max ? 100 : Math.min(100, (s.affection - from) / (to - from) * 100), 'love', max ? s.affection : `${s.affection}/${to}`),
      meter('petHealth', s.health, 'health', Math.round(s.health), true),
      meter('petHappy', s.happy, 'happy', Math.round(s.happy), true),
      el('p', { className: 'hint', textContent: hint }));
  }

  const card = (item, badge, on, onclick) => el('button', { className: `item${on ? ' on' : ''}`, onclick },
    img(item, 48), el('span', { textContent: word(item.name) }), el('b', { textContent: badge }));

  function basket(p) {
    const items = CATALOG[p.species].filter((i) => (i.cat === 'toy' ? p.state.owned[i.id] : p.state.bag[i.id] > 0));
    return el('div', { className: 'panel' },
      el('h2', { textContent: t('petBasket') }),
      items.length ? el('div', { className: 'items' }, ...items.map((i) => card(i, i.cat === 'toy' ? t('petPlay') : `×${p.state.bag[i.id]}`, false, () => use(i)))) : null,
      el('p', { className: 'hint', textContent: items.length ? t('petBasketHint', { n: p.state.day.treats, max: RULES.treatsPerDay }) : t('petBasketEmpty') }));
  }

  function wardrobe(p) {
    const items = OUTFITS.filter((o) => (kid.wardrobe || []).includes(o.id));
    if (!items.length) return null;
    return el('div', { className: 'panel' },
      el('h2', { textContent: t('petWardrobe') }),
      el('div', { className: 'items' }, ...items.map((o) => {
        const on = p.state.worn[o.slot] === o.id;
        return card(o, t(on ? 'petOn' : 'petWear'), on, () => wear(o));
      })),
      el('p', { className: 'hint', textContent: t('petWardrobeHint') }));
  }

  function shop(p) {
    const effects = (i) => (i.cat === 'furniture' || i.cat === 'outfit' ? `+${i.love} 💗` : `${i.health ? '🍎' : ''}${i.happy ? '😊' : ''}💗`);
    return el('div', { className: 'panel' },
      el('div', { className: 'shop-head' }, el('h2', { textContent: t('petShop') }), el('span', { className: 'stars', textContent: `⭐ ${kid.stars}` })),
      el('div', { className: 'chips' }, ...CATEGORIES.map((key) => el('button', {
        className: `chip${key === shopTab ? ' on' : ''}`, 'aria-pressed': String(key === shopTab), textContent: t(`shop_${key}`),
        onclick: () => { shopTab = key; render(); },
      }))),
      el('div', { className: 'items shop' }, ...CATALOG[p.species].filter((i) => i.cat === shopTab && i.price).map((i) => {
        const have = i.cat === 'outfit' ? (kid.wardrobe || []).includes(i.id) : p.state.owned[i.id];
        return el('button', { className: `item${have ? ' on' : ''}${!have && kid.stars < i.price ? ' short' : ''}`, disabled: !!have, onclick: () => confirmBuy(i) },
          img(i, 56), el('span', { textContent: word(i.name) }), el('small', { textContent: effects(i) }),
          el('b', { textContent: have ? t('petHave') : `${i.price} ⭐` }));
      })),
      el('p', { className: 'hint', textContent: t('petShopHint') }));
  }

  function render() {
    if (!kid) return root().replaceChildren(el('p', { className: 'empty', textContent: t('addKidFirst') }));
    if (!pets) return root().replaceChildren(el('p', { className: 'empty', textContent: '🐾' }));
    if (!pets.length && !adopting) return startAdopt();
    if (adopting) return root().replaceChildren(adoptScreen());
    const p = pet();
    const y = window.scrollY;
    root().replaceChildren(...[
      switcher(),
      el('div', { className: 'pet-head' }, el('h2', { textContent: p.name }), el('span', { className: 'badge', textContent: t('petLevel', { n: p.state.level, title: title(p) }) })),
      room(p), basket(p), wardrobe(p), stats(p), shop(p),
    ].filter(Boolean));
    window.scrollTo({ top: y });
  }

  // 显示某个小朋友的宠物；reload 表示重新从服务器读
  function show(next, reload) {
    const changed = next?.id !== kid?.id;
    kid = next || null;
    if (changed) reset();
    if (kid && (reload || loadedFor !== kid.id)) load();
    render();
  }

  function reset() {
    pets = null;
    adopting = null;
    loadedFor = petId = mood = say = '';
    clearTimeout(moodTimer);
  }

  function init(context) {
    app = context;
    $('#pet-buy-no').addEventListener('click', () => $('#pet-buy').close());
  }

  window.PawPet = { init, show, reset: () => { kid = null; reset(); } };
})();
