/* HelpingPaws 原创图标集（48×48，手绘风扁平图标） */
(() => {
  'use strict';
  const INK = '#4a3428';
  const O = '#ff9f5a', Y = '#ffd35c', G = '#7cc98a', B = '#7fb8f0', P = '#f7a1b5', V = '#b9a3ee', W = '#ffffff', N = '#c98f62';
  const r = (x, y, w, h, fill, rx = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
  const c = (cx, cy, rad, fill) => `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${fill}"/>`;
  const p = (d, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;

  // [中文名, 英文名, 图形]
  const chores = {
    bed: ['整理床铺', 'Make the bed', r(5, 24, 38, 12, B) + r(9, 17, 13, 8, W) + p('M5 12v30M43 28v14')],
    petfood: ['喂宠物', 'Feed the pet', p('M7 27h34l-4 13H11z', O) + p('M13 27c1-8 21-8 22 0z', N) + c(24, 34, 3, W)],
    toys: ['收拾玩具', 'Tidy toys', r(7, 25, 16, 16, P) + r(25, 25, 16, 16, B) + p('M14 22L24 7l10 15z', Y)],
    dishes: ['摆碗筷', 'Set the table', c(20, 25, 14, W) + c(20, 25, 7, B) + p('M37 8l2 34M43 8l-2 34')],
    plant: ['浇花', 'Water plants', p('M15 31h18l-3 12H18z', O) + p('M24 31V15') + p('M24 20C12 22 10 12 11 9c8-1 13 3 13 11z', G) + p('M24 24c11 1 14-8 13-11-8-1-13 3-13 11z', G)],
    trash: ['倒垃圾', 'Take out trash', p('M11 15h26l-3 27H14z', G) + r(8, 10, 32, 5, G) + p('M19 10V6h10v4M19 22v13M29 22v13')],
    broom: ['扫地', 'Sweep', p('M38 6L23 25') + p('M18 21l12 10-10 12L5 33z', Y) + p('M12 31l9 8M16 27l9 8')],
    teeth: ['刷牙', 'Brush teeth', r(5, 27, 38, 7, B) + r(27, 18, 15, 9, W, 2) + p('M32 18v9M37 18v9') + c(13, 14, 4, W) + c(21, 9, 3, W)],
    laundry: ['叠衣服', 'Fold clothes', p('M17 8L5 16l5 9 5-3v20h18V22l5 3 5-9-12-8c-2 5-12 5-14 0z', V)],
    homework: ['写作业', 'Homework', r(8, 7, 26, 35, W) + p('M14 15h14M14 22h10') + p('M40 14l5 4-15 20-7 3 2-8z', Y)],
    reading: ['阅读', 'Reading', p('M24 13C18 8 10 9 5 11v28c5-2 13-3 19 2 6-5 14-4 19-2V11c-5-2-13-3-19 2z', W) + p('M24 13v28M10 18h8M10 25h8M30 18h8M30 25h8')],
    bath: ['洗澡', 'Bath time', p('M6 26h36c0 9-6 14-12 14H18C12 40 6 35 6 26z', B) + p('M13 40l-2 4M35 40l2 4M10 26V11c0-5 8-5 8 0') + c(24, 20, 4, W) + c(32, 16, 3, W)],
    backpack: ['整理书包', 'Pack school bag', p('M17 13V9c0-5 14-5 14 0v4') + r(10, 13, 28, 30, O, 10) + r(15, 27, 18, 11, Y)],
    shoes: ['摆鞋子', 'Put shoes away', p('M7 16h13l4 9c7 2 18 3 18 10v3H7z', P) + p('M7 33h35M22 22l-5 3M26 26l-5 3')],
    music: ['练琴', 'Practice music', p('M18 34V11l22-5v23') + c(13, 35, 6, V) + c(35, 30, 6, V)],
    veggie: ['帮忙做饭', 'Help cook', p('M16 20c10-4 16 4 13 8L9 43c-3 1-5-1-4-4z', O) + p('M27 20c-1-9 4-13 7-14 1 4 0 7-2 9 3-3 8-4 11-2-2 6-9 9-16 7z', G) + p('M16 29l5 4M12 36l4 3')],
    dress: ['穿衣服', 'Get dressed', p('M19 8c0 6 10 6 10 0l8 4-4 9-3-1 6 22H12l6-22-3 1-4-9z', P) + p('M18 20h12')],
    basket: ['脏衣入篮', 'Laundry basket', p('M14 19c-2-9 7-10 10-5 4-7 14-3 10 5z', B) + p('M8 19h32l-4 23H12z', N) + p('M17 25v11M24 25v11M31 25v11')],
    wipe: ['擦桌子', 'Wipe the table', p('M12 14l20-6 8 18-20 7z', Y) + p('M6 41h36M8 33c3-3 6 3 9 0') + c(40, 9, 2.500, B)],
    sort: ['分衣服', 'Sort laundry', r(5, 29, 17, 13, B) + r(26, 29, 17, 13, P) + p('M17 8l-7 4 3 6 3-2v8h16v-8l3 2 3-6-7-4c-2 4-12 4-14 0z', V)],
    parcel: ['拿快递', 'Carry parcels', p('M6 16l18-8 18 8v18l-18 9-18-9z', N) + p('M6 16l18 8 18-8M24 24v19M15 12l18 8')],
  };
  const rewards = {
    story: ['听故事', 'Story time', p('M33 5c-8 1-10 11-3 15 4 2 9 1 11-2-9 1-13-6-8-13z', Y) + p('M22 24c-5-4-11-3-16-1v18c5-2 11-3 16 1 5-4 11-3 16-1V23c-5-2-11-3-16 1z', W) + p('M22 24v18')],
    meal: ['选大餐', 'Pick a meal', p('M6 25h36c0 11-8 17-18 17S6 36 6 25z', O) + p('M14 19c-4-5 4-7 0-13M25 19c-4-5 4-7 0-13M36 19c-4-5 4-7 0-13')],
    sticker: ['小贴纸', 'Stickers', p('M8 8h32v20L28 40H8z', V) + p('M40 28H28v12z', W) + p('M22 13l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z', Y)],
    gift: ['礼物', 'Gift', r(8, 21, 32, 21, P) + r(5, 14, 38, 8, P) + r(21, 14, 6, 28, Y, 0) + p('M24 14C14 14 13 5 18 6c4 1 6 8 6 8s2-7 6-8c5-1 4 8-6 8z', Y)],
    icecream: ['冰淇淋', 'Ice cream', p('M14 24h20L24 44z', N) + c(24, 18, 11, P) + c(24, 7, 3, O)],
    tv: ['看动画', 'Cartoons', r(5, 13, 38, 27, B, 6) + p('M20 20l11 6.500-11 6.500z', W) + p('M16 5l8 8 8-8M14 40l-3 4M34 40l3 4')],
    park: ['去公园', 'Park trip', r(21, 28, 6, 15, N, 1) + p('M24 5c9 0 12 7 11 11 8 3 7 18-4 17H17C6 34 5 19 13 16c-1-4 2-11 11-11z', G) + p('M6 43h36')],
    book: ['新绘本', 'New book', r(10, 6, 29, 36, V) + p('M16 6v36') + c(28, 19, 5, Y) + p('M22 31h13')],
    game: ['玩游戏', 'Game time', p('M14 15h20c9 0 13 22 7 23-4 1-7-7-10-7H17c-3 0-6 8-10 7C1 37 5 15 14 15z', V) + p('M15 20v9M10.500 24.500h9') + c(32, 21, 2.500, Y) + c(36, 27, 2.500, P)],
    cake: ['吃蛋糕', 'Cake', r(8, 23, 32, 19, Y) + p('M8 26c0-9 32-9 32 0-3 6-7-1-11 3s-7-3-11 0-8 1-10-3z', P) + p('M24 20v-8') + p('M24 4c4 4 3 8 0 8s-4-4 0-8z', O)],
    candy: ['糖果', 'Candy', p('M14 24L4 16v16zM34 24l10-8v16z', Y) + c(24, 24, 12, P) + p('M19 16c10 2 12 10 10 17')],
    bike: ['骑车', 'Bike ride', c(12, 33, 9, W) + c(36, 33, 9, W) + p('M12 33l8-14h12l4 14H23l-6-14M16 13h7M32 19l-2-8h6')],
    movie: ['看电影', 'Movie', p('M5 13h38v7c-6 0-6 9 0 9v7H5v-7c6 0 6-9 0-9z', O) + p('M31 16v3M31 23v3M31 30v3') + c(19, 24.500, 5, Y)],
    balloon: ['去游乐场', 'Theme park', p('M24 4c10 0 15 8 14 16-1 7-8 13-14 13S11 27 10 20C9 12 14 4 24 4z', O) + p('M21 37h6l-3-4z', O) + p('M24 37c-5 3 5 4 0 8')],
    pizza: ['吃披萨', 'Pizza', p('M6 12c11-9 25-9 36 0L24 44z', Y) + p('M6 12c11-9 25-9 36 0l-3 5c-9-7-21-7-30 0z', N) + c(20, 21, 3.500, O) + c(29, 24, 3.500, O) + c(23, 32, 3, O)],
    star: ['小惊喜', 'Surprise', p('M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z', Y)],
  };

  const all = { ...chores, ...rewards };
  const has = (key) => Object.prototype.hasOwnProperty.call(all, key);

  const name = (key) => (has(key) ? all[key][window.I18n.lang === 'zh' ? 0 : 1] : '');

  // 只拼接上面的固定内容；数据库里的值仅用来查表
  function svg(key, fallback = 'star') {
    const id = has(key) ? key : fallback;
    const body = all[id][2];
    const t = document.createElement('template');
    t.innerHTML = `<svg class="ico" viewBox="0 0 48 48" role="img" aria-label="${name(id)}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
    return t.content.firstChild;
  }

  window.PawIcons = {
    svg,
    sets: { chores: Object.keys(chores), rewards: Object.keys(rewards) },
    name,
  };
})();
