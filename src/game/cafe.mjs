// A page of the station café's ticket book for each chapter.
const tickets = [
  [
    6,
    'Diana',
    'Diana',
    [1, 3, 7],
    '可可要温的，奶泡堆高一点嘛。我想印个爪印！',
    'Warm cocoa, please. Pile the foam high so I can leave a paw print!',
    '喵？怎么有两个印子……尾巴！不许偷喝呀！',
    'Mew? How did I get TWO prints? Tail! No sneaking sips!',
  ],
  [
    1,
    '米拉',
    'Mira',
    [2, 4, 8],
    '夜巡带一壶蜂蜜红茶。要烫的，绕完站台就刚好。',
    'Hot tea with honey. One lap of the platform and it’ll be just right.',
    '灯芯还没点，窗上就亮了一盏。是杯子里的月亮。',
    'My lamp’s out, but there’s a light in the window. The moon in my cup.',
  ],
  [
    2,
    '司闸官',
    'Sluice keeper',
    [2, 5, 6],
    '给我一杯冰红茶，放片橙子。浮在上面就好。',
    'Iced tea. Float a slice of orange on top, would you?',
    '小时候我拿它当船，勺子当桨。嘘，借我把勺子。',
    'As a boy I used to row that little boat with a spoon. Got a spoon?',
  ],
  [
    0,
    '修表匠',
    'Watchmaker',
    [1, 5, 8],
    '烫可可，加橙子。借我听听店门的铃，响得不太对。',
    'Hot cocoa with orange. Let me hear that doorbell again. It sounds off.',
    '修好了。铃里卡了枚纽扣。谁的围裙少一颗？',
    'Fixed it. A button was stuck inside. Anyone missing one from an apron?',
  ],
  [
    5,
    'Ice',
    'Ice',
    [0, 3, 6],
    '冰咖啡，奶泡盖满。你自己说的，猜中杯底的字就免洗碗，是吧。',
    'Iced coffee. Cover it in foam. Guess the word at the bottom and skip dishes, right?',
    '“晚点”。杯底的字我刻的。行吧，抹布给你。',
    '“Delayed.” I engraved the cups. Here’s your dishcloth.',
  ],
  [
    7,
    'Yuki',
    'Yuki',
    [0, 4, 7],
    '温咖啡就好，这次加蜂蜜。诶，门口那张小凳子还在吗？',
    'Warm coffee, honey this time. Oh, is that little stool still by the door?',
    '三个人，四张凳子。嗯呢，刚刚好。我去把那张擦干净。',
    'Three of us, four stools. Mm, that’s just right. I’ll go dust it off.',
  ],
];

// Each pixel sprite uses a shadow, a body colour and a highlight.
const pantry = [
  ['咖啡', 'Coffee', '683536 b16343 fbb275', '  22331/ 2333211/23332111/23211221/22112221/1122221/ 11111'],
  ['可可', 'Cocoa', '5d2a26 b85a36 f3955a', '   33333/  321321/ 3213211/ 3333311/3213211/211211/11111'],
  ['红茶', 'Tea', '247670 60b66e d4e57c', '      22/   22231/  233211/ 223221/ 23211/ 311/3'],
  ['奶泡', 'Foam', 'c0917d f4d5a9 fff5dd', '   33/  3322/ 332223/  233332/ 3332322/33222221/ 111111'],
  ['蜂蜜', 'Honey', 'aa542a f4a823 fff4a6', ' 333333/ 111111/  2222/ 322222/ 323331/ 322221/  1111'],
  [
    '橙子',
    'Orange',
    'cc591a ff9628 fff1ab',
    '  2222/ 233332/23133132/23311332/23311332/23133132/ 233332/  2222',
  ],
  ['冰', 'Iced', '4172b0 76cdeb e7ffff', '  33333/ 3222233/32222321/33333221/32232221/3223221/332321/11111'],
  ['温', 'Warm', 'b76639 fdae5b fff4a1', '   2/  232/   2/ 233332/ 3222211/ 3222211/  1111'],
  ['烫', 'Hot', 'bb392c f47932 ffed80', '   2/   22/  2222/  22321/ 1223321/ 1233321/  12321/   111'],
];

function drawCup(el, [base, garnish, heat]) {
  const c = el.getContext('2d');
  c.clearRect(0, 0, 36, 30);
  const box = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const cream = '#fff0be',
    shade = '#8c5942',
    gilt = '#d39950';
  box('#090711', 2, 26, 32, 2);
  box(shade, 6, 25, 24, 2);
  box(gilt, 3, 24, 30, 2);
  box(cream, 2, 24, 30, 1);
  box(gilt, 24, 13, 7, 8);
  box(cream, 25, 13, 5, 2);
  box('#22152a', 25, 15, 4, 4);
  box(shade, 10, 22, 14, 2);
  box('#f5b959', 8, 11, 18, 11);
  box('#558993', 9, 12, 16, 10);
  box('#24616c', 11, 13, 14, 9);
  box('#174554', 20, 13, 5, 9);
  box(cream, 7, 10, 20, 3);
  box(base == null ? shade : ['#381923', '#a74932', '#e38124'][base], 9, 10, 16, 2);
  box(gilt, 13, 17, 7, 1);
  box(gilt, 16, 14, 1, 7);
  box(cream, 15, 16, 3, 3);
  if (garnish === 3) {
    box('#fff3d9', 10, 9, 14, 3);
    box('#fff3d9', 14, 7, 6, 2);
    box('#ffcea0', 16, 9, 2, 1);
  } else if (garnish === 4) {
    box('#ffa21d', 10, 10, 12, 2);
    box('#ffc738', 10, 12, 2, 4);
  } else if (garnish === 5) {
    box('#ffb147', 21, 6, 5, 6);
    box('#ff7923', 20, 7, 7, 4);
    box(cream, 22, 8, 3, 2);
  }
  if (heat === 6) {
    for (const x of [11, 17]) {
      box('#81c7ef', x, 9, 4, 3);
      box('#dcffff', x, 9, 2, 1);
    }
  } else if (heat != null) {
    for (const x of heat === 8 ? [10, 15, 20] : [15]) {
      box('#faddb485', x, 1, 2, 2);
      box('#faddb4ae', x + 1, 3, 2, 2);
      box('#faddb4dd', x, 5, 2, 2);
    }
  }
}

