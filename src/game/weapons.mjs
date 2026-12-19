// Relic IDs match the weapon row in gear.webp. The grip is (0, 0) and the
// cutting tip is (reach, 0), in playfield pixels, before the wrist turns.
const weapons = {};
function weapon(id, style, reach, radius, speed, power, color, zh, en) {
  weapons[id] = [zh, en].map((desc) => ({ style, reach, radius, speed, power, color, desc }));
}
weapon(null, 'sword', 58, 7, 1, 1, '#91d5ff', '横斩、上挑、突刺', 'Slash, lift, thrust');
weapon(0, 'leaf', 55, 8, 1.11, 0.98, '#aaff70', '快斩带出叶刃', 'Quick leaf arcs');
weapon(3, 'silk', 37, 7, 1.28, 0.92, '#ec98ff', '近身高速交叉斩', 'Rapid crosscuts');
weapon(6, 'needle', 86, 5, 1.06, 0.98, '#49ffc9', '长距离连刺', 'Long-range jabs');
weapon(9, 'echo', 60, 9, 1, 0.99, '#80acff', '背后同步出剑', 'Rear mirror strike');
weapon(12, 'great', 75, 12, 0.8, 1.3, '#ffb15b', '大幅度重劈', 'Heavy overhead arc');
weapon(15, 'snow', 60, 8, 1, 1, '#8ff8ff', '扇射冰晶', 'Fan of ice shards');
weapon(18, 'axe', 63, 13, 0.76, 1.32, '#5bd2ff', '下劈震地', 'Ground shockwave');
weapon(21, 'ember', 69, 8, 0.94, 1.14, '#ff8050', '挥出烈焰剑气', 'Flame wave');
weapon(24, 'gale', 54, 9, 1.15, 0.94, '#ffe7ae', '环身回旋斩', 'Spinning cleave');
weapon(27, 'star', 64, 8, 1.04, 1.08, '#ffdb65', '三道星光贯穿', 'Three starlances');

export const weaponInfo = (id = null, en = false) => weapons[id][+en];

