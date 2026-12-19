import { contact, moves, strike } from './blade.mjs';

// A cast fixes its aim at the start of the tell. Preview and collision use the
// same footprints, even if the caster is knocked back or the floor steps down.
const ember = '#ff8b46',
  lightning = '#ffd361',
  venom = '#bff485',
  silk = '#d9efff',
  ice = '#71e0ff',
  spirit = '#e8a0ff',
  sea = '#53dcde';
const clamp = (n) => Math.min(1, Math.max(0, n));
const tau = Math.PI * 2;

function pulse(kind, color, speed, lift, radius, count = 1, reverse = false) {
  return (m) =>
    Array.from({ length: count }, (_, i) => ({
      kind,
      color,
      lift,
      radius,
      speed: speed * m.dir,
      from: m.x + m.dir * m.w * 0.35,
      duration: (reverse ? 600 : 355) / speed,
      reverse,
      age: -i * 0.38,
    }));
}
function columns(kind, color, radius, height, offsets, spacing = 0) {
  return (m, target) =>
    offsets.map((dx, i) => ({
      kind,
      color,
      radius,
      height,
      x: target + dx * m.dir,
      duration: 0.36,
      age: -i * spacing,
    }));
}

// Signature casts cover a full screen. Their positions are captured before
// the core opens so the player can either move to safety or break the cast.
function fronts(kind, color, speed, radius, reach, reverse = false) {
  return (m) =>
    [-1, 1].map((dir) => ({
      kind,
      color,
      speed: dir * speed,
      radius,
      lift: radius + 4,
      reverse,
      from: m.x + dir * 22,
      age: 0,
      duration: (reach * (reverse ? 2 : 1)) / speed,
    }));
}

export const signatures = {
  loom: (m, x) =>
    columns(
      'silk',
      silk,
      m.phase === 1 ? 22 : 30,
      183,
      [0, -116, 116, -232, 232, -348, 348, -464, 464],
      0.045
    )(m, x),
  echo: (m, x) =>
    [-1, 1].map((dir) => ({
      kind: 'note',
      color: '#72eada',
      lift: 34,
      radius: 16,
      speed: dir * (m.phase === 1 ? 224 : 278),
      from: x - dir * 236,
      age: 0,
      duration: 2.1,
    })),
  fracture: (m) =>
    [-1, 1].flatMap((dir) =>
      columns(
        'stone',
        ember,
        33,
        85,
        [46, 112, 178, 244, 310, 376, 442].map((n) => n * dir),
        0.115
      )(m, m.x)
    ),
  blizzard: (m, x) => {
    // Each snapped coolant bolt retires one pair of outer icefalls.
    const row = [0, -89, 89, -178, 178, -267, 267, 356].slice(0, 4 + 2 * m.valves);
    return columns(
      'drop',
      ice,
      29,
      166,
      row.sort((a, b) => a - b),
      0.17
    )(m, x);
  },
  tempest: (m) =>
    fronts('gale', lightning, 306, 23, 458)(m).map((h, i) => ({ ...h, color: i ? '#c295ff' : '#ff7157' })),
  undertow: fronts('wave', sea, 270, 24, 376, true),
};

export const spells = {
  ...signatures,
  bolt: pulse('bolt', '#eadac5', 288, 36, 8),
  seed: pulse('seed', venom, 168, 16, 8),
  snare: columns('vine', venom, 27, 83, [0, 82], 0.19),
  flare: columns('fire', ember, 38, 66, [0]),
  thread: columns('silk', silk, 28, 139, [0]),
  web: columns('silk', silk, 26, 155, [0, -102, 102]),
  brood: columns('silk', silk, 31, 162, [0, 76, 152, -76], 0.25),
  feather: columns('drop', lightning, 26, 125, [0]),
  gale: pulse('gale', lightning, 233, 28, 16),
  squall: columns('drop', lightning, 27, 132, [84, 0, -84, -168], 0.21),
  quake: pulse('wave', ember, 195, 16, 16),
  peal: pulse('wave', lightning, 192, 15, 15, 2),
  fault: columns('stone', ember, 32, 88, [0, 92, -92], 0.18),
  note: pulse('note', spirit, 190, 36, 11),
  haunt: columns('spirit', spirit, 32, 140, [0, -110], 0.31),
  chorus: pulse('note', spirit, 216, 31, 13, 3),
  frost: columns('ice', ice, 35, 98, [0]),
  hail: columns('drop', ice, 29, 132, [-88, 0, 88], 0.16),
  glacier: columns('ice', ice, 36, 113, [-98, 0, 98, 196], 0.26),
  breaker: pulse('wave', sea, 236, 18, 18),
  surge: columns('sea', sea, 40, 80, [0, -144, 144], 0.14),
  tide: pulse('wave', sea, 244, 27, 23, 1, true),
};

