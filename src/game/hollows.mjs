// All coordinates, including the two doors, are world-space foot positions.
// The last two shelves are the treasure spur and the high way out.
// Leave headroom over the high door for its interaction label on narrow screens.
const halls = [
  [
    994,
    916,
    [
      [195, 760, 164],
      [421, 659, 154],
      [661, 559, 142],
      [472, 444, 120],
      [260, 343, 143],
      [785, 394, 173],
      [43, 244, 152],
    ],
  ],
  [
    1184,
    1005,
    [
      [305, 842, 186],
      [529, 703, 130],
      [354, 571, 119],
      [590, 465, 130],
      [779, 349, 133],
      [189, 458, 93],
      [817, 610, 212],
      [29, 354, 126],
      [981, 226, 173],
    ],
  ],
  [
    1304,
    1012,
    [
      [423, 840, 129],
      [691, 828, 165],
      [563, 693, 160],
      [801, 584, 121],
      [988, 473, 125],
      [716, 367, 166],
      [484, 255, 123],
      [304, 290, 96],
      [352, 558, 102],
      [160, 463, 122],
      [1122, 337, 154],
      [35, 230, 179],
    ],
  ],
  [
    978,
    1230,
    [
      [265, 1076, 125],
      [463, 940, 132],
      [292, 799, 109],
      [473, 673, 107],
      [713, 588, 119],
      [525, 432, 125],
      [306, 297, 135],
      [132, 677, 102],
      [740, 862, 164],
      [37, 221, 160],
    ],
  ],
  [
    1256,
    1176,
    [
      [257, 1020, 135],
      [463, 910, 139],
      [698, 788, 142],
      [924, 648, 144],
      [782, 509, 126],
      [520, 402, 122],
      [728, 252, 137],
      [273, 751, 93],
      [402, 634, 128],
      [187, 519, 104],
      [36, 371, 144],
      [991, 230, 175],
    ],
  ],
  [
    1336,
    1234,
    [
      [443, 1076, 157],
      [676, 946, 95],
      [464, 796, 118],
      [247, 670, 128],
      [105, 547, 105],
      [329, 417, 114],
      [545, 294, 149],
      [833, 741, 144],
      [1071, 618, 138],
      [880, 486, 102],
      [655, 401, 102],
      [1098, 335, 163],
      [831, 236, 169],
    ],
  ],
];
const ore = [
  ['#06070b', '#2a1c18', '#755239', '#d39e58', '#ffb14b'],
  ['#040713', '#122629', '#295854', '#88ab67', '#75ffc4'],
  ['#070610', '#191632', '#443154', '#c08173', '#ff9667'],
  ['#040915', '#10223e', '#366687', '#96ecff', '#60bdff'],
  ['#0c040b', '#330e1a', '#79302b', '#ff9337', '#ff7338'],
  ['#030619', '#0f1636', '#223962', '#56c0b8', '#73eff8'],
];
const { round, min, max, sin, cos, floor } = Math;
function surface(w, h) {
  const tile = document.createElement('canvas');
  tile.width = w;
  tile.height = h;
  return tile.getContext('2d');
}
function light(c, x, y, r, color, power) {
  c.save();
  c.globalAlpha = power;
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.37, color + '5c');
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
// Expose the dark stone in the meadow plate, grading the mineral seams
// separately for each cave. Keep the light-catching edge of the turf.
function quarry(plate, tone) {
  const q = surface(1090, 115);
  q.drawImage(plate, 0, -415, 1090, 530);
  const m = surface(1, 256),
    g = m.createLinearGradient(0, 0, 0, 256);
  for (let i = 0; i < 4; i++) g.addColorStop(i / 3, tone[i]);
  m.fillStyle = g;
  m.fillRect(0, 0, 1, 256);
  const ramp = m.getImageData(0, 0, 1, 256).data;
  const img = q.getImageData(0, 0, 1090, 115),
    p = img.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = p[i] * 0.27 + p[i + 1] * 0.61 + p[i + 2] * 0.12;
    const k = min(255, round(v * (i < 1090 * 21 * 4 ? 2.2 : 4.6))) * 4;
    p[i] = ramp[k];
    p[i + 1] = ramp[k + 1];
    p[i + 2] = ramp[k + 2];
  }
  q.putImageData(img, 0, 0);
  return q.canvas;
}
function grotto(zone, art, plate, room) {
  const { width, height, ledges, ground, entry, exit } = room;
  const tone = ore[zone],
    stone = quarry(plate, tone);
  let state = 4391 + zone;
  const rand = (n) => floor(n * ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296));
  const c = surface(width, height),
    lights = [];
  c.imageSmoothingEnabled = false;
  const tile = (sx, sy, sw, sh, x, y, w, h) => c.drawImage(art.props, sx, sy, sw, sh, x, y, w, h);
  c.fillStyle = tone[0];
  c.fillRect(0, 0, width, height);
  // Break the rear wall into offset faults and slanted, overlapping shelves.
  c.save();
  for (let y = -120; y < height; y += 122) {
    let x = -120;
    while (x < width) {
      const w = 155 + rand(193),
        ox = rand(790),
        oy = rand(50);
      c.globalAlpha = 0.13 + rand(18) / 100;
      for (let j = 0; j < w; j += 4) {
        const dy = round(sin((x + j) / 47) * 24 + sin((y + j) / 19) * 7);
        c.drawImage(stone, ox + j * 0.7, 29, 3, 85, x + j, y + oy + dy, 4, 189);
      }
      x += w;
    }
  }
  // Landmarks stay anchored to the bed or ceiling. A distant collapsed
  // gallery should never be mistaken for a third door or a usable shelf.
  c.globalAlpha = 0.14;
  if (zone === 0 || zone === 1) {
    for (let x = -60; x < width; x += 114 + rand(250)) {
      const w = 96 + rand(221);
      c.save();
      c.translate(x, 0);
      c.rotate((rand(39) - 19) / 100);
      tile(4, 163, 87, 75, -w / 2, -55, w, 155 + rand(284));
      c.restore();
      const h = 110 + rand(288);
      if (zone === 1) c.drawImage(art.kinoko, x, ground() - h, round(0.61 * h), h);
    }
  } else if (zone === 2) {
    for (let x = -16; x < width; x += 202 + rand(132)) {
      const y = 128 + rand(552);
      tile(303, 6, 67, 60, x, y, 240, 190);
      for (let j = y + 169; j < height; j += 128) tile(303, 56, 39, 45, x, j, 140, 129);
      tile(217, 157, 66, 41, x + 72, y + 53, 88, 183);
    }
  } else if (zone === 3 || zone === 4) {
    for (let x = -30; x < width; x += 264 + rand(168)) {
      c.save();
      c.translate(x, ground());
      c.rotate((rand(19) - 9) / 100);
      const w = 112 + rand(128),
        h = ground() - rand(510);
      for (let y = -h; y < 0; y += 146) tile(103, 161, 80, 65, 0, y, w, 149);
      c.restore();
    }
    if (zone === 3) {
      for (let x = 16; x < width; x += 62 + rand(115)) {
        c.save();
        c.translate(x, -34);
        c.scale(1, -1);
        const h = 94 + rand(208);
        c.drawImage(art.gear, 160, 64, 32, 32, 0, -h, 107, h);
        c.restore();
      }
    }
  } else {
    c.globalAlpha = 0.27;
    c.drawImage(art.ship, 248, 104, 929, 915);
    c.globalAlpha = 0.17;
    for (const x of [126, 943]) {
      c.save();
      c.translate(x, ground() + 180);
      c.rotate(x < 400 ? 0.32 : -0.2);
      tile(192, 120, 96, 120, -238, -752, 475, 754);
      c.restore();
    }
  }
  c.restore();
  // Spires grow down from the vault or out of the two side walls.
  for (const edge of [0, width]) {
    for (let y = -85; y < height; y += 74) {
      const w = 40 + rand(84),
        s = rand(800);
      for (let i = 0; i < 121; i += 2) {
        const d = round(w * (0.3 + 0.7 * sin(i * 0.026)) + rand(5));
        c.drawImage(stone, edge ? s - d + 128 : s, 36 + i * 0.58, d, 2, edge ? width - d : 0, y + i, d, 2);
      }
    }
  }
  for (let x = 0; x < width; x += 3) {
    const d = round(22 + 16 * cos(x * 0.021) + 9 * sin(x * 0.051) + rand(12));
    c.drawImage(stone, x % 1024, 33, 3, 69, x, 0, 3, d);
  }
  // Keep the unlit shafts below the value of the walkable edges.
  c.fillStyle = '#01020760';
  c.fillRect(0, 0, width, height);
  function edgeStone(x, y, w, deep) {
    const s = rand(780);
    for (let i = 0; i < w; i += 2) {
      const drop = deep
        ? 70
        : round(
            (20 + 11 * cos(i * 0.085) + 14 * sin(i * 0.051) + rand(10)) * 0.51 + 44 * sin((Math.PI * i) / w)
          );
      const j = (s + i) % 1086;
      c.drawImage(stone, j, 21, 2, drop, x + i, y, 2, drop);
    }
  }
  function crystal(x, y, h) {
    c.drawImage(art.gear, 160, 64, 32, 32, x - h / 2, y - h + 3, h, h);
    light(c, x, y - h * 0.36, 2 * h, tone[4], 0.36);
  }
  function chain(x, y) {
    c.save();
    for (let i = 0; i < y; i += 80) {
      c.globalAlpha = 0.79 * Math.exp(-i / 118);
      tile(304, 122, 9, 81, x - 4, y - i - 80, 9, 81);
    }
    c.restore();
  }
  function floorPiece({ x, y, w }, i) {
    const shelf = i >= 0 && i < ledges.length - 2;
    const wood = shelf && (zone === 3 || zone === 4 || zone === 5) && i % 3 !== 1;
    if (wood) {
      if (zone === 3) {
        c.save();
        for (let j = y + 59; j < height; j += 65) {
          c.globalAlpha = 0.45 * Math.exp((y + 59 - j) / 65);
          tile(104, 161, 79, 64, x + round(w * 0.09), j, round(w * 0.82), 66);
        }
        c.restore();
        tile(96, 144, 96, 70, x, y - 5, w, 68);
      } else {
        if (zone === 4) {
          chain(x + 17, y);
          chain(x + w - 16, y);
        }
        tile(292, 206, 88, 31, x, y - 9, w, 30);
      }
    } else {
      edgeStone(x, y, w, i < 0);
      if (zone === 2) {
        for (let j = 0; j < w; j += 37) {
          const l = min(w - j, 37);
          tile(336, 7, 28, 20, x + j, y - 6, l + 1, 18);
        }
      } else if (zone === 3) {
        for (let j = 0; j < w; j += 81) {
          const l = min(w - j, 81);
          tile(103, 144, l, 15, x + j, y - 5, l, 16);
        }
      } else if (zone === 1 || zone === 0) {
        if (zone === 1 && shelf) {
          c.save();
          c.globalAlpha = 0.66;
          tile(4, 159, 89, 78, x + 11, y + 3, w - 24, 55 + rand(28));
          c.restore();
        }
        for (let j = 0; j < w; j += 103) {
          const l = min(w - j, 103);
          tile(5, 142, 87, 27, x + j, y - 8, l, 21);
        }
      }
    }
    if ((zone === 5 || zone === 4) && !wood) {
      for (let j = 0; j < w; j += 24) {
        const l = min(w - j, 24);
        c.drawImage(stone, rand(1052), 18, 24, 7, x + j, y - 1, l, 5);
      }
    }
    if (!shelf) return;
    const u = x + (i % 2 ? 20 : w - 20);
    if ((zone === 1 || zone === 0) && i % 2 === 0) {
      for (let j = 0; j < 3; j++) {
        const h = 12 + rand(20);
        c.drawImage(art.kinoko, u - 10 + rand(22), y - h, round(h * 0.6), h);
      }
    }
    if ((zone === 3 || zone === 5) && i % 2 === 0) crystal(u, y, 24);
    else if (i % 2 || zone === 4) lantern(wood ? x + round(w * 0.52) : u, y, 48 + rand(13));
    else light(c, u, y - 15, 85, tone[4], 0.21);
  }
  function lantern(x, y, h) {
    tile(128, 4, 32, 111, x - 8, y - h, 16, h);
    lights.push([x, round(y - h * 0.79)]);
  }
  floorPiece({ x: 0, y: ground(), w: width }, -1);
  for (let x = 314; x < width - 42; x += 244 + rand(160)) {
    if (zone === 3 || zone === 5) {
      crystal(x, ground(), 30);
      crystal(x + 14, ground(), 18);
    } else {
      if (zone === 1 || zone === 0) c.drawImage(art.kinoko, x - 35, ground() - 32, 19, 33);
      lantern(x, ground(), 54 + rand(17));
    }
  }
  ledges.forEach(floorPiece);
  for (const { x, y } of [entry, exit]) {
    const leaving = y === exit.y,
      color = leaving ? '#77f5ff' : '#ffb656';
    light(c, x, y - 48, 131, color, 0.21);
    light(c, x, y - 29, 47, color, 0.45);
    if (leaving) {
      for (let j = 0; j < 17; j++) {
        const h = 18 + rand(61);
        c.globalAlpha = 0.07 + rand(21) / 100;
        c.drawImage(art.gear, 160, 64, 32, 32, x - 24 + rand(39), y - h, 6 + rand(15), h);
      }
      c.globalAlpha = 1;
    }
    c.globalAlpha = leaving ? 0.94 : 0.71;
    tile(192, 0, 96, 120, x - 48, y - 116, 96, 120);
    c.globalAlpha = 1;
    lantern(x + (leaving ? -51 : 51), y, 81);
    if (leaving) crystal(x + 43, y, 26);
  }

  return { wall: c.canvas, lights };
}
// The lift's iron straps and timber also clad the strongbox. Recessing
// the lid exposes its dark lining; the gold escutcheon goes with the key.
function strongbox(art, opened) {
  const c = surface(48, 39);
  c.imageSmoothingEnabled = false;
  c.drawImage(art.props, 294, 218, 84, 17, 0, 21, 48, 18);
  if (opened) {
    c.drawImage(art.props, 294, 218, 84, 17, 1, 0, 46, 17);
    c.drawImage(art.props, 295, 219, 82, 16, 1, 9, 46, 17);
    c.fillStyle = '#230e18dc';
    c.fillRect(6, 3, 36, 11);
    c.fillStyle = '#100913';
    c.fillRect(4, 14, 40, 6);
  } else {
    for (let i = 0; i < 12; i++) {
      const inset = max(0, round(5 - i * 1.25));
      c.drawImage(art.props, 294, 218 + i, 84, 1, inset, 9 + i, 48 - 2 * inset, 1);
    }
  }
  const trim = ['#2f1918', '#996034', '#e6a642', '#fff3a3'];
  for (const x of [5, 39]) {
    for (let y = opened ? 22 : 10; y < 36; y++) {
      const v = y % 6;
      for (let i = 0; i < 4; i++) {
        c.fillStyle = trim[i === 3 ? 0 : i === 1 && v === 0 ? 3 : i === 0 ? 1 : 2];
        c.fillRect(x + i, y, 1, 1);
      }
    }
  }
  if (!opened) {
    const lock = [
      '..111111..',
      '1133333321',
      '1322222121',
      '1321001221',
      '1221001221',
      '1222002221',
      '.12100121.',
      '.11222211.',
      '..011110..',
    ];
    for (const [j, row] of lock.entries())
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue;
        c.fillStyle = trim[row[i]];
        c.fillRect(19 + i, 18 + j, 1, 1);
      }
  }
  return c.canvas;
}
let boxes;
export function coffer(c, art, x, y, opened, t) {
  boxes ??= [strongbox(art, false), strongbox(art, true)];
  c.drawImage(boxes[+opened], x - 24, y - 39);
  if (opened) return;
  c.save();
  light(c, x, y - 18, 69, '#ffab32', 0.24 + 0.09 * sin(t * 4));
  for (let i = 0; i < 4; i++) {
    const q = (t * 0.68 + i * 0.279) % 1;
    c.globalAlpha = sin(q * Math.PI);
    c.drawImage(art.gear, 160, 96, 32, 32, round(x + sin(i * 4) * 18) - 5, round(y - 24 - q * 31), 10, 10);
  }
  c.restore();
}
export function hollow(zone, art, planes) {
  const [width, height, raw] = halls[zone];
  const ground = () => height - 56;
  const ledges = raw.map(([x, y, w]) => ({ x, y, w }));
  const middle = ({ x, y, w }) => ({ x: x + round(w / 2), y });
  const entry = { x: 112, y: ground() },
    exit = middle(ledges.at(-1)),
    treasure = middle(ledges.at(-2));
  const room = { width, height, ground, ledges, entry, exit, treasure };
  const { wall, lights } = grotto(zone, art, planes[0][0], room);
  const particles = ore[zone][4];
  let hero = entry,
    top = height - 404,
    last,
    opened = false;
  return {
    ...room,
    collect() {
      opened = true;
    },
    get opened() {
      return opened;
    },
    get offsetY() {
      return round(top);
    },
    follow(p) {
      hero = p;
    },
    paint(c, left, clock, actors) {
      const dt = last === undefined ? 1 : clock - last;
      last = clock;
      const target = max(0, min(height - c.canvas.height, hero.y - 267));
      // A dive can skip several shelves. Leave at least one landing strip in
      // view even while the camera is catching up to the fall.
      top = max(hero.y - c.canvas.height + 56, top + (target - top) * (1 - Math.exp(-dt * 9)));
      const y = round(top);
      c.save();
      c.translate(0, -y);
      c.save();
      c.translate(-left, 0);
      c.imageSmoothingEnabled = false;
      c.drawImage(wall, 0, 0);
      for (const [u, v] of lights) {
        if (v < y - 118 || v > y + c.canvas.height + 118 || u < left - 118 || u > left + c.canvas.width + 118)
          continue;
        const flicker = sin(clock * 7 + u) * 0.035 + sin(clock * 15 + v) * 0.025;
        light(c, u, v, 115, '#ff802e', 0.36 + flicker);
        light(c, u, v, 28, '#ffd273', 0.53 + flicker);
      }
      light(c, hero.x, hero.y - 33, 126, particles, 0.14);
      light(c, exit.x, exit.y - 39, 62, '#6ad8ff', 0.31 + 0.08 * sin(clock * 2));
      for (let i = 0; i < 9; i++) {
        const phase = (clock * 0.24 + i * 0.317) % 1;
        c.globalAlpha = 0.73 * sin(phase * Math.PI);
        c.drawImage(
          art.gear,
          160,
          96,
          32,
          32,
          exit.x - 6 + round(sin(i * 18 + phase) * 20),
          exit.y - round(phase * 87),
          8,
          8
        );
      }
      c.globalAlpha = 1;
      coffer(c, art, treasure.x, treasure.y, opened, clock);
      c.fillStyle = particles;
      for (let j = 0; j < 80; j++) {
        const x = round(((j * 511 + 31) % width) + sin(clock + j) * 15);
        const v = round(((j * 791) % height) + cos(clock * 0.6 + j) * 18);
        c.globalAlpha = 0.36 + 0.33 * sin(clock * 2 + j * 27);
        c.fillRect(x, v, j % 3 === 0 ? 2 : 1, 1);
      }
      c.restore();
      actors(left);
      c.restore();
    },
  };
}
