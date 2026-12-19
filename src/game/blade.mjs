// Hand positions are relative to the support foot on the 854-wide playfield.
// Each cut has a wind-up, a live edge, and recovery. Contact uses the same
// wrist angle and tip as the renderer, including on a mirrored or airborne cel.
import { weaponInfo, drawWeapon } from './weapons.mjs';
export { weaponInfo, drawWeapon };
const unit = (n) => Math.max(0, Math.min(1, n));
// Timing in simulation ticks (two ticks per frame at 60 Hz). A follow-up
// can cut the recovery, but one tap still plays out the full follow-through.
function swing(first, last, link, end, drive, extra, pause) {
  return {
    first: first / 120,
    last: last / 120,
    link: link / 120,
    end: end / 120,
    drive,
    extra,
    freeze: pause / 120,
  };
}
export const moves = {
  slash: swing(7, 18, 26, 32, 9, 0, 3),
  rise: swing(6, 19, 27, 34, 7, 7, 4),
  thrust: swing(9, 21, 36, 42, 16, 11, 6),
};
const hand = {
  2: [0, -29],
  3: [-6, -35],
  4: [-11, -33],
  5: [6, -31],
  6: [6, -31],
  7: [-4, -37],
  8: [-10, -32],
  9: [5, -32],
  10: [-5, -37],
  11: [-3, -37],
  12: [-7, -37],
  13: [-12, -18],
  14: [-13, -25],
  15: [-14, -16],
  16: [5, -29],
  17: [-5, -62],
  18: [26, -37],
  19: [16, -14],
  20: [-11, -20],
  21: [21, -33],
  22: [19, -53],
  23: [14, -45],
  30: [-8, -32],
};

function place(id, angle, weapon) {
  const [x, y] = hand[id];
  const { reach } = weaponInfo(weapon);
  return { id, x, y, angle, weapon, tipX: x + reach * Math.cos(angle), tipY: y + reach * Math.sin(angle) };
}

// Age is already in weapon time. Use the same sweep, rays and wrist for
// collision and drawing, so hit-stop also arrests the magic on the edge.
export function strike(action, age, p) {
  const move = moves[action];
  if (!move) return;
  const { style, reach } = weaponInfo(p.weapon);
  const q = unit((age - move.first) / (move.last - move.first));
  const wind = unit(age / move.first);
  const finish = unit((age - move.last) / (move.end - move.last));
  const lift = action === 'rise';
  const heavy = style === 'great' || style === 'axe';
  const spin = style === 'gale';
  const stab = style === 'needle' || (action === 'thrust' && !heavy && !spin && style !== 'silk');
  const aim = p.diving ? 1 : p.aim;
  // As the feet fall, bring an unaimed jump cut around under the body.
  const pitch = aim < 0 ? -1.22 : aim > 0 ? 1.31 : p.onFloor ? 0 : 0.47 + 0.51 * unit((p.vy + 190) / 400);
  const arc = spin ? 5.3 : heavy ? 1.78 : style === 'silk' ? 1.64 : 1.11;
  const sweep = stab ? 0 : (lift ? -1 : 1) * arc * (1 - (1 - q) ** 1.48);
  let angle, id;
  if (stab) {
    angle = pitch + (lift ? -0.2 : action === 'slash' ? 0.14 : 0.035);
    id = wind < 1 ? 16 : finish > 0.35 ? 21 : 18;
  } else {
    const start = spin ? (lift ? 2.65 : -2.65) : lift ? 0.48 : 0.45 - arc;
    angle = pitch + start + sweep;
    if (wind < 1) {
      id = lift ? 20 : 17;
      angle = lift ? 2.97 : start - 0.61 * (1 - wind) + pitch * wind;
    } else if (spin && Math.cos(angle) < 0) {
      id = Math.sin(angle) < 0 ? 17 : 20;
    } else if (lift) {
      id = q < 0.42 ? 21 : 22;
    } else {
      id = q < 0.68 || heavy ? 18 : 19;
    }
  }
  if (wind === 1) {
    if (!spin && pitch > 0.6) id = 19;
    if (!spin && pitch < 0) id = 22;
    if (finish > 0.54) {
      id = lift ? 23 : 16;
      angle = lift ? -0.83 : 0.2;
    } else if (p.onFloor && Math.abs(angle) < 1.58) {
      // Keep the cutting tip above the floor, even with the long lance.
      angle = Math.min(angle, Math.asin(Math.min(1, (-hand[id][1] - (style === 'axe' ? 15 : 1)) / reach)));
    }
  }
  const s = place(id, angle, p.weapon);
  s.sweep = sweep;
  s.stab = stab;
  s.q = q;
  s.rays = [];
  if (wind < 1 || finish > 0.54) return s;
  function ray(x, y, a, length, radius) {
    s.rays.push([x, y, x + length * Math.cos(a), y + length * Math.sin(a), radius]);
  }
  switch (style) {
    case 'leaf':
      ray(s.x, s.y, angle, reach + 19, 6);
      break;
    case 'silk':
      ray(s.x, s.y + (lift ? -18 : 18), pitch + (lift ? 0.7 : -0.7), 45, 6);
      break;
    case 'needle':
      ray(s.x, s.y, angle, reach + 25 * q, 5);
      break;
    case 'echo':
      ray(-s.x, s.y, Math.PI - angle, reach, 9);
      break;
    case 'snow':
      for (const a of [-0.41, 0, 0.41]) ray(12, -34, pitch + a, 41 + 67 * q, 6);
      break;
    case 'axe':
      if (p.onFloor && !lift && !aim && q > 0.49) ray(55, -9, 0, 30 + 107 * (q - 0.49), 14);
      break;
    case 'ember': {
      const d = 54 + q * 80;
      const x = 10 + d * Math.cos(pitch);
      const y = -34 + d * Math.sin(pitch);
      ray(x + 27 * Math.sin(pitch), y - 27 * Math.cos(pitch), pitch + Math.PI / 2, 54, 10);
      break;
    }
    case 'gale':
      ray(0, -34, angle, reach + 22, 11);
      ray(0, -34, angle + Math.PI, reach + 22, 11);
      break;
    case 'star':
      for (const n of [-1, 0, 1])
        ray(
          8 - 22 * n * Math.sin(pitch),
          -34 + 22 * n * Math.cos(pitch),
          pitch,
          55 + 88 * q - 14 * Math.abs(n),
          6
        );
      break;
  }
  return s;
}

