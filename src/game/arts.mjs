import { colors } from './runes.mjs';
export { paintArts } from './runes.mjs';

// IDs are also columns in the fourth row of the inventory atlas.
const arts = [
  [
    '冰枪',
    'Ice Lance',
    2,
    '贯穿并冻结前方敌人，打断重击。跳起施放可向下瞄准。',
    'Pierce and freeze a line of foes. Cast in the air to aim down.',
  ],
  [
    '灯花',
    'Ember Fan',
    2.3,
    '朝前方最近的敌人射出三团火。贴身施放可让三团火全中。',
    'Fan three flames at the nearest foe ahead. Get close to land all three.',
  ],
  [
    '惊雷',
    'Skybolt',
    2.7,
    '落雷击中最近的敌人，再传向附近两个目标，无视高低差。',
    'Call lightning on the nearest foe. It arcs to two more, even on other ledges.',
  ],
  [
    '回风',
    'Gale Ring',
    1.8,
    '风刃折返时再斩一次。移动可改变回程路线，两击之间可接其他魔法。',
    'Move to steer the returning blade. Cast another spell between the two hits.',
  ],
  [
    '雪华',
    'Snowfall',
    0,
    '四波冰雪冻结周围的敌人，首次命中引爆印记。',
    'Freeze foes on both sides in four waves. The first hit detonates marks.',
  ],
  [
    '坠日',
    'Sunfall',
    0,
    '烈日坠向前方，重创范围内的所有敌人并引爆印记。',
    'Drop the sun ahead to deal heavy damage and detonate marks.',
  ],
];
export function artInfo(id, en) {
  const [zh, name, delay, text, desc] = arts[id];
  return { id, name: en ? name : zh, delay, desc: en ? desc : text, unlock: 0 };
}
export function artDelay(id, stats) {
  return arts[id][2] * (1 - stats.haste / 100);
}
const spellPower = (stats) => (stats.power + 18) * (1 + stats.ice / 100);
export function artPower(id, stats) {
  const base = id < 4 ? spellPower(stats) : (stats.power + 3) * (1 + stats.storm / 100);
  return Math.round(base * [1, 0.62, 1.25, 0.59, 1, 5.3][id]);
}

// Every hit goes through the enemy's normal hit response once, including the
// bonus. The spell that *lands* determines the reaction, even after a swap.
export function strikeMark(m, p, bolts, spark) {
  if (!m.mark) return 0;
  const { id } = m.mark;
  m.mark = null;
  const x = m.x,
    y = m.y - m.h * 0.55;
  const gain = p.action === 'storm' ? 0 : Math.min(8, 100 - p.sp);
  p.sp += gain;
  bolts.push({ id, x, y, gain, top: m.y - m.h - y, burst: true, ttl: 0.42 });
  spark(x, y, colors[id], 12, 175);
  return Math.round(spellPower(p) * 0.5);
}
function impact(m, b, p, bolts, pack, spark) {
  const id = b.id;
  const bonus = id === m.mark?.id ? 0 : strikeMark(m, p, bolts, spark);
  pack.hurt(m, b.damage + bonus, b.dir, id === 0 || id === 4, b);
  if (id < 4 && m.hp) m.mark = { id, ttl: 2.4 };
}

