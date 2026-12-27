/* 宠物的目录、价格、等级和照顾规则。
   浏览器和服务器共用这一个文件：浏览器用来显示，服务器（pb_hooks）用来计算和存档。
   改动后要同时更新网站和服务器上的 /opt/pocketbase/pb_hooks/pet-core.js，见 CLAUDE.md。 */
(function (root) {
  'use strict';

  /* 每种动物：名称、默认名字、毛色。毛色的 name 是 [中文, 英文]，其余是画图用的颜色 */
  var SPECIES = {
    cat: {
      name: ['小猫', 'Kitten'], nick: ['麻糬', 'Mochi'], coats: {
        ginger: { name: ['橘色', 'Ginger'], base: '#FFB26B', patch: '#FFA557', stripe: '#D97B35', belly: '#FFE8CC', eye: '#5DBB63', tabby: true },
        peach: { name: ['蜜桃', 'Peach'], base: '#FFF7EB', patch: '#FFB997', stripe: '#F29B74', belly: '#FFEBD6', dot: '#FFB997' },
        grey: { name: ['灰色', 'Grey'], base: '#D8DCE3', patch: '#AEB6C4', stripe: '#8C95A6', belly: '#F4F5F7' },
        snow: { name: ['雪白', 'Snow'], base: '#FFFFFF', patch: '#FFF0DA', stripe: '#EFD9B8', belly: '#FFF9F0' }
      }
    },
    dog: {
      name: ['小狗', 'Puppy'], nick: ['旺旺', 'Biscuit'], coats: {
        shiba: { name: ['柴犬黄', 'Shiba'], base: '#F4B06A', patch: '#E0924A', stripe: '#C97A35', belly: '#FFF3E0', brows: true },
        cream: { name: ['奶油', 'Cream'], base: '#FFF1D6', patch: '#F0CF9A', stripe: '#DDB67A', belly: '#FFFAF0' },
        choco: { name: ['巧克力', 'Chocolate'], base: '#B98259', patch: '#8F5E3C', stripe: '#75492C', belly: '#F0D6BC' },
        spotty: { name: ['黑白花', 'Spotty'], base: '#FFFFFF', patch: '#6B6470', stripe: '#6B6470', belly: '#F7F4F1', spot: true }
      }
    },
    rabbit: {
      name: ['小兔', 'Bunny'], nick: ['团团', 'Clover'], coats: {
        white: { name: ['雪白', 'White'], base: '#FFFFFF', patch: '#FFFFFF', stripe: '#F1DFDC', belly: '#FFF6F4', eye: '#E88A93' },
        grey: { name: ['灰色', 'Grey'], base: '#CDD0D9', patch: '#B4B8C6', stripe: '#969BAC', belly: '#F2F3F6' },
        brown: { name: ['棕色', 'Brown'], base: '#D9AE84', patch: '#C4946A', stripe: '#A87A52', belly: '#FBEBD8' },
        dutch: { name: ['黑白', 'Dutch'], base: '#FFFFFF', patch: '#7A7280', stripe: '#7A7280', belly: '#F8F5F3', mask: true }
      }
    },
    capybara: {
      name: ['水豚', 'Capybara'], nick: ['豚豚', 'Yuzu'], coats: {
        brown: { name: ['棕色', 'Brown'], base: '#C59668', patch: '#A87B50', stripe: '#8A6240', belly: '#DDB88F' },
        honey: { name: ['蜂蜜', 'Honey'], base: '#E5B777', patch: '#CC9853', stripe: '#AF7E3E', belly: '#F5D7A8' },
        cocoa: { name: ['可可', 'Cocoa'], base: '#9C7357', patch: '#7C573F', stripe: '#62432F', belly: '#BD9779' },
        cream: { name: ['奶茶', 'Milk tea'], base: '#EBD3B5', patch: '#D3B28C', stripe: '#B8946C', belly: '#F8E9D5' }
      }
    },
    hamster: {
      name: ['仓鼠', 'Hamster'], nick: ['豆豆', 'Peanut'], coats: {
        golden: { name: ['金色', 'Golden'], base: '#F7BE74', patch: '#E9A251', stripe: '#CF8636', belly: '#FFFAF0' },
        snow: { name: ['雪白', 'Snow'], base: '#FFFFFF', patch: '#F6E7DB', stripe: '#EBD6C6', belly: '#FFFAF6' },
        silver: { name: ['银灰', 'Silver'], base: '#C9CEDA', patch: '#AAB1C1', stripe: '#838BA0', belly: '#FAFBFD' },
        pudding: { name: ['布丁', 'Pudding'], base: '#FFE3A3', patch: '#F8CE78', stripe: '#E5B252', belly: '#FFFBEF' }
      }
    }
  };

  /* 同一档次的物品在各种动物之间价格和效果相同，只是东西不同。
     health / happy：健康、快乐加多少；love：亲密度；spot：家具在房间里的位置 */
  var TIERS = {
    food: [
      { price: 5, health: 3, happy: 8, love: 2 }, { price: 5, health: 5, happy: 5, love: 2 },
      { price: 10, health: 12, happy: 6, love: 3 }, { price: 10, health: 10, happy: 10, love: 4 },
      { price: 15, health: 12, happy: 18, love: 6 }
    ],
    toy: [
      { price: 20, health: 0, happy: 12, love: 3 }, { price: 25, health: 10, happy: 6, love: 3, groom: true },
      { price: 30, health: 2, happy: 18, love: 4 }, { price: 40, health: 0, happy: 25, love: 5 }
    ],
    furniture: [
      { price: 30, love: 8, spot: 'rug' }, { price: 40, love: 10, spot: 'bed' }, { price: 50, love: 12, spot: 'post' },
      { price: 60, love: 15, spot: 'wall' }, { price: 90, love: 20, spot: 'big' }
    ]
  };

  /* 每种动物自己的东西，顺序对应上面的档次。[id, 中文, 英文] */
  var GOODS = {
    cat: {
      food: [['fish', '小鱼干', 'Dried fish'], ['biscuit', '猫饼干', 'Cat biscuit'], ['milk', '猫咪牛奶', 'Kitten milk'], ['can', '金枪鱼罐头', 'Tuna can'], ['salmon', '鲜鱼', 'Fresh fish']],
      toy: [['yarn', '毛线球', 'Yarn ball'], ['brush', '软毛刷', 'Soft brush'], ['wand', '逗猫棒', 'Feather wand'], ['mouse', '猫薄荷老鼠', 'Catnip mouse']],
      furniture: [['rug', '小鱼地毯', 'Fish rug'], ['bed', '舒服猫窝', 'Cosy bed'], ['post', '猫抓柱', 'Scratching post'], ['window', '阳光窗户', 'Sunny window'], ['tree', '猫爬架', 'Cat tree']]
    },
    dog: {
      food: [['d-bone', '骨头饼干', 'Bone biscuit'], ['d-jerky', '鸡肉条', 'Chicken strip'], ['d-pumpkin', '南瓜泥', 'Pumpkin mash'], ['d-kibble', '香香狗粮', 'Bowl of kibble'], ['d-steak', '牛排', 'Steak']],
      toy: [['d-ball', '网球', 'Tennis ball'], ['d-bath', '泡泡浴', 'Bubble bath'], ['d-disc', '飞盘', 'Flying disc'], ['d-rope', '拔河绳', 'Tug rope']],
      furniture: [['d-rug', '骨头地毯', 'Bone rug'], ['d-bed', '软软狗窝', 'Puppy bed'], ['d-hydrant', '消防栓', 'Fire hydrant'], ['d-photo', '全家福', 'Paw picture'], ['d-house', '小狗屋', 'Dog house']]
    },
    rabbit: {
      food: [['r-carrot', '胡萝卜', 'Carrot'], ['r-lettuce', '生菜', 'Lettuce'], ['r-hay', '牧草', 'Hay bundle'], ['r-dandelion', '蒲公英', 'Dandelion'], ['r-berry', '草莓', 'Strawberry']],
      toy: [['r-ball', '草编球', 'Willow ball'], ['r-comb', '小梳子', 'Little comb'], ['r-tunnel', '钻钻隧道', 'Tunnel'], ['r-cups', '叠叠杯', 'Stacking cups']],
      furniture: [['r-rug', '胡萝卜地毯', 'Carrot rug'], ['r-nest', '稻草窝', 'Straw nest'], ['r-log', '磨牙木桩', 'Chew log'], ['r-moon', '月亮窗', 'Moon window'], ['r-castle', '兔子城堡', 'Bunny castle']]
    },
    capybara: {
      food: [['c-grass', '嫩青草', 'Fresh grass'], ['c-corn', '玉米', 'Corn'], ['c-lotus', '水草沙拉', 'Pond salad'], ['c-melon', '西瓜', 'Watermelon'], ['c-honeydew', '蜜瓜', 'Honeydew']],
      toy: [['c-duck', '小黄鸭', 'Rubber duck'], ['c-scrub', '搓澡刷', 'Bath brush'], ['c-bubble', '泡泡瓶', 'Bubble bottle'], ['c-yuzu', '顶柚子', 'Yuzu stack']],
      furniture: [['c-rug', '荷叶地毯', 'Lily pad rug'], ['c-cushion', '蒲团', 'Straw cushion'], ['c-bamboo', '竹子流水', 'Bamboo fountain'], ['c-mount', '远山挂画', 'Mountain picture'], ['c-spring', '柚子温泉', 'Yuzu hot spring']]
    },
    hamster: {
      food: [['h-seed', '葵花籽', 'Sunflower seed'], ['h-oat', '燕麦', 'Oats'], ['h-broccoli', '西兰花', 'Broccoli'], ['h-walnut', '核桃', 'Walnut'], ['h-cheese', '奶酪', 'Cheese']],
      toy: [['h-tube', '纸筒', 'Paper tube'], ['h-sand', '沙浴盆', 'Sand bath'], ['h-ball', '滚滚球', 'Roll ball'], ['h-seesaw', '跷跷板', 'Seesaw']],
      furniture: [['h-rug', '饼干地毯', 'Cookie rug'], ['h-cup', '茶杯床', 'Teacup bed'], ['h-water', '饮水瓶', 'Water bottle'], ['h-flower', '向日葵画', 'Sunflower picture'], ['h-wheel', '大跑轮', 'Running wheel']]
    }
  };

  /* 所有动物都能用 */
  var MEDICINE = [
    { id: 'vitamins', name: ['维生素滴剂', 'Vitamin drops'], price: 10, health: 20, happy: 0, love: 2 },
    { id: 'medicine', name: ['感冒药', 'Sniffle medicine'], price: 15, health: 45, happy: 5, love: 4 }
  ];
  /* 穿戴放在小朋友的衣柜里，买一次，所有宠物都能穿。同一个 slot 只能穿一件 */
  var OUTFITS = [
    { id: 'bowtie', name: ['领结', 'Bow tie'], price: 20, slot: 'neck', love: 5 },
    { id: 'partyhat', name: ['派对帽', 'Party hat'], price: 25, slot: 'head', love: 5 },
    { id: 'santahat', name: ['圣诞帽', 'Santa hat'], price: 25, slot: 'head', love: 5 },
    { id: 'scarf', name: ['暖暖围巾', 'Warm scarf'], price: 30, slot: 'neck', love: 6 },
    { id: 'glasses', name: ['圆眼镜', 'Round glasses'], price: 30, slot: 'face', love: 6 },
    { id: 'strawhat', name: ['草帽', 'Straw hat'], price: 35, slot: 'head', love: 6 },
    { id: 'wizardhat', name: ['魔法帽', 'Wizard hat'], price: 45, slot: 'head', love: 8 },
    { id: 'sweater', name: ['条纹毛衣', 'Stripy sweater'], price: 50, slot: 'body', love: 10 },
    { id: 'cape', name: ['英雄披风', 'Hero cape'], price: 60, slot: 'back', love: 12 },
    /* 升级送的，不出售 */
    { id: 'collar', name: ['铃铛项圈', 'Bell collar'], level: 3, slot: 'neck' },
    { id: 'bow', name: ['红色蝴蝶结', 'Red bow'], level: 5, slot: 'rightEar' },
    { id: 'flower', name: ['小花', 'Flower'], level: 7, slot: 'leftEar' },
    { id: 'crown', name: ['金色皇冠', 'Golden crown'], level: 10, slot: 'head' }
  ];

  /* 升到每一级需要的亲密度（第 0 项是 1 级） */
  var LEVELS = [0, 20, 50, 90, 140, 200, 270, 350, 440, 540];
  var TITLES = [['迷你', 'Tiny'], ['好奇', 'Curious'], ['爱玩', 'Playful'], ['黏人', 'Cuddly'], ['聪明', 'Clever'],
    ['勇敢', 'Brave'], ['花花', 'Flower'], ['超级', 'Super'], ['明星', 'Star'], ['皇家', 'Royal']];

  var RULES = {
    levelNeeds: 60,      // 健康和快乐都到这个数才能升级
    sickBelow: 40,       // 健康低于这个数会感冒
    sadBelow: 45,
    healthPerDay: 8, happyPerDay: 12,
    floor: 25,           // 最低只降到这里：宠物不会死，也不会离开
    furnitureSlow: 0.08, // 每件家具让下降慢 8%
    treatsPerDay: 5, cuddlesPerDay: 8, playsPerToy: 3,
    visitLove: 3,
    welcomeFood: 3,      // 领养时送 3 份第一种食物
    maxPets: 6,          // 每个小朋友最多几只
    nextPetPrice: 100    // 第一只免费，之后每只的星星
  };

  var DAY = 86400000;
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function clamp(v) { return Math.max(0, Math.min(100, v)); }
  function copy(o, extra) {
    var out = {}, k;
    for (k in o) out[k] = o[k];
    for (k in extra) out[k] = extra[k];
    return out;
  }

  var CATALOG = {};
  Object.keys(GOODS).forEach(function (species) {
    var list = [];
    ['food', 'toy', 'furniture'].forEach(function (cat) {
      GOODS[species][cat].forEach(function (g, i) {
        list.push(copy(TIERS[cat][i], { id: g[0], name: [g[1], g[2]], cat: cat }));
      });
    });
    MEDICINE.forEach(function (m) { list.push(copy(m, { cat: 'medicine' })); });
    OUTFITS.forEach(function (o) { list.push(copy(o, { cat: 'outfit' })); });
    CATALOG[species] = list;
  });
  function find(species, id) {
    return CATALOG[species].filter(function (i) { return i.id === id; })[0];
  }

  function newState(species, now, day) {
    var bag = {};
    bag[CATALOG[species][0].id] = RULES.welcomeFood;
    return {
      affection: 0, health: 70, happy: 70, level: 1, updated: now,
      bag: bag, owned: {}, worn: {},
      day: { date: day, treats: 0, cuddles: 0, plays: {}, vitamins: false }
    };
  }

  function isSick(s) { return s.health < RULES.sickBelow; }

  /* 按经过的时间降低健康和快乐；新的一天重置次数。返回是否是新的一天 */
  function refresh(species, s, now, day) {
    var days = Math.max(0, now - s.updated) / DAY;
    var furniture = CATALOG[species].filter(function (i) { return i.cat === 'furniture' && s.owned[i.id]; }).length;
    var slow = 1 - furniture * RULES.furnitureSlow;
    function drift(v, perDay) { return v <= RULES.floor ? v : Math.max(RULES.floor, v - perDay * days * slow); }
    s.health = drift(s.health, RULES.healthPerDay);
    s.happy = drift(s.happy, RULES.happyPerDay);
    s.updated = now;
    if (day <= s.day.date) return false; // 只往前走，换设备或改时区不会重复领
    s.day = { date: day, treats: 0, cuddles: 0, plays: {}, vitamins: false };
    s.affection += RULES.visitLove;
    return true;
  }

  function checkLevel(s, wardrobe) {
    var before = s.level;
    while (s.level < LEVELS.length && s.affection >= LEVELS[s.level] && s.health >= RULES.levelNeeds && s.happy >= RULES.levelNeeds) {
      s.level++;
      OUTFITS.forEach(function (o) {
        if (o.level !== s.level) return;
        if (wardrobe.indexOf(o.id) < 0) wardrobe.push(o.id);
        s.worn[o.slot] = o.id;
      });
    }
    return s.level > before;
  }

  /* 执行一个动作。g = { species, state, stars, wardrobe }，直接修改 g。
     返回 { code, love, level }：code 是给界面显示的结果，level 只在升级时有。
     不合法时抛出字符串：invalid / not_enough / owned */
  function act(g, action, id, now, day) {
    var s = g.state, r = { code: '', love: 0 };
    var newDay = refresh(g.species, s, now, day);
    var item = id ? find(g.species, id) : null;
    if (action !== 'visit' && action !== 'cuddle' && !item) throw 'invalid';

    if (action === 'visit') {
      if (newDay) { r.code = 'back'; r.love = RULES.visitLove; }
    } else if (action === 'cuddle') {
      if (s.day.cuddles < RULES.cuddlesPerDay) {
        s.day.cuddles++;
        s.happy = clamp(s.happy + 2);
        r.code = 'cuddle'; r.love = 1;
      } else r.code = 'cuddleMax';
    } else if (action === 'use') use(s, item, r);
    else if (action === 'buy') buy(g, item, r);
    else if (action === 'wear') {
      if (item.cat !== 'outfit' || g.wardrobe.indexOf(id) < 0) throw 'invalid';
      if (s.worn[item.slot] === id) { delete s.worn[item.slot]; r.code = 'wearOff'; }
      else { s.worn[item.slot] = id; r.code = 'wearOn'; }
    } else throw 'invalid';

    if (action !== 'visit') s.affection += r.love; // 每天回来的奖励在 refresh 里加过了
    if (checkLevel(s, g.wardrobe)) r.level = s.level;
    return r;
  }

  function use(s, item, r) {
    if (item.cat === 'toy') {
      if (!s.owned[item.id]) throw 'invalid';
      var plays = s.day.plays[item.id] || 0;
      s.day.plays[item.id] = plays + 1;
      r.love = plays < RULES.playsPerToy ? item.love : 0;
      r.code = !r.love ? 'playMax' : item.groom ? 'groom' : 'play';
    } else if (item.cat === 'food' || item.cat === 'medicine') {
      if (!(s.bag[item.id] > 0)) throw 'invalid';
      if (item.cat === 'food' && s.day.treats >= RULES.treatsPerDay) { r.code = 'full'; return; }
      if (item.id === 'medicine' && !isSick(s)) { r.code = 'notSick'; return; }
      if (item.id === 'vitamins' && s.day.vitamins) { r.code = 'vitaminMax'; return; }
      if (item.cat === 'food') s.day.treats++;
      if (item.id === 'vitamins') s.day.vitamins = true;
      s.bag[item.id]--;
      r.love = item.love;
      r.code = item.cat === 'food' ? 'eat' : 'heal';
    } else throw 'invalid';
    s.health = clamp(s.health + item.health);
    s.happy = clamp(s.happy + item.happy);
  }

  function buy(g, item, r) {
    var s = g.state;
    if (!item.price) throw 'invalid';
    if (item.cat === 'outfit' ? g.wardrobe.indexOf(item.id) >= 0 : s.owned[item.id]) throw 'owned';
    if (g.stars < item.price) throw 'not_enough';
    g.stars -= item.price;
    if (item.cat === 'food' || item.cat === 'medicine') {
      s.bag[item.id] = (s.bag[item.id] || 0) + 1;
      r.code = 'bagged';
    } else if (item.cat === 'outfit') {
      g.wardrobe.push(item.id);
      s.worn[item.slot] = item.id;
      s.happy = clamp(s.happy + 5);
      r.code = 'newOutfit'; r.love = item.love;
    } else {
      s.owned[item.id] = true;
      if (item.cat === 'furniture') {
        s.happy = clamp(s.happy + 8);
        r.code = 'newFurniture'; r.love = item.love;
      } else r.code = 'newToy';
    }
  }

  var api = {
    SPECIES: SPECIES, CATALOG: CATALOG, OUTFITS: OUTFITS, LEVELS: LEVELS, TITLES: TITLES, RULES: RULES,
    find: find, isSick: isSick, newState: newState, act: act,
    validCoat: function (species, coat) { return has(SPECIES, species) && has(SPECIES[species].coats, coat); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PetCore = api;
})(typeof window !== 'undefined' ? window : this);