// Clip both ends of an edge to the target width before checking height.
// This also handles a rear echo, a vertical flame front and a plunging tip.
export function contact(s, player, foe) {
  const x = (foe.x - player.x) * player.dir;
  const bottom = foe.y - player.y;
  function clip(x0, y0, x1, y1, r) {
    const half = foe.w * 0.42 + r;
    if (x + half < Math.min(x0, x1) || x - half > Math.max(x0, x1)) return;
    const at = (d) => y0 + (y1 - y0) * unit((d - x0) / (x1 - x0));
    const a = x0 === x1 ? y0 : at(x - half);
    const b = x0 === x1 ? y1 : at(x + half);
    const high = Math.max(bottom - foe.h, Math.min(a, b) - r);
    const low = Math.min(bottom, Math.max(a, b) + r);
    if (high <= low) return player.y + (high + low) / 2;
  }
  const { radius } = weaponInfo(s.weapon);
  const edge = clip(s.x, s.y, s.tipX, s.tipY, radius) ?? clip(0, -32, s.x, s.y, radius);
  if (edge !== undefined) return edge;
  for (const ray of s.rays) {
    const y = clip(...ray);
    if (y !== undefined) return y;
  }
}

export function carry(id, t, weapon) {
  const { reach, style } = weaponInfo(weapon);
  if (id === 16) {
    const dip = style === 'axe' ? 0.09 : Math.min(0.41, 21 / reach);
    return place(id, dip + 0.029 * Math.sin(t * 3.7), weapon);
  }
  if (id === 23) return place(id, -0.76 + 0.032 * Math.sin(t * 4.4), weapon);
  if (id === 20) return place(id, 3, weapon);
  if (id === 30) return place(id, 3.03, weapon);
  if (id >= 2 && id <= 15) return place(id, 2.95 + 0.055 * Math.sin(t * 14), weapon);
}

function gleam(c, x, y, size) {
  c.fillRect(x - size, y - 0.5, size * 2, 1);
  c.fillRect(x - 0.5, y - size, 1, size * 2);
  c.fillRect(x - 1.5, y - 1.5, 3, 3);
}