const sprites = new Map();
function forge({ style, color }) {
  const tile = document.createElement('canvas');
  tile.width = 108;
  tile.height = 48;
  const c = tile.getContext('2d');
  c.translate(16, 24);
  c.lineJoin = 'round';
  c.lineWidth = 2.5;
  c.strokeStyle = '#121429';
  function face(fill, path, rim = false) {
    const shape = new Path2D(path);
    if (rim) c.stroke(shape);
    c.fillStyle = fill;
    c.fill(shape);
  }
  function pair(fn) {
    c.save();
    fn();
    c.scale(1, -1);
    fn();
    c.restore();
  }
  const gold = '#ffde82',
    bronze = '#ae5d32',
    pale = '#fffaf0',
    steel = '#506098';
  face('#2c2844', 'M-11 -2H9V2H-11Z', true);
  for (let x = -7; x < 4; x += 3) face(gold, 'M' + x + ' -2l2 4h-1l-2 -4Z');
  face(bronze, 'M-13 0L-10 -3L-7 -2V2L-10 3Z', true);
  face(color, 'M-12 0L-10 -2L-8 0L-10 1Z');

  switch (style) {
    case 'leaf':
      face('#16894a', 'M5 -2Q21 -14 55 0Q30 13 7 4Z', true);
      face(color, 'M8 -2Q25 -12 55 0L28 -3L21 -1L24 -5Z');
      face('#e7ffd1', 'M9 4L30 4L55 0Q27 12 9 4Z');
      face('#45df64', 'M12 0L38 -1L50 0L29 1L24 4L26 1Z');
      pair(() => {
        face(bronze, 'M3 0L8 -6L4 -11L14 -7L22 -9L17 -4L12 -5L9 0Z', true);
        face(gold, 'M5 -10L14 -6L20 -8L16 -5L12 -5L8 -2L10 -5Z');
      });
      break;
    case 'silk':
      face('#7432a1', 'M4 -4L15 -8L13 -5L37 0L15 6L17 8L6 6Z', true);
      face('#bc64ed', 'M6 -3L14 -4L36 0L19 0L13 -2Z');
      face('#ffe5ff', 'M7 4L19 1L37 0L15 5L12 3Z');
      face('#3b2469', 'M5 0L14 -3L30 0L15 2Z');
      face(color, 'M11 0L16 -1L26 0L16 1Z');
      pair(() => {
        face('#942b9b', 'M3 0L7 -6Q5 -12 -4 -10Q9 -17 12 -6L16 -8L8 0Z', true);
        face('#ffb5de', 'M-4 -10Q7 -15 10 -5Q6 -12 -4 -10Z');
        face(gold, 'M4 -2L8 -7L10 -5L14 -6L8 -1Z');
      });
      break;
    case 'needle':
      face('#167773', 'M7 -3L86 0L7 3Z', true);
      face(color, 'M9 -2L85 0L9 0Z');
      face(pale, 'M11 2L86 0L12 3Z');
      pair(() => {
        face(bronze, 'M9 0Q-7 -22 -10 -8Q-10 -3 -6 -3Q-8 -11 -3 -9L7 -3L14 -7L12 0Z', true);
        face(gold, 'M7 -4Q-7 -16 -10 -7Q-8 -17 7 -6L15 -8L11 -4Z');
      });
      face(gold, 'M12 -4L25 0L12 4Z');
      break;
    case 'echo':
      pair(() => {
        face('#34448a', 'M5 0L13 -9H57L60 -5L57 -3H20L17 0Z', true);
        face('#94eaff', 'M10 -4L14 -9H57L60 -5L55 -7H15Z');
        face(color, 'M15 -4L19 -6L58 -5L57 -3H19Z');
        face('#dbffff', 'M8 0L16 -5L14 -2L18 0Z');
        face(steel, 'M2 0L6 -10L4 -14L10 -10L12 -4L8 0Z', true);
        face('#d5f4ff', 'M5 -13L10 -9L11 -4L9 -7Z');
      });
      break;
    case 'great':
      face('#97472c', 'M5 -7L15 -10L66 -10L75 0L65 10H16L5 6Z', true);
      face('#e48742', 'M10 -6L16 -8H63L68 -4L17 -4Z');
      face('#6a2d32', 'M13 0L21 -4H64L71 0L60 4H21Z');
      face('#ffe9ac', 'M8 5L62 5L75 0L65 10H16Z');
      face('#ffbd5f', 'M10 6L62 5L70 3L64 7H15ZM61 -10L66 -10L75 0L68 -4Z');
      face(gold, 'M11 0L24 -3L21 0L29 1L22 2ZM48 0L54 -2L61 0L54 2Z');
      face('#493349', 'M3 -14H10L15 -8V8L10 14H3L6 6V-6Z', true);
      face(color, 'M4 -13H9L14 -8V-5L8 -10L7 -2ZM5 13H10L14 8V6L9 10L7 5Z');
      break;
    case 'snow':
      pair(() => {
        face('#4d84d5', 'M5 0L14 -8L28 -13L24 -8L42 -11L35 -5L50 -6L60 0Z', true);
        face('#a0e3ff', 'M9 0L26 -12L21 -6L41 -10L26 -2L50 -5L60 0Z');
        face('#efffff', 'M13 -4L27 -12L17 -4L41 -10L23 -3L49 -5L60 0L40 -3L15 0Z');
        face('#8968ed', 'M4 0L3 -11L9 -8L16 -16L14 -6L21 -8L13 0Z', true);
        face(color, 'M5 -9L10 -5L16 -15L13 -4L19 -6L11 0Z');
      });
      face('#3876b9', 'M10 0L25 -3L57 0L25 3Z');
      face(pale, 'M12 0L33 -1L54 0L26 1Z');
      break;
    case 'axe':
      face(steel, 'M2 -3H56L63 0L56 3H2Z', true);
      face('#c9ebff', 'M3 -2H56L63 0L55 -1H3Z');
      for (let x = 14; x < 34; x += 6) face(color, 'M' + x + ' -2l4 4h-2l-4 -4Z');
      pair(() => {
        face('#264a89', 'M38 0L42 -7L33 -8L27 -18Q51 -28 62 -5L51 -8L53 0Z', true);
        face('#56b4f3', 'M30 -17Q50 -24 61 -6L50 -12L46 -5L44 -11L34 -11Z');
        face('#efffff', 'M27 -18Q51 -28 62 -5Q48 -19 32 -13Z');
        face('#8beeff', 'M32 -13Q44 -19 55 -11Q43 -14 36 -11Z');
        face(steel, 'M35 0L45 -9L56 0Z', true);
      });
      face('#c9ecff', 'M36 0L45 -8L54 0L45 8Z');
      face('#1d4da2', 'M39 0L45 -6L51 0L45 6Z');
      face(color, 'M41 0L45 -4L49 0L45 3Z');
      break;
    case 'ember':
      face('#9d193b', 'M6 -6L21 -6L23 -4L57 -5L69 0L57 6H19L6 8Z', true);
      face('#ff5838', 'M10 -5L59 -4L69 0L46 -1L31 2L22 0Z');
      face('#ffdb82', 'M9 6L38 3L31 2L56 3L69 0L57 6H19Z');
      face('#ffb342', 'M8 0L34 -3L31 0L49 -2L38 0L39 1L23 1Z');
      pair(() => {
        face('#5a2a45', 'M4 0L2 -14L7 -10L10 -13L11 -8L19 -6L13 0Z', true);
        face(gold, 'M3 -12L8 -7L10 -11L10 -6L18 -6L8 -3Z');
      });
      break;
    case 'gale':
      face('#8a7886', 'M6 2Q40 10 54 0Q37 24 6 8Z', true);
      face('#fff6d6', 'M9 5Q38 13 54 0Q39 23 8 8Z');
      face('#e1b27f', 'M9 6L20 9L28 9L24 11Z');
      face('#fbe6b2', 'M11 3L28 5L18 6Z');
      face(bronze, 'M4 -2L6 -11L12 -5L10 1L23 5L17 8L6 6L1 13L-1 6Z', true);
      face(gold, 'M6 -10L11 -5L8 -5L7 1L21 5L13 5L5 2L1 11L1 6Z');
      break;
    case 'star':
      face('#df8031', 'M8 0L22 -8L51 -4L64 0L51 4L22 8Z', true);
      face('#fff6bf', 'M11 0L26 -6L59 0L26 6Z');
      face('#ffb42c', 'M12 0L31 -4L59 0L31 4Z');
      face(pale, 'M16 0L29 -1L64 0L29 1Z');
      pair(() => {
        face(bronze, 'M4 0L7 -11L13 -9L24 -14L28 -6L25 0Z', true);
        face(gold, 'M5 -1L7 -10L12 -8L23 -13L25 -9L18 -7L23 -5L23 0Z');
        face('#9c4d40', 'M10 0L11 -6L18 -6L21 0Z');
        face(color, 'M11 0L13 -5H17L20 0Z');
        face(pale, 'M12 0L15 -6L17 0Z');
      });
      break;
    default:
      face('#f4faff', 'M5 -3L12 -5L17 -3L45 -3L58 0L45 3L17 4L12 5L5 3Z', true);
      face('#759ece', 'M6 0L12 -4L17 -2L45 -2L56 0L18 1Z');
      face('#393e68', 'M7 0L15 -2L47 0L15 2Z');
      face('#84e9ff', 'M8 0L18 -1L41 0L18 1Z');
      pair(() => {
        face(bronze, 'M2 0L4 -4L3 -7L0 -10L6 -9L11 -5L15 -6L12 -2L8 0Z', true);
        face(gold, 'M1 -10L6 -8L10 -4L15 -6L11 -2L6 -6Z');
      });
  }
  face(gold, 'M1 0L6 -4L13 0L6 4Z', true);
  face('#233260', 'M3 0L6 -3L10 0L6 3Z');
  face(color, 'M3 0L6 -2L9 0L6 1Z');
  return tile;
}

export function drawWeapon(c, id, x, y, angle, scale = 1) {
  if (!sprites.has(id)) sprites.set(id, forge(weaponInfo(id)));
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.imageSmoothingEnabled = scale < 1;
  c.drawImage(sprites.get(id), -16, -24);
  c.restore();
}