function shoot(h) {
  const section = clamp(h.age / h.duration);
  const part = h.reverse ? Math.min(section, 1 - section) : section;
  h.x = h.from + h.speed * h.duration * part;
  if (h.kind === 'bolt') h.lift = 36 + 30 * (1 - clamp(h.age / 0.2));
}
function span(h) {
  const t = clamp(h.age / h.duration);
  return clamp(Math.min(t * 7, (1 - t) * 3)) * h.height;
}

export function omens(ground, gear) {
  const live = [];
  function release(m) {
    for (const h of m.aim) {
      h.origin = m.x;
      h.owner = m;
      h.damage = m.damage;
      if (h.speed) shoot(h);
      live.push(h);
    }
    m.aim = null;
  }
  function update(dt, p) {
    for (let i = live.length - 1; i >= 0; i--) {
      const h = live[i];
      const prev = h.age;
      h.age += dt;
      if (!h.owner.hp || h.age >= h.duration) {
        live.splice(i, 1);
        continue;
      }
      if (h.age < 0) continue;
      if (h.parried) continue;
      if (h.speed) shoot(h);
      if (h.kind === 'bolt') {
        const move = moves[p.action];
        const y = ground(h.x) - h.lift;
        if (
          move &&
          p.age >= move.first &&
          p.age < move.last &&
          contact(strike(p.action, p.age, p), p, { x: h.x, y: y + 6, w: 30, h: 12 }) !== undefined
        ) {
          h.parried = true;
          h.age = 0;
          h.duration = 0.19;
          continue;
        }
      }
      if (h.reverse && prev < h.duration * 0.5 && h.age >= h.duration * 0.5) h.hit = false;
      if (h.hit || Math.abs(h.x - p.x) > h.radius + p.w / 2) continue;
      const y = h.floor ?? ground(h.x);
      const top = h.speed ? y - h.lift - h.radius : y - span(h);
      const bottom = h.speed ? y - h.lift + h.radius : y;
      if (p.y > top && p.y - p.h < bottom) {
        // A dash through the edge consumes the hit even if Yuki is still
        // overlapping it when the invulnerability frames end.
        h.hit = true;
        p.damage(h.damage, h.origin);
      }
    }
  }
  function paint(c, seconds, left, right) {
    for (const h of live) {
      if (h.x + h.radius + 48 < left || h.x - h.radius - 48 > right) continue;
      if (h.age < 0) {
        if (!h.speed) signal(c, h, ground, 0.89, gear);
        continue;
      }
      c.save();
      c.translate(Math.round(h.x), h.floor ?? ground(h.x));
      c.fillStyle = c.strokeStyle = h.color;
      c.shadowColor = h.color;
      c.shadowBlur = 5;
      if (h.speed) {
        c.scale(Math.sign(h.speed) * (h.reverse && h.age * 2 > h.duration ? -1 : 1), 1);
        c.translate(0, -h.lift);
        missile(c, h, seconds);
      } else pillar(c, h, gear);
      c.restore();
    }
  }
  return {
    release,
    update,
    paint,
    clear() {
      live.length = 0;
    },
  };
}

