import { friend } from './companions.mjs';
import { coffer } from './hollows.mjs';
const settlements = [
  ['风铃草站', 'Bellflower', 1],
  ['栖鸦集', 'Rook Market', 0],
  ['白堤', 'White Levee', 2],
  ['四月雪', 'April Snow', 1],
  ['倒钟街', 'Inverted Bell', 0],
  ['旧地球', 'Old Earth', 2],
];
const locals = [
  ['修表匠', 'Watchmaker'],
  ['米拉', 'Mira'],
  ['司闸官', 'Sluice Keeper'],
];
export function townInfo(zone, en) {
  const place = settlements[zone],
    face = place[2];
  return { name: place[+en], face, host: locals[face][+en] };
}
export function waypost(c, art, x, y, dir) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(art.props, 127, 6, 36, 110, -18, -115, 36, 115);
  c.fillStyle = '#261629';
  c.fillRect(-22, -86, 45, 17);
  c.fillStyle = '#ae7740';
  c.fillRect(-21, -85, 43, 14);
  c.fillStyle = '#523124';
  c.fillRect(-20, -84, 41, 12);
  c.fillStyle = '#ffe289';
  c.fillRect(-13, -79, 26, 3);
  for (let i = 0; i < 5; i++) {
    c.fillRect(8 + i, -83 + i, 4, 2);
    c.fillRect(8 + i, -74 - i, 4, 2);
  }
  c.restore();
}
export function resident(c, art, face, t, x, y, dir) {
  const breath = Math.sin(2.7 * t + face);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(face === 5 || face === 6 ? dir : -dir, 1);
  c.fillStyle = '#090f1b88';
  c.beginPath();
  c.ellipse(0, 0, 16, 3, 0, 0, Math.PI * 2);
  c.fill();
  if (face === 5 || face === 6) {
    c.scale(1, 1 + breath * 0.022);
    friend(c, art.friends, face === 5 ? 'Ice' : 'Diana', (t + face * 2) % 6 < 0.95 ? 2 : 0, 0, 0);
  } else {
    // Keep the boots planted as the shoulders rise and the coat settles.
    const sx = (face % 3) * 48,
      sy = Math.floor(face / 3) * 76;
    const lift = Math.round(1.6 * breath);
    c.drawImage(art.villagers, sx, sy + 53, 48, 23, -24, -20, 48, 23);
    c.drawImage(art.villagers, sx, sy, 48, 53, -24, -73 - lift, 48, 53 + lift);
  }
  c.restore();
}
const door = 303;
const entrances = [
  ['地窖', 'Cellar'],
  ['树下暗室', 'Root cellar'],
  ['暗渠', 'Old drain'],
  ['冰井', 'Ice well'],
  ['升降井', 'Lift shaft'],
  ['维修舱', 'Service bay'],
];
const near = (p, at) => Math.abs(p.x - at.x) <= 55 && Math.abs(p.y - at.y) < 42;
export function wayside(room, ground, art, ledges, quest, drops, en) {
  const town = { kind: 'town', x: 98, y: ground(98), label: '← ' + townInfo(room.zone, en).name, h: 119 };
  const speaker = { x: room.stage === 0 ? 194 : 225, label: room.side?.speaker };
  speaker.y = ground(speaker.x);
  const inside = { x: door, y: ground(door), label: entrances[room.zone][+en] };
  const beam = ledges.findLast(
    (l) =>
      Math.abs(l.x + l.w / 2 - quest.shard) > 70 && drops.every((d) => Math.abs(d.x - l.x - l.w / 2) > 55)
  );
  const cache = beam && !room.boss ? { x: Math.round(beam.x + beam.w / 2), y: beam.y } : null;
  function target(p, cave, opened) {
    const chest = cave?.treasure ?? cache;
    if (chest && !opened && near(p, chest))
      return { ...chest, kind: 'treasure', label: en ? 'Open' : '开宝箱', h: 48 };
    if (cave) {
      if (near(p, cave.exit))
        return { ...cave.exit, kind: 'high', label: en ? 'Upper path' : '上层出口', h: 92 };
      if (near(p, cave.entry))
        return { ...cave.entry, kind: 'return', label: en ? 'Go back' : '原路返回', h: 92 };
      return;
    }
    if (!room.stage && p.x < 167 && Math.abs(p.y - town.y) < 50) return town;
    if (!room.stage && near(p, inside)) return { ...inside, kind: 'enter', h: 92 };
    if (room.side && Math.abs(p.x - speaker.x) < 106 && Math.abs(p.y - speaker.y) < 58)
      return { ...speaker, kind: 'talk', h: 76 };
  }
  // The first meadow bakes its hedge and grass together. Trace the verge once
  // so the house stands in front of the hedge and behind the grass.
  const base = Math.max(...Array.from({ length: 220 }, (_, i) => ground(door - 110 + i)));
  let verge;
  if (room.id === 0) {
    verge = new Path2D();
    verge.moveTo(170, 0);
    for (let x = 170; x <= 432; x++) verge.lineTo(x, ground(x) - 4);
    verge.lineTo(432, 0);
    verge.closePath();
  }
  function backdrop(c, left) {
    if (room.stage || left > door + 130) return;
    c.save();
    c.translate(-left, 0);
    if (verge) c.clip(verge);
    c.imageSmoothingEnabled = false;
    c.drawImage(
      art.stations,
      (room.zone % 2) * 256,
      Math.floor(room.zone / 2) * 172,
      256,
      172,
      door - 116 - (room.zone === 0 ? 11 : 0),
      base - 148,
      228,
      154
    );
    c.restore();
  }
  let actor;
  function stage(line) {
    // Control and Sui are on the phone. The watchmaker also calls in map 20.
    if (line.who === 'N' || line.who === 'B' || (line.who === 'R' && room.id !== 19)) actor = line.face;
  }
  function paint(c, t, p, left, right, opened, reading) {
    const { x, y } = speaker;
    if (!room.stage && left < town.x + 24) waypost(c, art, town.x, town.y, -1);
    const i = room.side?.face ?? (reading ? actor : undefined);
    if (cache && cache.x + 32 > left && cache.x - 32 < right) coffer(c, art, cache.x, cache.y, opened, t);
    if (x < left - 26 || i === undefined) return;
    resident(c, art, i, t, x, y, p.x > x ? 1 : -1);
  }
  return { target, backdrop, paint, cache, stage };
}
