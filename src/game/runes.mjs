export const colors = ['#76ddff', '#ff8c43', '#cc91ff', '#5cefc8', '#87dfff', '#ffb650'];
const tau = Math.PI * 2;
const { sin, cos, round } = Math;

// Two-pixel cels. Merge horizontal runs before drawing a rotated projectile.
function cel(palette, rows) {
  const spans = [];
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length;) {
      const start = i,
        key = row[i++];
      while (row[i] === key) i++;
      if (key !== '.') spans.push([palette[key], start * 2, y * 2, (i - start) * 2]);
    }
  });
  return (c, x, y) => {
    for (const [color, dx, dy, width] of spans) {
      c.fillStyle = color;
      c.fillRect(x + dx, y + dy, width, 2);
    }
  };
}
const lance = cel(
  ['#284785', '#3898ee', '#71dfff', '#c6fbff', '#fff'],
  [
    '.......23...............',
    '........431......230....',
    '....013334321111342210..',
    '001111222344333444433210',
    '...22233344444444444444332',
    '.01111123333222232221110',
    '.....01133211111121110..',
    '.......231......020.....',
    '......21................',
  ]
);
const flame = cel(
  ['#a02b45', '#f94b14', '#ff9c24', '#ffea6b', '#fffbe6'],
  [
    '.....1...0100...',
    '..0...11112210..',
    '...011223333210.',
    '0111122334344210',
    '..01123344443210',
    '....11233443210.',
    '..011112223210..',
    '.....0..11110...',
  ]
);
const feather = cel(
  ['#196d85', '#25bdba', '#77ffd1', '#eeffda'],
  [
    '..........322',
    '.......33321.',
    '.....3322110.',
    '...33222110..',
    '..32211110...',
    '.32211.......',
    '3211.........',
    '21...........',
    '1............',
  ]
);
function star(c, x, y, size, color) {
  c.fillStyle = color;
  c.fillRect(x - size, y - 1, size * 2, 2);
  c.fillRect(x - 1, y - size, 2, size * 2);
}
function sigil(c, m, clock) {
  const { id, ttl } = m.mark;
  c.save();
  c.translate(round(m.x - m.w / 2), Math.max(12, round(m.y - m.h - 21 + 2 * sin(clock * 6))));
  c.globalAlpha = Math.min(1, ttl * 3);
  c.fillStyle = '#0f1125';
  for (let i = -4; i <= 4; i++) {
    const w = 10 - Math.abs(i) * 2;
    c.fillRect(-w, i * 2 - 1, 2 * w, 2);
    c.fillStyle = colors[id];
    c.fillRect(-w + 1, i * 2, 2, 1);
    c.fillRect(w - 3, i * 2, 2, 1);
    c.fillStyle = '#0f1125';
  }
  star(c, 0, 0, 5, colors[id]);
  c.fillStyle = '#fff';
  c.fillRect(-1, -2, 2, 4);
  c.fillStyle = colors[id];
  c.fillRect(-6, 10, Math.ceil(ttl * 5), 1);
  c.restore();
}
function burst(c, b, glow) {
  const q = 1 - b.ttl / 0.42;
  const color = colors[b.id];
  glow(0, 0, 64, color, 0.72 * (1 - q));
  c.globalAlpha = Math.min(1, (1 - q) * 2);
  for (let i = 0; i < 12; i++) {
    const angle = (tau * i) / 12 + 0.21;
    const r = (i % 2 ? 42 : 59) * (1 - (1 - q) ** 3);
    star(c, round(r * cos(angle)), round(r * sin(angle)), i % 2 ? 3 : 5, i % 2 ? '#fffcce' : color);
  }
  if (b.gain) {
    c.font = 'bold 12px Georgia';
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = '#160f28';
    c.fillStyle = '#ffe096';
    const label = '+' + b.gain + ' SP';
    const y = Math.max(14 - b.y, b.top - 19 - 20 * q);
    c.strokeText(label, 11, y);
    c.fillText(label, 11, y);
  }
}
function lightning(c, b) {
  const dx = b.from ? b.from.x - b.x : 0,
    dy = b.from ? b.from.y - b.y : -340;
  const count = Math.ceil(Math.hypot(dx, dy) / 16);
  c.globalAlpha = Math.min(1, b.ttl * 5);
  c.lineJoin = 'bevel';
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 1; i < count; i++) {
    const jitter = sin(b.x + i * 73.5 + Math.floor(b.ttl * 16));
    const x = round((dx * i) / count + jitter * (dx ? 5 : 13));
    const y = round((dy * i) / count + jitter * (dx ? 10 : 0));
    c.lineTo(x, y);
    if (i % 5 === 3) {
      c.lineTo(x - 22, y + 8);
      c.lineTo(x - 19, y + 13);
      c.lineTo(x - 37, y + 23);
      c.moveTo(x, y);
    }
  }
  c.lineTo(dx, dy);
  for (const [w, color] of [
    [10, '#7433d17a'],
    [5, '#be77ff'],
    [2, '#fff3ff'],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  star(c, 0, 0, 18, '#fff');
}
function projectile(c, b, clock) {
  if (b.id === 3) {
    c.rotate(clock * 21);
    for (let i = 0; i < 3; i++) {
      c.rotate(tau / 3);
      feather(c, -13, -20);
    }
    star(c, 0, 0, 5, '#eefee2');
    return;
  }
  const ice = b.id === 0;
  c.rotate(ice ? b.angle : Math.atan2(b.vy, b.vx));
  for (let i = 0; i < 13; i++) {
    const offset = (i * 19 + clock * 190) % 55;
    const y = sin(i * 7 + clock * 18) * (4 + offset * 0.13);
    c.fillStyle = i % 2 ? colors[b.id] : ice ? '#dcfeff' : '#ffe368';
    c.fillRect(-round(offset) - 8, round(y), 2 + (i % 3) * 2, 2);
  }
  if (ice) lance(c, -34, -9);
  else flame(c, -22, -8);
}

function sunfall(c, p, glow) {
  const fall = Math.min(1, p.age / 0.52),
    after = Math.max(0, (p.age - 0.52) / 0.4);
  const height = round(-215 * (1 - fall * fall));
  const r = 15 + 33 * fall;
  c.save();
  c.translate(p.x + 130 * p.dir, p.y - 30);
  glow(0, height, r * 2.3 + after * 130, '#ff762a', 0.95 * (1 - after));
  c.globalAlpha = 1 - after;
  c.strokeStyle = '#ffca64';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 25, 174, 7 + after * 26, 0, 0, tau);
  c.stroke();
  c.translate(0, height);
  // Hot core, stepped rim, tongues of fire rising from the impact line.
  c.globalAlpha = Math.max(0, 1 - 4 * after);
  for (let i = -15; i <= 15; i++) {
    const span = Math.sqrt(240 - i * i);
    const w = round((r * span) / 45) * 3;
    const y = round((r * i) / 15);
    c.fillStyle = '#f75c19';
    c.fillRect(-w - 4, y - 2, 2 * w + 8, 5);
    c.fillStyle = Math.abs(i) > 12 ? '#ffb531' : '#ffda53';
    c.fillRect(-w, y - 2, w * 2, 5);
    c.fillStyle = '#fffac4';
    if (span > 8) c.fillRect(-w + 8, y - 2, w * 2 - 16, 5);
  }
  c.globalAlpha = 1 - after;
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24 + p.age * 2.2;
    const radius = r + 8 + 106 * Math.sqrt(after);
    const x = round(radius * cos(a)),
      y = round(radius * sin(a));
    star(c, x, y, i % 3 ? 3 : 8, i % 3 ? '#ffbd43' : '#fffaca');
    if (after) {
      const h = (62 + 27 * sin(i * 5)) * sin(Math.PI * Math.sqrt(after));
      for (let j = 0; j < h; j += 5) {
        const t = j / h;
        const w = Math.ceil(11 * (1 - t));
        const left = round((i - 11.5) * (13 + t * 2) + t * 8 * sin(j * 0.13 + i + after * 17)) - w;
        c.fillStyle = t < 0.6 ? '#ff882a' : '#fb571b';
        c.fillRect(left, 25 - j, w * 2, -5);
        c.fillStyle = t < 0.3 ? '#fff6b0' : '#ffcf43';
        c.fillRect(left + 2, 25 - j, w, -5);
      }
    }
  }
  c.restore();
}
export function paintArts(c, p, bolts, clock, glow, snow, foes) {
  if (p.action === 'storm' && p.casting === 5) sunfall(c, p, glow);
  if (p.action === 'cast' && p.age < 0.24) {
    const q = sin((p.age / 0.24) * Math.PI),
      x = p.x + 24 * p.dir;
    glow(x, p.y - 33, 33 * q + 0.01, colors[p.casting], q * 0.69);
    if (!p.casting) snow(x, p.y - 33, 13 * q, p.age * 3);
  }
  for (const b of bolts) {
    c.save();
    c.translate(round(b.x), round(b.y));
    if (b.burst) burst(c, b, glow);
    else {
      glow(0, 0, 28, colors[b.id], 0.8);
      if (b.id === 2) lightning(c, b);
      else {
        c.scale(b.dir, 1);
        projectile(c, b, clock);
      }
    }
    c.restore();
  }
  for (const m of foes) if (m.hp && m.mark) sigil(c, m, clock);
}