function line(c, x1, y1, x2, y2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function glint(c, x, y, n) {
  c.fillRect(x - n, y - 1, n * 2 + 1, 2);
  c.fillRect(x - 1, y - n, 2, n * 2 + 1);
}

function signal(c, h, ground, t, gear) {
  const x = Math.round(h.x),
    r = h.radius,
    y = h.floor ?? ground(x);
  c.save();
  c.translate(x, y - 2);
  c.fillStyle = c.strokeStyle = h.color;
  c.globalAlpha = 0.28 + 0.22 * t;
  c.imageSmoothingEnabled = false;
  c.fillRect(-r, -3, r * 2, 5);
  c.globalAlpha = 0.92;
  c.fillRect(-r * t, -2, r * t * 2, 2);
  for (let i = -r; i < r; i += 4) {
    const q = (t * 2 + 0.01 * (i + r) * 7) % 1;
    c.globalAlpha = (1 - q) * 0.82;
    c.fillRect(i, -2 - Math.round(14 * q), 2, 3);
  }
  c.globalAlpha = 0.94;
  for (const side of [-1, 1]) {
    const edge = r * side;
    glint(c, edge, -3, 3);
  }
  if (h.kind === 'silk') {
    // Lower threads from above before they snap taut.
    c.lineWidth = 1;
    for (const side of [-1, 1]) line(c, side * r * 0.6, -y, side * r * 0.3, -h.height * (0.85 - 0.5 * t));
  } else if (h.kind === 'drop') {
    c.translate(0, -168 + Math.round(48 * t));
    c.shadowColor = h.color;
    c.shadowBlur = 5;
    if (h.color === ice) {
      c.scale(1, -1);
      c.drawImage(gear, 160, 64, 32, 32, -12, -17, 24, 36);
    } else c.drawImage(gear, 160, 96, 32, 32, -12, -12, 24, 24);
  } else {
    c.globalAlpha = 0.5;
    c.setLineDash([3, 7]);
    line(c, 0, -8, 0, -h.height);
  }
  c.restore();
}

export function warning(c, m, ground, gear) {
  const t = clamp(m.age / m.delay);
  if (m.aim.length && !m.aim[0].speed) {
    for (const h of m.aim) signal(c, h, ground, t, gear);
    return;
  }
  const shot = m.aim[0];
  if (m.core && shot?.speed) {
    for (const h of m.aim) {
      c.save();
      c.translate(h.from, ground(h.from) - h.lift);
      c.scale(Math.sign(h.speed), 1);
      c.strokeStyle = c.fillStyle = h.color;
      c.globalAlpha = 0.34;
      c.fillRect(0, 0, 260, 1);
      for (let i = 0; i < 4; i++) {
        const x = 18 + 61 * i + Math.round((t * 110) % 61);
        c.globalAlpha = 0.88;
        glint(c, x, 0, 4);
        for (let j = 1; j < 6; j++) {
          c.globalAlpha = 1 - j * 0.16;
          c.fillRect(x - j * 5, Math.round(3 * Math.sin(j + t * 7)), 4, 2);
        }
      }
      c.globalAlpha = 1;
      glint(c, 0, 0, 3 + t * 7);
      c.restore();
    }
    return;
  }
  c.save();
  c.translate(m.x, (m.post?.y ?? ground(m.x)) - 3);
  c.scale(m.dir, 1);
  c.strokeStyle = c.fillStyle = shot?.color ?? '#ffb058';
  c.globalAlpha = 0.75;
  if (shot) {
    const start = m.w * 0.35;
    c.translate(start, -shot.lift);
    c.setLineDash([4, 7]);
    if (shot.kind === 'bolt') line(c, 0, -30, 58, 0);
    line(c, shot.kind === 'bolt' ? 58 : 5, 0, 170, 0);
    c.globalAlpha = 1;
    c.shadowBlur = 6;
    c.shadowColor = shot.color;
    for (const h of m.aim) glint(c, -h.age * 38, 0, 2 + t * 7);
  } else if (m.peak) {
    // Sketch the upward trajectory rather than warning the road below.
    const dx = (m.to - m.x) * m.dir;
    const dy = m.peak - ground(m.x) - m.h * 0.25;
    c.setLineDash([5, 6]);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, m.y - ground(m.x) - m.h * 0.25);
    c.quadraticCurveTo(dx * 0.37, dy, dx * 0.75, dy);
    c.stroke();
    glint(c, dx * 0.75, dy, 2 + 4 * t);
  } else {
    // Stop the line at the furthest point reached by the front of the swing.
    const dx = (m.to - m.x) * m.dir + m.edge;
    c.globalAlpha = 0.28;
    c.fillRect(0, -3, dx, 4);
    c.globalAlpha = 0.85;
    c.fillRect(0, -3, dx * t, 2);
    c.beginPath();
    c.moveTo(dx, -2);
    c.lineTo(dx - 7, -8);
    c.lineTo(dx - 7, 3);
    c.fill();
  }
  c.restore();
}

