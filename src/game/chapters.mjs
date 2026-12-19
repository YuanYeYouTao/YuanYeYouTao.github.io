import recalls from './star-sea/recall.txt?raw';
import original from './star-sea/zh.txt?raw';
import translation from './star-sea/en.txt?raw';

const paths = [
  ['clear', 'fire', 'hunt', 'escort', 'clear'],
  ['hunt', 'escape', 'escort', 'fire', 'clear'],
  ['fire', 'escort', 'hunt', 'escape', 'clear'],
  ['escape', 'fire', 'hunt', 'escort', 'clear'],
  ['escort', 'hunt', 'fire', 'escape', 'clear'],
  ['hunt', 'escape', 'escort', 'fire', 'clear'],
];
const widths = [
  [2300, 2460, 2500, 2680, 2300],
  [2560, 2900, 2740, 2880, 2340],
  [2860, 3020, 3000, 3160, 2450],
  [2910, 2970, 3180, 3250, 2460],
  [3200, 3280, 3460, 3400, 2540],
  [3300, 3440, 3500, 3600, 2600],
];
const face = 'RNBCAIDY';

// A checkpoint points into a scene, independently of language or screen size.
// A choice belongs to the spoken line above it, so it shares the line's checkpoint.
export function campaign(en) {
  const cast = { Y: 'Yuki', I: 'Ice', D: 'Diana' };
  const rooms = [];
  const recap = recalls
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split('|')[en ? 2 : 1]);
  let title, hook, zone, area, bossName, room, scene, finale;
  for (const row of (en ? translation : original).trim().split(/\r?\n/)) {
    const [kind, a, b, c, d] = row.split('|');
    switch (kind) {
      case 'TITLE':
        title = en ? b : a;
        break;
      case 'HOOK':
        hook = a;
        break;
      case 'CAST':
        cast[a] = b;
        break;
      case 'CH':
        zone = Number(a) - 1;
        area = b;
        bossName = c;
        break;
      case 'MAP': {
        const id = Number(a) - 1,
          stage = id % 5;
        room = {
          id,
          level: id + 1,
          zone,
          area,
          stage,
          bossName,
          boss: stage === 4,
          width: widths[zone][stage],
          goal: paths[zone][stage],
          title: b,
          intro: c,
          note: d,
        };
        rooms.push(room);
        break;
      }
      case 'LOCAL':
        scene = room.local = { title: en ? 'In town' : '镇上', lines: [] };
        break;
      case 'RECAP':
        scene.recap = a;
        break;
      case 'CUE':
        scene.lines.at(-1).cue = a;
        break;
      case 'SCENE':
        scene = room.main = { title: a, lines: [] };
        break;
      case 'SIDE':
        scene = room.side = { title: room.title, speaker: cast[a], who: a, face: face.indexOf(a), lines: [] };
        break;
      case 'END':
        scene = finale = { title: a, lines: [] };
        break;
      case 'FIN':
        break;
      default:
        scene.lines.push({ who: kind, speaker: cast[kind], face: face.indexOf(kind), text: a });
    }
  }
  return { title, hook, rooms, finale, recap };
}