export function wield(c, s, t, bright) {
  drawWeapon(c, s.weapon, s.x, s.y, s.angle);
  const glint = bright ? 0.94 : unit(1 - Math.abs((t % 3.84) - 1.5) * 5.6);
  if (!glint) return;
  const { reach, color, style } = weaponInfo(s.weapon);
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.angle);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= glint;
  c.fillStyle = color;
  const x = bright ? reach - 6 : 14 + (reach - 20) * unit(((t % 3.84) - 1.32) / 0.36);
  gleam(c, x, style === 'gale' ? 6 : style === 'echo' ? -5 : 0, 5);
  c.restore();
}

// A tapered band of light around the wrist. A wide attack has a longer
// afterimage, with a fine white edge just inside the coloured arc.
function arc(c, x, y, angle, sweep, reach, color, width) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  function ribbon(r, size, fill) {
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = (-sweep * i) / 18;
      c.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    for (let i = 18; i >= 0; i--) {
      const k = i / 18,
        a = -sweep * k;
      const d = r - size * Math.sin(k * Math.PI) * (1.28 - k);
      c.lineTo(d * Math.cos(a), d * Math.sin(a));
    }
    c.fillStyle = fill;
    c.fill();
  }
  ribbon(reach, width, color + '8c');
  ribbon(reach - 1, 4, '#fbffff');
  ribbon(reach - width, 1.5, color);
  c.restore();
}

function flash(c, [x, y, tx, ty], { style, color }, s) {
  const length = Math.hypot(tx - x, ty - y);
  const angle = Math.atan2(ty - y, tx - x);
  if (style === 'gale') {
    arc(c, x, y, angle, s.sweep * 0.64, length, color, 14);
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  switch (style) {
    case 'echo':
      c.globalAlpha *= 0.7;
      drawWeapon(c, s.weapon, 0, 0, 0);
      arc(c, 0, 0, 0, -s.sweep, length, color, 10);
      break;
    case 'ember':
      c.rotate(-Math.PI / 2);
      c.fill(new Path2D('M0 0Q28 17 0 54L2 41L-5 46Q5 26 -8 3L1 9Z'));
      c.fillStyle = '#fff0a1';
      c.fill(new Path2D('M0 0Q22 21 0 54Q13 26 2 11Z'));
      for (let i = 0; i < 7; i++) c.fillRect((i % 3) - s.q * (9 + 3 * (i % 4)), 6 + 6 * i, 3, 2);
      break;
    case 'axe':
      for (let i = 0; i < length; i += 12) {
        const h = 5 + (24 * i) / length;
        c.beginPath();
        c.moveTo(i - 6, 9);
        c.lineTo(i + 10, 8 - h);
        c.lineTo(i + 5, 9);
        c.fill();
        c.fillRect(i + 4, -h, 3, 3);
      }
      break;
    default:
      c.translate(length, 0);
      c.fill(new Path2D('M0 0L-16 -4L-34 0L-16 3Z'));
      c.fillStyle = '#fff';
      c.fillRect(-length + 10, -0.7, length - 12, 1.4);
      if (style === 'star') gleam(c, -4, 0, 7);
      if (style === 'snow') {
        c.fillRect(-23, 6, 2, 2);
        c.fillRect(-40, -4, 3, 2);
      }
  }
  c.restore();
}

export function cut(c, p) {
  const move = moves[p.action];
  if (!move || p.age < move.first) return;
  const fade = unit(1 - (p.age - move.last) / 0.052);
  if (!fade) return;
  const s = strike(p.action, p.age, p);
  const spec = weaponInfo(p.weapon);
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  c.scale(p.dir, 1);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = fade;
  if (s.stab) {
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.angle);
    c.scale(spec.reach / 58, 1);
    c.fillStyle = spec.color;
    c.fill(new Path2D('M0 -10L23 -6L58 0L14 -6ZM2 8L29 3L58 0L29 5ZM10 -1H57L68 0L26 1Z'));
    c.restore();
  } else if (spec.style !== 'gale') {
    arc(c, s.x, s.y, s.angle, s.sweep * fade, spec.reach, spec.color, spec.radius * 1.65);
  }
  for (const ray of s.rays) flash(c, ray, spec, s);
  c.restore();
}
