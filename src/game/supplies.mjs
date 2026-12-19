// Field items last one crossing. A short detour before a boss gives a
// different advantage from slipping over a column of fire in a chase.
const labels = [
  ['梅子饭团 · 回复 30%', 'Rice ball · Heal 30%'],
  ['蓝瓶 · SP +50', 'Blue flask · +50 SP'],
  ['火羽 · 剑伤提高 40%　12 秒', 'Fire feather · Sword +40% for 12s'],
  ['翡翠盾 · 抵挡一次攻击', 'Jade shield · Block one hit'],
  ['风翼 · 连续闪避　8 秒', 'Wing · Fast dashes for 8s'],
  ['猫铃 · 抵挡一次致命伤', 'Cat bell · Survive one fatal hit'],
];
const routes = { clear: [1, 2, 0], hunt: [4, 2, 3], fire: [3, 0, 1], escort: [1, 3, 0], escape: [4, 3, 4] };
function icon(c, sheet, id, x, y, size) {
  c.drawImage(
    sheet,
    (id % 3) * 24,
    Math.floor(id / 3) * 24,
    24,
    24,
    Math.round(x - size / 2),
    Math.round(y - size / 2),
    size,
    size
  );
}
export function supplies(room, ledges, quest, art, en) {
  const types = room.boss ? [2, 5] : routes[room.goal];
  const locations = ledges.filter((l) => Math.abs(l.x + l.w / 2 - quest.shard) > 50);
  const drops = types.map((id, i) => {
    const at = locations[Math.round((i * (locations.length - 1)) / (types.length - 1))];
    return { id, x: Math.round(at.x + at.w / 2), y: at.y - 18, taken: false };
  });
  function collect(p, notify) {
    for (const d of drops) {
      if (d.taken || Math.abs(p.x - d.x) > 23 || d.y > p.y + 4 || d.y < p.y - p.h) continue;
      d.taken = true;
      if (d.id === 0) p.hp = Math.min(p.maxHp, p.hp + Math.ceil(p.maxHp * 0.3));
      if (d.id === 1) p.sp = Math.min(100, p.sp + 50);
      if (d.id === 2) p.fireFeather = 12;
      if (d.id === 3) p.ward = true;
      if (d.id === 4) {
        p.wind = 8;
        p.dodge = 0;
      }
      if (d.id === 5) p.bell = true;
      notify(labels[d.id][+en]);
    }
  }
  function paint(c, t, p, left, right) {
    for (const d of drops) {
      if (d.taken || d.x < left - 16 || d.x > right + 16) continue;
      const y = d.y + Math.sin(t * 3 + d.id) * 2;
      icon(c, art.supplies, d.id, d.x, y, 24);
      c.fillStyle = '#ffeda1';
      c.fillRect(d.x - 10, Math.round(y - 8 - 4 * Math.sin(t * 5)), 2, 2);
    }
    let x = p.x;
    for (const id of [2, 3, 4, 5]) {
      const value = id === 2 ? p.fireFeather : id === 3 ? p.ward : id === 4 ? p.wind : p.bell;
      if (!value) continue;
      const y = Math.max(p.y - 81, 16);
      icon(c, art.supplies, id, x, y, 15);
      if (id === 2 || id === 4) {
        c.fillStyle = '#182431';
        c.fillRect(Math.round(x) - 7, Math.round(y) + 8, 14, 2);
        c.fillStyle = id === 2 ? '#ffad65' : '#7ddfff';
        c.fillRect(Math.round(x) - 7, Math.round(y) + 8, Math.ceil((14 * value) / (id === 2 ? 12 : 8)), 2);
      }
      x += 17;
    }
  }
  return { collect, paint, drops };
}
