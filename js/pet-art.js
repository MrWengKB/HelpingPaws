/* 宠物的画法（内嵌 SVG，可换动物、毛色、表情和穿戴）。猫和穿戴来自 Meowtiply。
   所有动物共用同一张 200×200 画布、同样大小的身体和头、同样位置的眼睛，
   只有耳朵、口鼻、花纹和尾巴不同，所以每件穿戴只画一次就适合所有动物。
   新增动物：在 pet-core.js 加毛色和物品，在 pet-items.js 加图标，再在下面的 ANIMALS 加画法。 */
(() => {
  'use strict';
  const S = '#4A342E';
  const { SPECIES } = window.PetCore;

  const heart = (x, y, k, fill) =>
    `<path transform="translate(${x} ${y}) scale(${k})" d="M0 9 C-14 0 -9 -10 0 -4 C9 -10 14 0 0 9 Z" fill="${fill}" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>`;

  function eyes(mood, iris) {
    const arc = (d) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="4.2" stroke-linecap="round"/>`;
    if (mood === 'love' || mood === 'eat') return arc('M67 92 Q76 82 85 92') + arc('M115 92 Q124 82 133 92');
    if (mood === 'sleepy') return arc('M67 90 Q76 97 85 90') + arc('M115 90 Q124 97 133 90');
    const eye = (x) => `<ellipse cx="${x}" cy="90" rx="9.5" ry="10.5" fill="${S}"/>
      ${iris ? `<ellipse cx="${x}" cy="90.5" rx="7.6" ry="8.6" fill="${iris}"/><ellipse cx="${x}" cy="90.5" rx="4" ry="6.6" fill="${S}"/>` : ''}
      <circle cx="${x - 3}" cy="86" r="3.6" fill="#fff"/><circle cx="${x + 3.5}" cy="94" r="1.6" fill="#fff"/>`;
    let brows = '';
    if (mood === 'sad' || mood === 'sick') brows = arc('M66 77 L82 72') + arc('M134 77 L118 72');
    return eye(76) + eye(124) + brows;
  }

  /* 虎斑猫的条纹和浅色口鼻 */
  const tabbyFace = (c) => `<path d="M44 80 L55 83 M156 80 L145 83 M75 47 L79 57 M125 47 L121 57" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <ellipse cx="100" cy="109" rx="24" ry="15" fill="${c.belly}"/>`;
  const tabbyBody = (c) => `<path d="M64 143 L74 146 M63 156 L73 157 M136 143 L126 146 M137 156 L127 157" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;

  const tabbyTail = (c) => `<path d="M171 138 L163 141 M173 152 L164 151" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;

  function mouth(mood) {
    const line = (d) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (mood === 'eat' || mood === 'play') return `<path d="M91 104 Q100 122 109 104 Z" fill="#FF9E96" stroke="${S}" stroke-width="3.5" stroke-linejoin="round"/>`;
    if (mood === 'sad' || mood === 'sick') return line('M91 110 Q100 102 109 110');
    return line('M90 105 Q95 111 100 105 Q105 111 110 105');
  }

  /* 表情周围的小装饰 */
  function extras(mood) {
    if (mood === 'love') return heart(166, 52, 1.1, '#FF847C') + heart(34, 66, 0.8, '#FFB5B0') + heart(176, 92, 0.6, '#FFE07D');
    if (mood === 'sick') return `<g transform="rotate(32 128 112)"><rect x="124" y="104" width="7" height="30" rx="3.5" fill="#fff" stroke="${S}" stroke-width="2.5"/><circle cx="127.5" cy="134" r="5.5" fill="#FF847C" stroke="${S}" stroke-width="2.5"/></g>
      <path d="M164 58 Q156 72 164 76 Q172 72 164 58 Z" fill="#8FD3F4" stroke="${S}" stroke-width="2.5"/>`;
    if (mood === 'sleepy') return `<g font-family="Fredoka, sans-serif" font-weight="700" fill="${S}"><text x="158" y="62" font-size="24">z</text><text x="174" y="42" font-size="18">z</text></g>`;
    return '';
  }

  /* 穿戴：直接画在同一张画布上。layer 是层次：back 身后、body 头和爪子下面、front 最前面；box 是商店图标的取景范围 */
  const g = (body, w) => `<g stroke="${S}" stroke-width="${w || 4}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
  const star = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -8 L2.4 -2.6 8 -2 3.8 2 5 8 0 5 -5 8 -3.8 2 -8 -2 -2.4 -2.6 Z" fill="#FFE07D" stroke="none"/>`;
  const OUTFITS = {
    cape: { layer: 'back', box: '24 108 152 92', svg: g(`<path d="M70 118 Q40 146 32 184 Q66 194 100 188 Q134 194 168 184 Q160 146 130 118 Z" fill="#FF847C"/><path d="M58 146 Q50 164 47 184 M142 146 Q150 164 153 184" fill="none" stroke="#D95F58"/>`, 5) },
    sweater: { layer: 'body', box: '54 114 92 66', svg: g(`<path d="M64 166 A40 31 0 1 1 136 166 Q100 178 64 166 Z" fill="#8FD3F4"/><path d="M63 143 Q100 153 137 143 M62 157 Q100 167 138 157" fill="none" stroke="#FFF7EB" stroke-width="6"/><path d="M64 166 A40 31 0 1 1 136 166 Q100 178 64 166 Z" fill="none"/>`, 5) },
    collar: { layer: 'front', box: '54 104 92 50', svg: `<path d="M62 122 Q100 138 138 122" fill="none" stroke="${S}" stroke-width="12" stroke-linecap="round"/>
      <path d="M62 122 Q100 138 138 122" fill="none" stroke="#8EE0BE" stroke-width="7" stroke-linecap="round"/>
      <circle cx="100" cy="135" r="9" fill="#FFE07D" stroke="${S}" stroke-width="3.5"/><circle cx="100" cy="137" r="2" fill="${S}"/>` },
    bowtie: { layer: 'front', box: '66 104 68 60', svg: g(`<path d="M100 134 L76 121 Q71 134 76 148 Z" fill="#8EE0BE"/><path d="M100 134 L124 121 Q129 134 124 148 Z" fill="#8EE0BE"/><circle cx="100" cy="134" r="7" fill="#FFE07D"/>`) },
    scarf: { layer: 'front', box: '50 104 100 70', svg: g(`<path d="M114 128 L132 126 L136 164 L118 166 Z" fill="#FFE07D"/><path d="M118 154 L135 152" fill="none" stroke="#FF847C" stroke-width="5"/>`)
      + `<path d="M62 121 Q100 141 138 121" fill="none" stroke="${S}" stroke-width="20" stroke-linecap="round"/><path d="M62 121 Q100 141 138 121" fill="none" stroke="#FFE07D" stroke-width="13" stroke-linecap="round"/>
      <path d="M78 122 L75 133 M100 125 L100 137 M122 122 L125 133" stroke="#FF847C" stroke-width="5" stroke-linecap="round"/>` },
    glasses: { layer: 'front', box: '46 58 108 64', svg: g(`<circle cx="76" cy="90" r="17" fill="#8FD3F4" fill-opacity="0.25"/><circle cx="124" cy="90" r="17" fill="#8FD3F4" fill-opacity="0.25"/><path d="M93 88 Q100 82 107 88 M59 87 L45 82 M141 87 L155 82" fill="none"/>`) },
    partyhat: { layer: 'front', box: '66 -4 68 60', svg: g(`<path d="M100 8 L76 46 Q100 54 124 46 Z" fill="#8FD3F4"/><path d="M91 23 L110 25 M84 35 L117 37" fill="none" stroke="#FFE07D" stroke-width="5"/><path d="M100 8 L76 46 Q100 54 124 46 Z" fill="none"/><circle cx="100" cy="9" r="7" fill="#FF847C"/>`) },
    santahat: { layer: 'front', box: '58 -2 96 68', svg: g(`<path d="M70 46 Q76 8 108 8 Q138 10 144 44 Q130 30 124 48 Z" fill="#FF6F66"/><rect x="64" y="38" width="68" height="15" rx="7.5" fill="#fff"/><circle cx="144" cy="47" r="8" fill="#fff"/>`) },
    strawhat: { layer: 'front', box: '44 0 112 64', svg: g(`<ellipse cx="100" cy="44" rx="50" ry="11" fill="#FFE07D"/><path d="M73 41 Q74 9 100 9 Q126 9 127 41 Q100 50 73 41 Z" fill="#FFE07D"/><path d="M73 36 Q100 45 127 36" fill="none" stroke="#FF847C" stroke-width="8"/>`) },
    wizardhat: { layer: 'front', box: '50 -4 100 62', svg: g(`<ellipse cx="100" cy="45" rx="43" ry="9" fill="#A99AE0"/><path d="M73 43 Q88 20 112 3 Q114 24 127 43 Q100 51 73 43 Z" fill="#A99AE0"/>`) + star(100, 32, 0.9) + star(107, 16, 0.5) + star(87, 38, 0.45) },
    crown: { layer: 'front', box: '64 0 72 56', svg: g(`<path d="M78 46 L74 16 L89 30 L100 9 L111 30 L126 16 L122 46 Q100 38 78 46 Z" fill="#FFE07D"/><circle cx="100" cy="30" r="4" fill="#8FD3F4" stroke-width="2"/>`) },
    bow: { layer: 'front', box: '112 18 60 56', svg: `<g transform="translate(142 46) rotate(22)" stroke="${S}" stroke-width="3.5" stroke-linejoin="round" fill="#FF847C">
      <path d="M0 0 L-19 -11 Q-23 0 -19 11 Z"/><path d="M0 0 L19 -11 Q23 0 19 11 Z"/><circle r="6"/></g>` },
    flower: { layer: 'front', box: '34 22 52 52', svg: `<g transform="translate(60 48)" stroke="${S}" stroke-width="2.5">
      <g fill="#FF9E96"><circle cy="-9" r="7"/><circle cx="9" cy="-2" r="7"/><circle cx="5" cy="8" r="7"/><circle cx="-5" cy="8" r="7"/><circle cx="-9" cy="-2" r="7"/></g><circle r="5.5" fill="#FFE07D"/></g>` }
  };
  const ORDER = Object.keys(OUTFITS);
  const layer = (worn, name) => ORDER.filter((id) => worn.includes(id) && OUTFITS[id].layer === name).map((id) => OUTFITS[id].svg).join('');
  const outfitIcon = (id) => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${OUTFITS[id].box}" width="64" height="64">${OUTFITS[id].svg}</svg>`);

  const LINE = `stroke="${S}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const THIN = `stroke="${S}" stroke-width="4.5"`;
  const oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const mirror = (svg) => `${svg}<g transform="translate(200 0) scale(-1 1)">${svg}</g>`; // 左右对称的部分只画左边
  const mark = (d, color, w = 4.5) => `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const WHISKERS = mirror(mark('M24 92 L48 96 M24 108 L48 105', S, 3));
  const PINK_NOSE = '<path d="M95 98 L105 98 L100 104 Z" fill="#FF847C"/>';
  const ROUND_HEAD = (c) => oval(100, 86, 60, 47, c.base, LINE);
  const TEETH = `<path d="M95.5 108 H104.5 V115 Q100 117 95.5 115 Z M100 108 V115" fill="#fff" stroke="${S}" stroke-width="2"/>`;
  const calm = (mood) => mood === 'happy' || mood === 'love' || mood === 'sleepy';

  const HATS = window.PetCore.OUTFITS.filter((o) => o.slot === 'head').map((o) => o.id);

  /* 每种动物的不同之处：
     tail 尾巴 · body 身体花纹 · ears 头后面的耳朵 · head 头形 · face 眼睛下面的花纹
     lids 盖在眼睛上的 · top 没戴帽子时头上的 · front 头前面的耳朵 · muzzle(颜色, 表情) 鼻子和嘴 */
  const ANIMALS = {
    cat: {
      tail: (c) => `<path d="M136 172 C172 176 184 146 170 130 C162 122 150 128 155 138 C160 150 152 160 134 156" fill="${c.patch}" ${LINE}/>${c.tabby ? tabbyTail(c) : ''}`,
      body: (c) => (c.tabby ? tabbyBody(c) : ''),
      ears: (c) => `<path d="M48 74 L40 28 Q40 19 49 23 L86 46 Z" fill="${c.patch}" ${LINE}/>
        <path d="M152 74 L160 28 Q160 19 151 23 L114 46 Z" fill="${c.base}" ${LINE}/>
        <path d="M53 61 L48 34 L72 49 Z M147 61 L152 34 L128 49 Z" fill="#FFD1C7"/>`,
      head: ROUND_HEAD,
      face: (c) => `<path d="M45 67 C52 49 72 40 92 41 C84 58 68 70 45 67 Z" fill="${c.patch}"/>
        ${mark('M100 42 L100 55 M88 44 L90 54 M112 44 L110 54', c.stripe)}${c.tabby ? tabbyFace(c) : ''}`,
      muzzle: (c, mood) => PINK_NOSE + mouth(mood) + WHISKERS,
    },
    dog: {
      tail: (c) => `<path d="M134 168 C158 170 176 156 174 138 C172 122 152 122 154 136 C156 146 146 152 134 150 Z" fill="${c.patch}" ${LINE}/>`,
      body: (c) => (c.spot ? oval(126, 142, 9, 8, c.patch) : ''),
      ears: () => '',
      head: ROUND_HEAD,
      face: (c) => `${c.spot ? oval(125, 86, 20, 22, c.patch) : ''}${oval(100, 111, 28, 18, c.belly)}
        ${c.brows ? mirror(oval(79, 71, 7, 4.5, c.belly, 'transform="rotate(-14 79 71)"')) : ''}`,
      front: (c) => mirror(`<path d="M72 45 C50 38 30 50 25 74 C21 94 26 110 36 110 C48 110 48 92 51 80 C54 66 62 56 72 45 Z" fill="${c.patch}" ${LINE}/>`),
      muzzle: (c, mood) => `${calm(mood) ? `<path d="M94 110 V117 Q100 125 106 117 V110 Z" fill="#FF9E96" stroke="${S}" stroke-width="3" stroke-linejoin="round"/>` : ''}
        ${mouth(mood)}${oval(100, 100, 8.5, 6, S)}${oval(97, 98, 2.4, 1.5, '#fff')}`,
    },
    rabbit: {
      tail: (c) => `<circle cx="143" cy="162" r="14" fill="${c.belly}" ${LINE}/>`,
      body: () => '',
      ears: (c) => mirror(`<path d="M62 60 C42 38 36 6 52 4 C70 2 82 26 86 48 Z" fill="${c.patch}" ${LINE}/><path d="M63 46 C52 32 48 15 55 14 C64 14 72 30 75 43 Z" fill="#FFC9C4"/>`),
      head: ROUND_HEAD,
      face: (c) => (c.mask
        ? mirror(`<path d="M90 42 C70 42 43 58 43 88 C44 106 54 116 64 119 C80 112 92 96 94 78 C95 64 94 50 90 42 Z" fill="${c.patch}"/>`)
        : mark('M100 43 L100 52', c.stripe) + oval(100, 110, 24, 15, c.belly)),
      muzzle: (c, mood) => `${mood === 'eat' || mood === 'play' ? '' : TEETH}${PINK_NOSE}${mouth(mood)}${WHISKERS}`,
    },
    capybara: {
      tail: () => '',
      body: () => '',
      ears: (c) => mirror(oval(56, 51, 10, 11, c.patch, `${LINE} transform="rotate(-28 56 51)"`) + oval(55, 50, 3.5, 5, c.stripe, 'transform="rotate(-28 55 50)"')),
      head: (c) => `<path d="M100 39 C140 39 159 56 160 88 C161 118 146 133 100 133 C54 133 39 118 40 88 C41 56 60 39 100 39 Z" fill="${c.base}" ${LINE}/>`,
      face: (c) => `${mark('M93 41 L91 50 M100 40 L100 52 M107 41 L109 50', c.stripe, 4)}
        <path d="M100 72 C109 72 111 82 117 89 C128 95 137 102 136 115 C135 128 120 131 100 131 C80 131 65 128 64 115 C63 102 72 95 83 89 C89 82 91 72 100 72 Z" fill="${c.patch}"/>`,
      lids: (c, mood) => (mood === 'happy' || mood === 'sad' || mood === 'sick' // 半闭的眼睛，看起来很淡定
        ? mirror(`<path d="M64 85 C64 75 88 75 88 85 Q76 81 64 85 Z" fill="${c.base}"/>${mark('M65 86 Q76 81 87 86', S, 4)}`) : ''),
      muzzle: (c, mood) => `${mirror(oval(85, 101, 4, 5.5, S, 'transform="rotate(28 85 101)"'))}${mark('M100 107 V113', S, 3.5)}<g transform="translate(0 8)">${mouth(mood)}</g>`,
      // 没戴帽子时头上顶一颗柚子
      top: () => `<circle cx="100" cy="29" r="13" fill="#FFC23D" ${THIN}/><path d="M100 17 C102 9 110 8 114 11 C112 18 106 20 100 17 Z" fill="#7CCB8E" stroke="${S}" stroke-width="3" stroke-linejoin="round"/>${mark('M92 27 Q93 22 98 21', '#FFF0C4', 3)}`,
    },
    hamster: {
      tail: (c) => oval(141, 168, 8, 6, '#FFC9C4', LINE),
      body: () => '',
      ears: (c) => mirror(`<circle cx="58" cy="47" r="16" fill="${c.patch}" ${LINE}/><circle cx="59" cy="48" r="8" fill="#FFC9C4"/>`),
      head: (c) => `<path d="M100 39 C134 39 155 56 159 84 C172 98 166 127 140 131 C120 135 80 135 60 131 C34 127 28 98 41 84 C45 56 66 39 100 39 Z" fill="${c.base}" ${LINE}/>`,
      face: (c) => `<path d="M100 41 C108 41 112 50 109 62 C106 72 94 72 91 62 C88 50 92 41 100 41 Z" fill="${c.stripe}"/>
        ${mirror(oval(61, 110, 21, 17.5, c.belly))}${oval(100, 112, 26, 18, c.belly)}`,
      muzzle: (c, mood) => `${mood === 'eat' || mood === 'play' ? '' : TEETH}${PINK_NOSE}${mouth(mood)}${WHISKERS}`,
    },
  };

  /* 表情：happy | love | eat | play | sleepy | sad | sick */
  function draw({ species = 'cat', coat, mood = 'happy', worn = [] }) {
    const kind = SPECIES[species] ? species : 'cat';
    const { coats } = SPECIES[kind];
    const c = coats[coat] || Object.values(coats)[0];
    const a = ANIMALS[kind];
    const part = (name) => (a[name] ? a[name](c, mood) : '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="100" cy="184" rx="56" ry="10" fill="${S}" opacity="0.1"/>
      ${layer(worn, 'back')}
      <g class="k-tail">${part('tail')}</g>
      ${oval(100, 152, 40, 31, c.base, LINE)}
      ${oval(100, 158, 23, 20, c.belly)}
      ${part('body')}
      ${layer(worn, 'body')}
      ${oval(80, 178, 15, 10, c.base, THIN)}${oval(120, 178, 15, 10, c.base, THIN)}
      <g class="k-head">
        ${part('ears')}${part('head')}${part('face')}
        ${c.mask || c.spot ? eyeRings(c, mood) : ''}${eyes(mood, c.eye)}${part('lids')}
        ${oval(62, 105, 10, 6, '#FF9E96', 'opacity="0.75"')}${oval(138, 105, 10, 6, '#FF9E96', 'opacity="0.75"')}
        ${part('muzzle')}${part('front')}
      </g>
      ${worn.some((id) => HATS.includes(id)) ? '' : part('top')}
      ${layer(worn, 'front')}
      ${extras(mood)}
    </svg>`;
  }
  // 深色花纹上加一圈白边，眼睛才看得清
  const eyeRings = (c, mood) => {
    if (mood === 'love' || mood === 'eat' || mood === 'sleepy') return (c.mask ? [76, 124] : [124]).map((x) => oval(x, 90, 14, 12, c.base)).join('');
    return (c.mask ? [76, 124] : [124]).map((x) => oval(x, 90, 12, 13, c.base)).join('');
  };

  window.PetArt = { draw, outfitIcon };
})();
