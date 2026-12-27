/* 中英双语文案。静态文字用 data-i18n / data-i18n-ph / data-i18n-label，脚本里用 I18n.t() */
(() => {
  'use strict';
  const STRINGS = {
    zh: {
      parentLogin: '请家长登录', email: '邮箱', password: '密码', login: '登录',
      signupTitle: '注册家庭账号', joinTitle: '加入家庭', familyName: '家庭名称', inviteCode: '邀请码', passwordHint: '密码至少 8 位',
      signup: '注册', join: '加入', goLogin: '返回登录', goSignup: '注册新的家庭账号', goJoin: '我有邀请码，加入家庭',
      quotaLeft: '本月还有 {n} 个家庭名额', quotaFull: '本月的家庭名额已满，请下个月 1 日再来',
      errInvalid: '没有成功，请检查邮箱等信息', errWeak: '密码至少 8 位', errTaken: '这个邮箱已经注册过了', errInvite: '邀请码不对或已过期', errLimit: '数量已达上限',
      goForgot: '忘记密码？', forgotTitle: '请求重设密码', forgot: '提交请求', forgotNote: '留言（可不填）',
      forgotHint: '由站长人工审核，不会立即生效。通过后，站长会把重设链接发到你的注册邮箱。',
      forgotSent: '已收到。如果这个邮箱注册过，站长会人工审核，通过后把重设链接发到该邮箱。',
      resetTitle: '设置新密码', reset: '保存新密码', newPassword: '新密码', resetDone: '新密码已保存，请重新登录', errLink: '链接不对、已用过或已过期，请重新提交请求',
      created: '账号已建好，请登录', family: '我的家庭', invite: '👋 邀请家人', inviteHint: '7 天内有效。家人用它设立自己的登录账号；重新生成后，旧的就失效。',
      copyInvite: '复制邀请链接', copied: '已复制，可以发给家人', copyFailed: '复制不了，请手动把邀请码发给家人',
      you: '（我）', ownerTag: '管理员', remove: '移除', askRemove: '移除 {name}？对方将不能再登录，家庭数据不受影响。',
      manage: '家长管理', done: '完成', cancel: '取消', ok: '确定', add: '添加', delete: '删除', logout: '退出登录',
      tabChores: '🧹 家务打卡', tabRewards: '🎁 奖励兑换', tabLogs: '📒 记录明细',
      kids: '小朋友', chores: '家务任务', rewards: '奖励项目',
      avatar: '头像 emoji', name: '名字', choreName: '任务名称', rewardName: '奖励名称', points: '积分', cost: '所需积分', daily: '每日',
      dailyGroup: '每日打卡', helperGroup: '家庭小帮手', note: '说明（可不填）', save: '保存', saved: '已保存', edit: '修改',
      importList: '📋 导入推荐清单', askImport: '导入 {c} 个家务和 {r} 个奖励？导入后可以修改或删除。', imported: '导入完成', nothingToImport: '推荐项目都已经有了',
      preset: '从预设里选（可再修改）',
      pickIcon: '选个图标', pickChoreIcon: '选择任务图标', pickRewardIcon: '选择奖励图标', changeIcon: '更换图标',
      hasScore: '{name} 有', noKidYet: '还没有小朋友', unit: '分',
      addKidFirst: '请先在“家长管理”里添加小朋友 🐣', noChores: '还没有家务任务，请家长添加', noRewards: '还没有奖励，请家长添加', noLogs: '还没有记录',
      doneMark: '✅ 完成', dailyTask: '每日任务', anytime: '随时可做', short: '还差 {n} 分', canRedeem: '可以兑换', pts: '{n} 分',
      redeemed: '兑换：{title}', dailySuffix: '（每日）', kidRow: '{avatar} {name}（{n} 分）',
      askChore: '{name} 完成了「{title}」吗？', askRedeem: '{name} 用 {n} 分兑换「{title}」吗？',
      askDeleteKid: '删除 {name}，以及全部记录和宠物？无法恢复。', askDeleteChore: '删除任务「{title}」？', askDeleteReward: '删除奖励「{title}」？',
      cheers: ['太棒啦！', '好样的！', '你真是小帮手！', '爪爪为你鼓掌！', '继续加油！'],
      earned: '+{n} 分，+{n} ⭐', notEnough: '积分不够啦，再攒一攒', redeemOk: '兑换成功：{title}', added: '已添加',
      tabPet: '🐾 宠物', starsLabel: '{n} 颗星星，用来照顾宠物', notNow: '先不买', petBuy: '买', comma: '、',
      petAdoptTitle: '领养一只宠物吧！', petAdoptMore: '再领养一只', petAdoptHint: '做家务加多少分，就得多少 ⭐。星星用来照顾宠物，换奖励也不会减少。', petAdoptPrice: '再领养一只要 {n} ⭐，你有 {have} ⭐',
      petNameLabel: '给它起个名字', petAdopt: '🐾 领养', petAdd: '＋ 再领养', petShortBtn: '还差 {n} ⭐', petLevel: '{n} 级 · {title}', petCuddle: '摸摸{name}',
      petLove: '💗 亲密度', petHealth: '🍎 健康', petHappy: '😊 快乐', petTop: '满级啦！你是它最好的朋友。', petNext: '升到 {n} 级还需要：{need}。', petNeedLove: '{n} 点 💗', petNeedHealth: '健康到 {n}', petNeedHappy: '快乐到 {n}', petPrize: ' 奖励：{item}！',
      petLevelUp: '升到 {n} 级！{name} 现在是{title}啦 🎉',
      petBasket: '🧺 篮子', petPlay: '玩', petBasketHint: '点一下就能用。今天吃了 {n} / {max} 次零食。', petBasketEmpty: '篮子空了，去下面的商店看看吧！',
      petWardrobe: '👒 衣柜', petWear: '穿上', petOn: '✓ 穿着', petWardrobeHint: '衣柜里的东西，每只宠物都能穿。',
      petShop: '🛍️ 宠物商店', shop_food: '食物', shop_toy: '玩具', shop_outfit: '穿戴', shop_furniture: '家具', shop_medicine: '药品', petHave: '✓ 已有', petShopHint: '做家务加分时，会得到同样多的 ⭐。',
      petShort: '还差 {n} ⭐。多做家务就能得到星星！', petAskBuy: '用 {n} ⭐ 买吗？你有 {have} ⭐。', petNotEnough: '星星不够啦，再攒一攒',
      petSick: '阿嚏！{name} 感冒了，吃点药会好起来。', petMissed: '{name} 想你了，摸摸它或陪它玩吧？', petTired: '{name} 有点累，吃点东西会好一些。', petBored: '{name} 想玩！', petSleepy: '{name} 困了……呼噜……', petIdle: '点我摸摸头吧！',
      pet_adopted: '你好！以后我就跟着你啦。这里有 {count} 份{food}！', pet_back: '你回来啦，{name} 好开心！+{n} 💗', pet_cuddle: '好舒服～ +{n} 💗', pet_cuddleMax: '好舒服～今天摸了好多次啦！', pet_eat: '好吃，好吃！+{n} 💗', pet_heal: '舒服多了，谢谢你！+{n} 💗',
      pet_play: '好好玩！+{n} 💗', pet_playMax: '好好玩！（今天玩这个不再加 💗）', pet_groom: '香香的，真舒服！+{n} 💗', pet_newFurniture: '{item}是给我的吗？+{n} 💗', pet_newOutfit: '我好看吗？+{n} 💗', pet_newToy: '新玩具！在篮子里点它就能玩。',
      pet_wearOn: '我好看吗？', pet_wearOff: '轻松多啦！', pet_bagged: '{item} 放进篮子了 🧺', pet_full: '{name} 吃饱啦，明天再吃吧！', pet_notSick: '{name} 没有生病，药先留着。', pet_vitaminMax: '维生素一天吃一次，明天再来！',
      expired: '登录已失效，请重新登录', tooFast: '点得太快啦，稍等一下再试', offline: '连不上服务器，请检查网络', failed: '没有成功，请再试一次',
      badLogin: '邮箱或密码不对', badPassword: '密码不对', unlockChore: '打卡加分：请家长输入密码', unlockRedeem: '兑换奖励：请家长输入密码', unlockManage: '家长管理：请输入密码', lock: '锁定', tooManyLogin: '尝试太频繁，请稍后再试', serverDown: '连不上服务器，请稍后再试',
    },
    en: {
      parentLogin: 'Parent sign-in', email: 'Email', password: 'Password', login: 'Sign in',
      signupTitle: 'Create a family account', joinTitle: 'Join a family', familyName: 'Family name', inviteCode: 'Invite code', passwordHint: 'Password: at least 8 characters',
      signup: 'Sign up', join: 'Join', goLogin: 'Back to sign-in', goSignup: 'Create a family account', goJoin: 'I have an invite code',
      quotaLeft: '{n} family spots left this month', quotaFull: 'All family spots for this month are taken. Please come back on the 1st.',
      errInvalid: 'That didn’t work. Please check your email and details.', errWeak: 'Password needs at least 8 characters', errTaken: 'This email is already registered', errInvite: 'Invite code is wrong or expired', errLimit: 'You have reached the limit',
      goForgot: 'Forgot password?', forgotTitle: 'Request a password reset', forgot: 'Send request', forgotNote: 'Message (optional)',
      forgotHint: 'The site owner reviews each request by hand, so this is not instant. If approved, the owner will email a reset link to your registered address.',
      forgotSent: 'Request received. If this email is registered, the site owner will review it by hand and, if approved, email a reset link to that address.',
      resetTitle: 'Set a new password', reset: 'Save new password', newPassword: 'New password', resetDone: 'New password saved. Please sign in.', errLink: 'This link is wrong, used or expired. Please send a new request.',
      created: 'Account created. Please sign in.', family: 'My family', invite: '👋 Invite family', inviteHint: 'Valid for 7 days. Family members use it to create their own sign-in. A new code replaces the old one.',
      copyInvite: 'Copy invite link', copied: 'Copied. Send it to your family.', copyFailed: 'Couldn’t copy. Please send the code yourself.',
      you: ' (me)', ownerTag: 'Admin', remove: 'Remove', askRemove: 'Remove {name}? They can no longer sign in. Family data is kept.',
      manage: 'Parents', done: 'Done', cancel: 'Cancel', ok: 'OK', add: 'Add', delete: 'Delete', logout: 'Sign out',
      tabChores: '🧹 Chores', tabRewards: '🎁 Rewards', tabLogs: '📒 History',
      kids: 'Kids', chores: 'Chores', rewards: 'Rewards',
      avatar: 'Avatar emoji', name: 'Name', choreName: 'Chore name', rewardName: 'Reward name', points: 'Points', cost: 'Points needed', daily: 'Daily',
      dailyGroup: 'Every day', helperGroup: 'Family helper', note: 'Note (optional)', save: 'Save', saved: 'Saved', edit: 'Edit',
      importList: '📋 Import suggested list', askImport: 'Import {c} chores and {r} rewards? You can edit or delete them afterwards.', imported: 'Imported', nothingToImport: 'You already have all the suggestions',
      preset: 'Start from a preset (editable)',
      pickIcon: 'Pick an icon', pickChoreIcon: 'Pick a chore icon', pickRewardIcon: 'Pick a reward icon', changeIcon: 'Change icon',
      hasScore: '{name} has', noKidYet: 'No kids yet', unit: 'pts',
      addKidFirst: 'Add a kid under “Parents” first 🐣', noChores: 'No chores yet. Ask a parent to add some.', noRewards: 'No rewards yet. Ask a parent to add some.', noLogs: 'Nothing here yet',
      doneMark: '✅ Done', dailyTask: 'Daily', anytime: 'Anytime', short: '{n} more to go', canRedeem: 'Ready to redeem', pts: '{n} pts',
      redeemed: 'Redeemed: {title}', dailySuffix: ' (daily)', kidRow: '{avatar} {name} ({n} pts)',
      askChore: 'Did {name} finish “{title}”?', askRedeem: 'Spend {n} of {name}’s points on “{title}”?',
      askDeleteKid: 'Delete {name} with all their history and pets? This cannot be undone.', askDeleteChore: 'Delete the chore “{title}”?', askDeleteReward: 'Delete the reward “{title}”?',
      cheers: ['Awesome!', 'Great job!', 'What a helper!', 'Paws up for you!', 'Keep it going!'],
      earned: '+{n} pts, +{n} ⭐', notEnough: 'Not enough points yet. Keep going!', redeemOk: 'Redeemed: {title}', added: 'Added',
      tabPet: '🐾 Pet', starsLabel: '{n} stars to spend on pets', notNow: 'Not now', petBuy: 'Buy', comma: ', ',
      petAdoptTitle: 'Adopt a pet!', petAdoptMore: 'Adopt another pet', petAdoptHint: 'Every point you earn also gives you a ⭐. Stars are for your pet, and redeeming rewards never uses them up.', petAdoptPrice: 'Another pet costs {n} ⭐. You have {have} ⭐.',
      petNameLabel: 'Give it a name', petAdopt: '🐾 Adopt', petAdd: '+ Adopt', petShortBtn: '{n} more ⭐ needed', petLevel: 'Level {n} · {title}', petCuddle: 'Cuddle {name}',
      petLove: '💗 Affection', petHealth: '🍎 Health', petHappy: '😊 Happiness', petTop: 'Top level! You are its best friend ever.', petNext: 'For level {n}: {need}.', petNeedLove: '{n} more 💗', petNeedHealth: 'health {n}+', petNeedHappy: 'happiness {n}+', petPrize: ' Prize: {item}!',
      petLevelUp: 'Level {n}! {name} is now a {title} 🎉',
      petBasket: '🧺 Basket', petPlay: 'Play', petBasketHint: 'Tap to use. Treats today: {n} of {max}.', petBasketEmpty: 'Your basket is empty. Visit the shop below!',
      petWardrobe: '👒 Wardrobe', petWear: 'Wear', petOn: '✓ On', petWardrobeHint: 'All your pets can wear these.',
      petShop: '🛍️ Pet shop', shop_food: 'Treats', shop_toy: 'Toys', shop_outfit: 'Outfits', shop_furniture: 'Furniture', shop_medicine: 'Medicine', petHave: '✓ Yours', petShopHint: 'Points from chores also give you the same number of ⭐.',
      petShort: 'You need {n} more ⭐. Do chores to earn stars!', petAskBuy: 'Spend {n} of your {have} ⭐?', petNotEnough: 'Not enough stars yet. Keep going!',
      petSick: 'Achoo! {name} has the sniffles. Medicine will help.', petMissed: '{name} misses you. How about a cuddle or a game?', petTired: '{name} is a bit tired. A good meal would help.', petBored: '{name} wants to play!', petSleepy: '{name} is getting sleepy… Zzz…', petIdle: 'Tap me for a cuddle!',
      pet_adopted: 'Hello! I am yours now. Here are my first {count} treats!', pet_back: '{name} is so happy you came back! +{n} 💗', pet_cuddle: 'So cosy… +{n} 💗', pet_cuddleMax: 'So cosy… that was lots of cuddles today!', pet_eat: 'Yum, yum! +{n} 💗', pet_heal: 'All better! Thank you! +{n} 💗',
      pet_play: 'Wheee! +{n} 💗', pet_playMax: 'So fun! (No more 💗 from this today.)', pet_groom: 'So fresh and comfy! +{n} 💗', pet_newFurniture: '{item}, for me? +{n} 💗', pet_newOutfit: 'How do I look? +{n} 💗', pet_newToy: 'A new toy! Tap it in the basket to play.',
      pet_wearOn: 'How do I look?', pet_wearOff: 'All comfy again!', pet_bagged: '{item} is in your basket 🧺', pet_full: '{name} is full! More treats tomorrow.', pet_notSick: '{name} is not sick. Keep the medicine for later.', pet_vitaminMax: 'Vitamins are once a day. Try again tomorrow!',
      expired: 'Your sign-in expired. Please sign in again.', tooFast: 'Too fast! Wait a moment and try again.', offline: 'Can’t reach the server. Check your connection.', failed: 'That didn’t work. Please try again.',
      badLogin: 'Wrong email or password', badPassword: 'Wrong password', unlockChore: 'Add points: parent password', unlockRedeem: 'Redeem: parent password', unlockManage: 'Parents: enter your password', lock: 'Lock', tooManyLogin: 'Too many tries. Please wait a bit.', serverDown: 'Can’t reach the server. Please try again later.',
    },
  };

  let lang = localStorage.getItem('hp.lang');
  if (!STRINGS[lang]) lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';

  function t(key, params = {}) {
    const value = STRINGS[lang][key] ?? key;
    return typeof value === 'string' ? value.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '') : value;
  }

  function apply() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); n.setAttribute('aria-label', t(n.dataset.i18nPh)); });
    document.querySelectorAll('[data-i18n-label]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nLabel)); });
    // 按钮上显示的是“切换到”的语言
    document.querySelectorAll('.lang-btn').forEach((b) => { b.textContent = lang === 'zh' ? 'EN' : '中文'; });
  }

  function toggle() {
    lang = lang === 'zh' ? 'en' : 'zh';
    localStorage.setItem('hp.lang', lang);
    apply();
  }

  window.I18n = { t, apply, toggle, get lang() { return lang; } };
})();