export function cafe(list, room, book, actions, en) {
  const { unlocked, served } = book.data;
  const chapter = book.read(unlocked ?? room.id).zone;
  const lang = Number(en);
  const label = (id) => pantry[id][lang];
  function add(parent, tag, text = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function canvas(parent, width, height) {
    const el = add(parent, 'canvas');
    el.setAttribute('aria-hidden', 'true');
    el.width = width;
    el.height = height;
    return el;
  }
  const shop = add(list, 'section');
  shop.id = 'station-cafe';
  const mast = add(shop, 'header');
  add(mast, 'b', en ? 'Station Café' : '旧站小店');
  const count = add(mast, 'small');
  const row = add(shop, 'div');
  row.className = 'tickets';
  const orders = tickets.map(([, zh, name], id) => {
    const button = add(row, 'button');
    button.dataset.customer = id;
    button.disabled = id > chapter;
    const title =
      (en ? 'Ch. ' + (id + 1) : '第 ' + (id + 1) + ' 章') +
      (button.disabled ? (en ? ' · Locked' : ' · 尚未开放') : ' · ' + (en ? name : zh));
    button.title = title;
    button.onclick = () => select(id);
    return button;
  });
  const guest = add(shop, 'div');
  guest.className = 'guest';
  const photo = canvas(guest, 128, 128);
  const text = add(guest, 'div');
  const speaker = add(text, 'b');
  const order = add(text, 'div');
  const bench = add(shop, 'div');
  bench.className = 'counter';
  const shelf = add(bench, 'div');
  shelf.className = 'pantry';
  let active, mix;
  const ingredients = pantry.map((item, id) => {
    const button = add(shelf, 'button');
    button.dataset.mix = id;
    const c = canvas(button, 8, 8).getContext('2d');
    const colors = item[2].split(' ');
    item[3].split('/').forEach((row, y) => {
      for (const [x, n] of [...row].entries()) {
        if (n === ' ') continue;
        c.fillStyle = '#' + colors[n - 1];
        c.fillRect(x, y, 1, 1);
      }
    });
    button.append(label(id));
    button.onclick = () => {
      mix[Math.floor(id / 3)] = id;
      update();
    };
    return button;
  });
  const tray = add(bench, 'div');
  tray.className = 'tray';
  const cup = canvas(tray, 36, 30);
  const taste = add(tray, 'button');
  taste.id = 'taste';
  const note = add(shop, 'div');
  note.id = 'tasting';
  note.setAttribute('role', 'status');

  function stamp() {
    count.textContent = (en ? 'Stamps  ' : '集章  ') + served.length + ' / ' + tickets.length;
    orders.forEach((button, id) => {
      const done = served.includes(id);
      button.classList.toggle('stamped', done);
      button.textContent = (done ? '✓ ' : '') + ['I', 'II', 'III', 'IV', 'V', 'VI'][id];
      button.setAttribute('aria-label', button.title + (done ? (en ? ' · Served' : ' · 已送达') : ''));
    });
  }
  function select(id) {
    active = id;
    const item = tickets[id],
      face = item[0];
    orders.forEach((button, i) => button.setAttribute('aria-pressed', i === id));
    const c = photo.getContext('2d');
    c.clearRect(0, 0, 128, 128);
    c.drawImage(actions.art.faces, (face % 4) * 128, Math.floor(face / 4) * 128, 128, 128, 0, 0, 128, 128);
    speaker.textContent = item[1 + lang];
    order.textContent = item[4 + lang];
    mix = [null, null, null];
    update();
  }
  function update() {
    ingredients.forEach((btn, i) => btn.setAttribute('aria-pressed', mix.includes(i)));
    drawCup(cup, mix);
    taste.disabled = mix.includes(null);
    taste.textContent = en ? 'Serve' : '送上';
    note.className = '';
    note.textContent = en
      ? 'Pick one per row. First stamp per guest adds 4 max HP and heals 15 HP.'
      : '每排选一样。每位客人首次集章，生命上限 +4，恢复 15 点。';
  }
  taste.onclick = () => {
    const item = tickets[active];
    const wrong = item[3].filter((id, i) => mix[i] !== id);
    if (wrong.length) {
      note.className = 'hint';
      const fix = wrong.map(label).join(en ? ', ' : '、');
      note.textContent = en
        ? 'Try switching to ' + fix + '. Refills are free!'
        : '换成' + fix + '试试？续杯免费！';
      return;
    }
    const first = !served.includes(active);
    if (first) {
      served.push(active);
      book.save();
      actions.changeGear();
      actions.serve();
      stamp();
    }
    note.className = 'happy';
    note.textContent = item[6 + lang];
    if (first)
      add(note, 'small', en ? 'Stamped · +4 max HP · Heal 15 HP' : '已盖章 · 生命上限 +4 · 恢复 15 点');
    taste.textContent = en ? 'Refill' : '再来一杯';
  };
  stamp();
  select(chapter);
}