function missile(c, h, s) {
  if (h.kind === 'bolt') {
    c.imageSmoothingEnabled = false;
    if (h.parried) {
      const q = clamp(h.age / h.duration);
      c.globalAlpha = 1 - q;
      for (const i of [-1, 1]) {
        c.save();
        c.translate(13 * q, i * 26 * q);
        c.rotate(q * i * 3);
        c.fillRect(-6, 0, 13, 2);
        c.restore();
      }
      glint(c, 0, 0, Math.round(9 * (1 - q)));
      return;
    }
    c.fillStyle = '#663929';
    c.fillRect(-22, -1, 28, 3);
    c.fillStyle = '#fff1d5';
    c.fillRect(-20, -1, 28, 1);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#89a3bd' : '#eefcff';
      c.fillRect(2 + i, -2 + i * 0.5, 2, 5 - i);
      c.fillStyle = '#b86138';
      c.fillRect(-22 + i, -3 + Math.abs(i - 2), 2, 6 - Math.abs(i - 2) * 2);
    }
    return;
  }
  const r = h.radius;
  c.globalAlpha = 0.8;
  for (let i = 1; i <= 5; i++) {
    c.fillRect(-r - i * 7, Math.sin(i + s * 15) * r * 0.47, 6 - i, 5 - i / 2);
  }
  c.globalAlpha = 1;
  if (h.kind === 'wave' || h.kind === 'gale') {
    c.beginPath();
    c.moveTo(-r * 2, r);
    c.quadraticCurveTo(0, r * 0.5, -r * 0.5, -r);
    c.quadraticCurveTo(r * 0.8, -r * 0.5, r, r);
    c.fill();
    c.strokeStyle = '#fffbd7';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-r * 0.54, -r);
    c.quadraticCurveTo(r * 0.8, -r * 0.5, r, r);
    c.stroke();
    if (h.kind === 'gale') {
      c.rotate(s * 9);
      c.beginPath();
      c.arc(0, 0, r + 4, 0, 4.1);
      c.stroke();
    }
  } else {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fill();
    if (h.kind === 'note') {
      c.lineWidth = 2;
      c.beginPath();
      c.arc(-3, 0, r + 6, -1, 1);
      c.stroke();
    }
  }
  c.fillStyle = '#fff';
  glint(c, 0, Math.sin(s * 10) * 2, r * 0.46);
}

function pillar(c, h, gear) {
  const height = span(h),
    r = h.radius;
  c.globalAlpha = clamp((1 - h.age / h.duration) * 2);
  if (h.color === ice) {
    c.imageSmoothingEnabled = false;
    c.drawImage(gear, 160, 64, 32, 32, -r * 1.15, -height, r * 2.3, height);
    for (let i = -1; i <= 1; i += 2)
      c.drawImage(gear, 160, 64, 32, 32, i * r * 0.61 - 11, -height * 0.48, 22, height * 0.5);
  } else if (h.kind === 'silk') {
    c.lineWidth = 1.7;
    for (let i = -2; i <= 2; i++) line(c, i * r * 0.46, 0, -i * r * 0.46, -height);
    c.strokeStyle = '#fffbce';
    for (let i = 1; i < 6; i++) {
      const d = Math.abs(i / 6 - 0.5) * r * 2;
      line(c, -d, (-i / 6) * height, d, (-i / 6) * height);
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const x = j * r * 0.35,
        y = -height * (1 - Math.abs(j) * 0.16);
      c.beginPath();
      c.moveTo(x - r * 0.33, 0);
      c.lineTo(x * 1.25, y);
      c.lineTo(x + r * 0.33, 0);
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = '#fffbe3';
      line(c, x * 1.25, y, x - 5, y * 0.28);
    }
  }
  c.fillStyle = '#fff9e0';
  for (let i = 0; i < 5; i++) glint(c, Math.sin(i * 5 + h.age * 3) * r, -height * (0.4 + i * 0.17), 2);
}
