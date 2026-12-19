// Hand positions are relative to the support foot on the 854-wide playfield.
// Each cut has a wind-up, a live edge, and recovery. Contact uses the same
// wrist angle and tip as the renderer, including on a mirrored or airborne cel.
const length = 58;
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
function place(id, angle) {
  const [x, y] = hand[id];
  return { id, x, y, angle, tipX: x + length * Math.cos(angle), tipY: y + length * Math.sin(angle) };
}
export function strike(action, a) {
  switch (action) {
    case 'slash':
      if (a < moves.slash.first) return place(17, -0.84 + unit(a / moves.slash.first) * 0.91);
      if (a < 0.126) return place(18, -0.25 + unit((a - moves.slash.first) / 0.068) * 0.56);
      if (a < 0.227) return place(19, 0.215);
      return place(16, 0.37);
    case 'rise':
      if (a < moves.rise.first) return place(20, 2.88);
      if (a < 0.109) return place(21, 0.5 - unit((a - moves.rise.first) / 0.059) * 0.85);
      if (a < 0.196) return place(22, -0.38 - 0.58 * unit((a - 0.109) / 0.087));
      return place(23, -0.96 + 0.19 * unit((a - 0.196) / 0.087));
    case 'thrust':
      if (a < 0.026) return place(23, -0.76 + (0.53 * a) / 0.026);
      if (a < moves.thrust.first) return place(16, -0.1);
      if (a < 0.211) return place(18, 0.019);
      if (a < 0.269) return place(21, -0.12);
      return place(16, 0.33);
  }
}

// Clip the whole edge against the width of the target. A tip pointing
// downhill can connect even if the guard passes just over a small enemy.
export function contact(blade, player, foe) {
  const x = (foe.x - player.x) * player.dir,
    half = foe.w * 0.42;
  if (x + half < 0 || x - half > blade.tipX) return;
  const height = (d) =>
    player.y + blade.y + unit((d - blade.x) / (blade.tipX - blade.x)) * (blade.tipY - blade.y);
  const y1 = height(x - half),
    y2 = height(x + half);
  const low = Math.min(foe.y, Math.max(y1, y2) + 7);
  const high = Math.max(foe.y - foe.h, Math.min(y1, y2) - 7);
  if (low >= high) return Math.max(high, Math.min(low, y1));
}
export function carry(id, t) {
  if (id === 16) return place(id, 0.395 + 0.029 * Math.sin(t * 3.7));
  if (id === 23) return place(id, -0.76 + 0.032 * Math.sin(t * 4.4));
  if (id === 20) return place(id, 2.86);
  if (id === 30) return place(id, 3.03);
  if (id >= 2 && id <= 15) return place(id, 2.89 + 0.055 * Math.sin(t * 14));
}