const heart = (m) => m.y - m.h * 0.48;
function nearest(list, x, range, dir, hit) {
  let found;
  for (const m of list) {
    const d = dir ? (m.x - x) * dir : Math.abs(m.x - x);
    if (!m.hp || d < 0 || d > range || hit.has(m)) continue;
    range = d;
    found = m;
  }
  return found;
}
function launch(p, bolts, pack, spark) {
  p.fired = true;
  const id = p.casting,
    dir = p.dir;
  p.cooldowns[id] = artDelay(id, p);
  const x = p.x + 18 * dir,
    y = p.y - 34;
  const damage = artPower(id, p);
  spark(x, y, colors[id], 9, 78);
  const hit = new Set();
  if (id === 2) {
    let from = { x: p.x, y };
    for (let i = 0; i < 3; i++) {
      const m = nearest(pack.list, from.x, i ? 225 : 300, 0, hit);
      if (!m && i) break;
      const bolt = {
        id,
        damage,
        dir,
        ttl: 0.32,
        x: m ? m.x : x + 96 * dir,
        y: m ? heart(m) : y,
        from: i ? from : null,
      };
      bolts.push(bolt);
      if (!m) break;
      hit.add(m);
      bolt.dir = Math.sign(m.x - from.x) || dir;
      impact(m, bolt, p, bolts, pack, spark);
      from = bolt;
    }
    return;
  }
  if (id === 1) {
    const m = nearest(pack.list, p.x, 365, dir, hit);
    const aim = m ? Math.atan2(heart(m) - y, Math.max(52, Math.abs(x - m.x))) : 0;
    for (const angle of [aim - 0.34, aim, aim + 0.34]) {
      const vx = Math.cos(angle) * 700,
        vy = Math.sin(angle) * 700;
      bolts.push({ id, x, y, vx, vy, dir, damage, ttl: 0.52 });
    }
    return;
  }
  bolts.push({ id, x, y, dir, hit, damage, ttl: id === 3 ? 1 : 0.66 });
}
function fly(b, p, dt, pack, ground, width) {
  if (b.id === 1) {
    b.x += dt * b.vx * b.dir;
    b.y += dt * b.vy;
  } else if (b.returning) {
    const dx = p.x - b.x,
      dy = p.y - 34 - b.y,
      dist = Math.hypot(dx, dy);
    if (dist < 10) {
      b.ttl = 0;
      return;
    }
    b.dir = Math.sign(dx) || b.dir;
    b.x += (dx / dist) * dt * 970;
    b.y += (dy / dist) * dt * 970;
  } else {
    // Aim through the target's centre from high ledges and mid-jump.
    const step = dt * (b.id === 0 ? 770 : 680);
    const m = nearest(pack.list, b.x, 510, b.dir, b.hit);
    const dy = m ? heart(m) - b.y : ground(b.x) - 24 - b.y;
    const dx = m ? Math.max(8, Math.abs(m.x - b.x)) : 210;
    const travel = step / Math.hypot(dx, dy);
    b.y += travel * dy;
    b.x += travel * dx * b.dir;
    b.angle = Math.atan2(dy, dx);
    if (b.id === 3 && (b.ttl <= 0.6 || b.x <= 0 || b.x >= width)) {
      b.returning = true;
      b.hit.clear();
    }
  }
}
export function castArts(dt, p, bolts, pack, ground, width, spark) {
  for (const m of pack.list) if (m.mark && (m.mark.ttl -= dt) <= 0) m.mark = null;
  if (p.action === 'storm') {
    const id = p.casting,
      sun = id === 5;
    if (p.waves < (sun ? 1 : 4) && p.age > (sun ? 0.52 : 0.16 + 0.176 * p.waves)) {
      p.waves++;
      const center = p.x + (sun ? 130 * p.dir : 0);
      for (const m of pack.list) {
        if (!m.hp || Math.abs(m.x - center) >= (sun ? 174 : 225)) continue;
        const dir = Math.sign(m.x - p.x) || p.dir;
        impact(m, { id, x: m.x, y: heart(m), dir, damage: artPower(id, p) }, p, bolts, pack, spark);
      }
      if (sun) spark(center, p.y - 34, colors[5], 36, 245);
    }
  }
  if (p.action === 'cast' && p.age >= 0.085 && !p.fired) launch(p, bolts, pack, spark);
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.ttl -= dt;
    if (!b.burst && b.id !== 2) {
      fly(b, p, dt, pack, ground, width);
      for (const m of pack.list) {
        if (
          !m.hp ||
          b.hit?.has(m) ||
          Math.abs(m.x - b.x) >= m.w * 0.5 + 12 ||
          b.y <= m.y - m.h - 15 ||
          b.y >= m.y + 9
        )
          continue;
        impact(m, b, p, bolts, pack, spark);
        if (b.id === 1) {
          b.ttl = 0;
          break;
        }
        b.hit.add(m);
      }
    }
    if (b.ttl <= 0) bolts.splice(i, 1);
  }
}