// A broad two-bevel blade, inlaid spine, brass swallow-tail quillons, blue stone.
// Baked once. Drawing the sword separately keeps the grip stable as it rotates.
function forge() {
  const sprite = document.createElement('canvas');
  sprite.width = 152;
  sprite.height = 52;
  const c = sprite.getContext('2d');
  c.scale(2, 2);
  c.translate(14, 13);
  const face = (fill, path, edge, width = 1) => {
    const shape = new Path2D(path);
    c.fillStyle = fill;
    c.fill(shape);
    if (edge) {
      c.lineJoin = 'round';
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(shape);
    }
  };
  face('#22314d', 'M-10 -1.6H7V1.6H-10Z', '#121322');
  for (let x = -7; x < 4; x += 3) face('#eabe6a', 'M' + x + ' -1.6l2.1 3.2h-1l-2.1 -3.2Z');
  face('#db9240', 'M-12 0L-9 -3L-6 -2V2L-9 3Z', '#31202d');
  face('#bfecff', 'M-11 0L-9 -1.8L-7 0L-9 1.8Z');
  face('#f4faff', 'M5 -3L12 -4.7L17 -3.1L45 -2.6L58 0L45 3.2L17 3.7L12 5L5 3Z', '#14162c', 1.45);
  face('#759ece', 'M6 0L12 -3.8L17 -2.1L45 -1.7L56 0L18 1Z');
  face('#393e68', 'M7 0L15 -1.5L47 0L15 2.4Z');
  face('#84e9ff', 'M8 0L18 -.45L41 0L18 1.25Z');
  face('#adcae6', 'M15 2.3L46 .5L52 .3L44 1.6Z');
  face('#fff', 'M14 3L46 1.7L57 0L45 3L17 3.6Z');
  for (const side of [1, -1]) {
    c.save();
    c.scale(1, side);
    face('#be7138', 'M2 0L4 -4L3 -7L0 -10L6 -9L11 -5L15 -6L12 -2L8 0Z', '#272035', 1.2);
    face('#ffed9f', 'M1 -10L6 -8L10 -4L15 -6L11 -2L6 -6Z');
    face('#ffe39a', 'M4 -3L10 -4L18 0L9 -1L6 0Z');
    c.restore();
  }
  face('#ffe593', 'M1 0L6 -4L13 0L6 4Z', '#603525');
  face('#1854a6', 'M3 0L6 -3L10 0L6 3Z');
  face('#7cffff', 'M3 0L6 -2L9 0L6 1.1Z');
  return sprite;
}
let blade;
export function wield(c, s, t, bright) {
  blade ??= forge();
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.angle);
  c.imageSmoothingEnabled = true;
  c.drawImage(blade, -14, -13, 76, 26);
  const glint = bright ? 0.94 : Math.max(0, 1 - Math.abs((t % 3.84) - 1.5) * 5.6);
  if (glint) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= glint;
    c.fillStyle = '#90daff';
    c.fillRect(10, -1.3, 36, 2.5);
    c.translate(bright ? 51 : 14 + 36 * unit(((t % 3.84) - 1.32) / 0.36), 1);
    c.fillStyle = '#eeffff';
    c.fill(new Path2D('M0 -5L1 -1L6 0L1 1L0 5L-1 1L-6 0L-1 -1Z'));
  }
  c.restore();
}

// The sweep ends at the moving tip. Its heel thins out and follows through
// only briefly after the hand stops; no persistent full circle over the player.
export function cut(c, p) {
  const move = moves[p.action];
  if (!move) return;
  const a = p.age;
  const onset = p.action === 'rise' ? move.first : 0.021;
  const t = unit((a - onset) / 0.087);
  const tail = unit(1 - (a - move.last) / 0.053);
  if (!tail || !t) return;
  const s = strike(p.action, a),
    up = p.action === 'rise',
    stab = p.action === 'thrust';
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  c.scale(p.dir, 1);
  c.globalCompositeOperation = 'lighter';
  if (stab) {
    if (a >= move.first) {
      c.translate(0, -36);
      c.globalAlpha = tail * unit((move.last + 0.041 - a) / 0.128);
      c.fillStyle = '#b7eaff';
      c.fill(new Path2D('M16 -9L43 -6L84 0L41 -4ZM14 8L55 3L84 0L55 5Z'));
      c.fillStyle = '#fff';
      c.fill(new Path2D('M24 -1L84 -1L97 0L43 1Z'));
    }
  } else {
    // Use the blade's swept line for the bright edge, dark ice for a fine echo.
    const h = up ? 64 : 56;
    const lead = Math.atan2((s.tipY + 36) / h, s.tipX / 84);
    const sweep = Math.min(2.5 * t + 0.27, up ? 0.68 - lead : lead + 2.08) * tail;
    const reach = Math.hypot(s.tipX / 84, (s.tipY + 36) / h);
    function point(k, gap) {
      const angle = lead + (up ? 1 : -1) * sweep * k;
      const r = 1 + (reach - 1) * (1 - k) ** 2;
      return [(84 * r - gap) * Math.cos(angle), -36 + (h * r - gap * 0.68) * Math.sin(angle)];
    }
    function ribbon(gap, width, tint, opacity) {
      c.beginPath();
      for (let i = 0; i <= 32; i++) c.lineTo(...point(i / 32, gap));
      for (let i = 32; i >= 0; i--) {
        const k = i / 32;
        c.lineTo(...point(k, gap + width * Math.sin(k * Math.PI) ** 0.77 * (1.22 - k) * tail));
      }
      c.closePath();
      c.globalAlpha = opacity * tail * unit(t * 5.2);
      c.fillStyle = tint;
      c.fill();
    }
    ribbon(0, 12, up ? '#479deb' : '#649cce', 0.39);
    ribbon(0, 4.9, up ? '#dffaff' : '#ffefc6', 0.99);
    ribbon(6.5, 1.25, '#cceeff', 0.86);
  }
  c.restore();
}
