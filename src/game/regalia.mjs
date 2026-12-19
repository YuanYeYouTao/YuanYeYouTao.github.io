import { articulated } from './boss-rig.mjs';
export const revealTime = 0.84,
  staggerTime = 1.37;
const colors = {
  wick: '#cbe3ff',
  whistler: '#70edda',
  warden: '#d0ecff',
  avalanche: '#49d8ff',
  gale: '#ef7b82',
  captain: '#8dfbff',
};
const armor = '#1b1522';
function shape(c, points, fill, edge) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.stroke();
  }
}

// Fit greaves to the source cel before computing its walk cycle, so the
// metal moves around the same hip and knee pivots as the original bones.
const guards = new WeakMap();
export function greaves(image, raised) {
  if (guards.has(image)) return guards.get(image);
  const cut = document.createElement('canvas');
  cut.width = image.width;
  cut.height = image.height;
  const g = cut.getContext('2d');
  g.drawImage(image, 0, 0);
  g.lineCap = 'round';
  const legs = raised
    ? [
        [55, 143, 50, 197, 36, 253, 28, 270],
        [91, 143, 100, 197, 89, 254, 104, 270],
      ]
    : [
        [73, 123, 68, 176, 56, 237, 49, 252],
        [111, 122, 122, 176, 128, 235, 144, 248],
      ];
  for (const [x, y, k, h, a, b, u, v] of legs) {
    line(g, x, y, k, h, '#140f1d', 23);
    line(g, x, y, k, h, '#382938', 19);
    line(g, x - 5, y, k - 5, h, '#695462', 5);
    line(g, a, b, u, v, '#191624', 14);
    line(g, a - 2, b, u, v - 4, '#7c6b61', 6);
    for (const [dx, width, tint] of [
      [0, 20, '#120d17'],
      [0, 16, '#524856'],
      [-3, 9, '#747482'],
      [-4, 3, '#cbc9c2'],
    ]) {
      line(g, k + dx, h, a + dx, b, tint, width);
    }
    for (const p of [0, 0.13, 0.87]) {
      const j = k + (a - k) * p,
        d = h + (b - h) * p;
      line(g, j - 9, d, j + 9, d, '#301f25', 6);
      line(g, j - 9, d - 1, j + 9, d - 1, '#c29551', 3);
    }
  }
  guards.set(image, cut);
  return cut;
}

// The tower patrol is already at the first gate, before the other shores
// download. The two sword poses carry their armour at different heights.
export function armorPlate(c, art, m, raised, wind) {
  c.save();
  c.imageSmoothingEnabled = false;
  c.shadowBlur = 0;
  const bow = m.role === 'bow';
  c.translate(raised ? 1 : 4, raised ? -93 : -104);
  c.fillStyle = '#322337';
  c.fillRect(-6, 3, 12, 13);
  c.drawImage(art.gear, bow ? 32 : m.role === 'levy' ? 96 : 192, 32, 32, 32, -22, 5, 43, 47);
  c.drawImage(art.gear, 0, 64, 32, 32, -12, -14, 23, 25);
  c.fillStyle = '#201620';
  c.fillRect(-9, 1, 12, 4);
  c.fillStyle = '#cfedf9';
  c.fillRect(-7, 2, 4, 1);
  if (bow) {
    c.translate(-16, 27);
    c.drawImage(art.props, 295, 215, 80, 18, -19, -4, 38, 8);
    c.strokeStyle = '#a26438';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-4, -18);
    c.quadraticCurveTo(-25, 0, -4, 18);
    c.stroke();
    line(c, -4, -18, 8 + wind * 6, 0, '#efe4be');
    line(c, -4, 18, 8 + wind * 6, 0, '#efe4be');
  } else c.drawImage(art.gear, 224, 96, 32, 32, -25, 20, 27, 35);
  c.restore();
}

const tau = Math.PI * 2;
function line(c, x, y, u, v, color, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}

function wreck(c, art, m, t, wind, swing) {
  // The ghost at the tiller is part of the hull. Broken sail, loose anchor
  // and the mass of bones respond separately to the boat's roll.
  const wave = Math.sin(t * 2.8);
  c.rotate(0.032 * wave + 0.066 * wind);
  // The mast leans behind the wreck as the wind changes direction.
  c.save();
  c.translate(0, -122);
  c.rotate(0.045 * wave - 0.135);
  c.drawImage(art.props, 196, 122, 90, 118, -85, -119, 174, 176);
  c.restore();
  c.save();
  c.translate(-82, -135);
  // A half-second pause in the starboard chain exposes the prow.
  const chain = m.breach ? m.clock - m.age : m.clock;
  c.rotate(0.3 * Math.sin(chain * 2.8) + 0.7 * wind - 1.15 * Math.sin(swing * Math.PI));
  c.drawImage(art.props, 305, 123, 8, 85, -4, 0, 8, 92);
  c.drawImage(art.anchor, -30, 81, 60, 67);
  c.restore();
  c.drawImage(art.wreck, -111, -151, 222, 152);
  const rise = 12 * wind + 4 * wave;
  c.drawImage(art.hulk, -84, -168 - rise, 168, 121);
  c.fillStyle = '#a2ffff';
  c.shadowBlur = 7;
  c.shadowColor = '#1adedd';
  for (const i of [-1, 1]) c.fillRect(i * 6 - 2, -144 - rise, 4, 4);
  c.shadowBlur = 0;
  for (let i = -82; i < 83; i += 3) {
    const x = i + Math.round(wave * 5),
      crest = Math.round(4 * Math.sin(t * 4 + i * 0.127) + Math.sin(i * 7.6) * 2);
    c.fillStyle = '#133558';
    c.fillRect(x - 1, crest - 2, 5, 6);
    c.fillStyle = i % 2 ? '#369dbe' : '#2d7998';
    c.fillRect(x, crest - 4, 3, 6);
    c.fillStyle = i % 3 ? '#bdefff' : '#6dcfdc';
    c.fillRect(x - 1, crest - 5, 3, 2);
    if (i % 4 === 0) c.fillRect(x, crest - 8 + (i % 5), 2, 2);
  }
}

function backdrop(c, m, art, color, t, wind) {
  const h = m.h;
  c.save();
  c.globalAlpha *= 0.32 + 0.4 * wind;
  if (m.role === 'wick') {
    for (let i = -4; i <= 4; i++)
      line(c, 0, -h * 0.56, 126 * Math.sin(i * 0.48), -h * 0.56 - 143 * Math.cos(i * 0.48), '#daedff');
    for (let n = 0; n < 3; n++) {
      c.beginPath();
      for (let i = -4; i <= 4; i++) {
        const x = i * 0.48,
          dx = 68 + 35 * n;
        c.lineTo(dx * Math.sin(x), -h * 0.56 - dx * Math.cos(x));
      }
      c.stroke();
    }
  }
  if (m.role === 'whistler') {
    c.strokeStyle = color;
    c.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const r = 32 + ((t * 36 + i * 18) % 72);
      c.beginPath();
      c.ellipse(0, -h * 0.78, r, r * 0.44, 0, 0, tau);
      c.stroke();
    }
  }
  if (m.role === 'gale' || m.role === 'whistler') {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(-38, -h * 0.54);
      c.rotate(-0.33 - 0.1 * Math.sin(t * 3 + side));
      c.drawImage(art.props, 303, 121, 10, 84, -5, -155, 10, 162);
      c.restore();
    }
  }
  c.restore();
}

function spark(c, x, y, color, r, t) {
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, r);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.23, color);
  glow.addColorStop(1, color + '00');
  c.fillStyle = glow;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = '#faffff';
  c.fillRect(-2, -3, 4, 6);
  for (let k = 0; k < 6; k++) {
    const s = (t * 1.38 + k * 0.31) % 1;
    c.globalAlpha = (1 - s) * 0.92;
    c.fillRect(Math.round(Math.sin(k * 4 + t * 3) * r * 0.54), -Math.round(s * r * 1.47), 2, 2 + (k % 3));
  }
  c.restore();
}

function crest(c, m, art, t) {
  const open = m.state === 'tell' && m.core;
  const broken = m.state === 'stagger';
  const pulse = 2 * Math.sin(t * 6);
  c.save();
  if (m.role === 'wick') {
    c.drawImage(art.gear, 224, 64, 32, 32, -16, -105, 32, 32);
    spark(c, 0, -89, '#93c8ff', (open ? 29 : 12) + pulse, t);
    if (open) for (let i = 0; i < m.core; i++) line(c, 0, -89, i ? -66 : 66, -219, '#f7fcff');
  } else if (m.role === 'whistler') {
    const lit = open || m.state === 'recover' || broken;
    c.drawImage(art.props, lit ? 131 : 35, 4, 26, 41, -12, -126, 24, 37);
    spark(c, 0, -106, '#53fccc', (lit ? 42 : 17) + pulse, t);
    if (lit) {
      c.globalAlpha = 0.56 + 0.22 * Math.sin(t * 6);
      c.drawImage(art.villagers, 0, 76, 48, 76, -17, -143, 34, 54);
    }
  } else if (m.role === 'warden') {
    if (!m.breach) c.drawImage(art.gear, 224, 96, 32, 32, 0, -155, 40, 47);
    else {
      for (let i = 0; i < 3; i++) {
        const k = (i * 0.33 + t * 1.4) % 1;
        c.globalAlpha = 1 - k;
        c.drawImage(art.gear, 160, 64, 32, 32, 10, -158 - 18 * k, 22, 38);
      }
      c.globalAlpha = 1;
    }
    spark(c, 20, -134, '#b2eaff', (m.breach ? 31 : 12) + pulse, t);
  } else if (m.role === 'avalanche') {
    for (const i of [-1, 1]) {
      c.save();
      c.translate(i * 47, -153);
      c.rotate(i * 0.48);
      const intact = m.valves === 2 || (m.valves && i < 0);
      if (intact) {
        c.drawImage(art.props, 138, 39, 13, 59, -8, -52, 16, 68);
        c.drawImage(art.props, 136, 77, 16, 23, -11, -11, 22, 30);
        c.drawImage(art.props, 136, 77, 16, 23, -11, -45, 22, 14);
        c.drawImage(art.gear, 160, 64, 32, 32, -14, -67, 28, 36);
        spark(c, 0, -42, '#53c6ff', open ? 20 : 10, t);
      } else {
        c.drawImage(art.props, 136, 77, 16, 23, -10, -6, 20, 24);
        if (m.flash) spark(c, 0, -11, '#c3ebff', 17, t);
      }
      c.restore();
    }
  } else if (m.role === 'gale') {
    for (const [x, y, tint] of [
      [-72, -97, '#ff3414'],
      [-20, -114, '#ebfaff'],
      [38, -97, '#bd62ff'],
    ]) {
      const lit = !m.breach && !(open === 1 && x < -40);
      if (lit) spark(c, x, y, tint, (open ? 26 : 12) + pulse, t);
      else if (m.breach > 9.48) spark(c, x, y, '#f7cc71', 32, t);
    }
  } else if (m.role === 'captain') {
    c.drawImage(art.gear, 256, 64, 32, 32, -94, -85, 33, 33);
    spark(c, -78, -69, '#cdedff', (m.breach ? 42 : 14) + pulse, t);
    if (m.breach) {
      c.globalCompositeOperation = 'lighter';
      c.drawImage(art.gear, 160, 96, 32, 32, -99, -89, 41, 41);
    }
  }
  // Two seals on the casting limb, lost in the order the sword hits land.
  if (open) {
    for (let i = 0; i < 2; i++) {
      c.globalAlpha = i < open ? 1 : 0.2;
      c.drawImage(art.gear, 96, 64, 32, 32, -18 + i * 19, -m.h - 37, 17, 17);
    }
  }
  c.restore();
}

// Compose the moving pieces at native resolution before applying the glow.
// The same plate is reused for the whole campaign, including hit flashes.
let stage;
function plate(m, art, t, wind, swing) {
  if (!stage) {
    const tile = document.createElement('canvas');
    tile.width = 472;
    tile.height = 284;
    stage = tile.getContext('2d');
    stage.imageSmoothingEnabled = false;
  }
  stage.clearRect(0, 0, 472, 284);
  stage.save();
  stage.translate(236, 250);
  if (m.role === 'captain') wreck(stage, art, m, t, wind, swing);
  else articulated(stage, m, art[m.kind], wind, swing);
  stage.restore();
  return stage.canvas;
}

export function sovereign(c, m, art, t, wind, swing, fade) {
  const color = colors[m.role];
  const reveal = m.state === 'reveal',
    broken = m.state === 'stagger';
  const intro = reveal ? Math.min(1, m.age / revealTime) : 1;
  const drop = broken ? Math.min(1, m.age * 6, (staggerTime - m.age) * 4) : 0;
  const impact = Math.sin(Math.PI * swing);
  const walk = m.state === 'hunt' ? Math.abs(Math.sin(m.walked * 0.124)) : 0;
  c.save();
  c.imageSmoothingEnabled = false;
  if (reveal || fade) {
    const k = fade || intro;
    c.globalAlpha = 1 - k;
    for (let j = 0; j < 4; j++) {
      c.strokeStyle = j % 2 ? color : '#fff3ce';
      c.lineWidth = 4 - j;
      c.beginPath();
      c.ellipse(0, -6, 18 + k * (230 - j * 30), 4 + k * (30 - j * 3), 0, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 44; i++) {
      const x = Math.sin(i * 17.39) * (25 + k * 140),
        y = -k * (125 + (i % 9) * 20);
      c.fillStyle = i % 3 ? color : '#fff5d1';
      if (fade && m.role === 'wick') c.fillRect(x, y, 5, 5);
      else c.fillRect(x, y, 2, 7 + (i % 4) * 4);
    }
    c.globalAlpha = 1 - fade;
  }
  const height =
    1 +
    0.012 * Math.sin(m.clock * 3.6) -
    0.09 * wind +
    0.04 * impact -
    0.28 * drop -
    0.17 * (1 - intro) -
    0.53 * fade;
  c.translate(0, -Math.round(walk * 5));
  c.rotate(0.068 * wind - 0.13 * impact - 0.19 * drop + 0.12 * fade);
  c.scale(1 / Math.sqrt(height), height);
  backdrop(c, m, art, color, t, wind);
  if (m.phase > 1 || reveal) {
    for (let i = 0; i < 9; i++) {
      const q = (i * 0.414 + t * 0.53) % 1;
      c.fillStyle = i % 2 ? color : '#ffefb8';
      c.fillRect(112 * Math.sin(i * 2.178), -m.h * q, 3, 8);
    }
  }
  if (m.ice || wind || broken || m.phase > 1) {
    c.shadowBlur = wind ? 12 : 6;
    c.shadowColor = m.ice || broken ? '#66d6ff' : m.core ? '#ffe393' : color;
  }
  const sprite = plate(m, art, t, wind, swing);
  c.drawImage(sprite, -236, -250);
  c.shadowBlur = 0;

  if (m.flash || m.ice) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = m.flash ? (0.68 * m.flash) / 0.105 : 0.37;
    c.drawImage(sprite, -236, -250);
    c.restore();
  }
  if (!fade) crest(c, m, art, t);
  c.restore();
  if (fade) return;
  if (broken) {
    c.save();
    c.shadowColor = '#5ce2fa';
    c.shadowBlur = 5;
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + m.age * 6;
      const x = 43 * Math.cos(a),
        y = -m.h * (1 - 0.2 * drop) + 8 * Math.sin(a);
      shape(
        c,
        [x - 6, y, x - 2, y - 2, x, y - 8, x + 2, y - 2, x + 6, y, x + 2, y + 2, x, y + 8, x - 2, y + 2],
        '#e3ffff',
        '#26c8e9'
      );
    }
    c.restore();
  }
  if (swing && !m.casting) {
    c.save();
    c.globalAlpha = impact * 0.8;
    c.shadowColor = color;
    c.shadowBlur = 6;
    c.lineWidth = 3;
    for (let j = 0; j < 3; j++) {
      c.strokeStyle = j === 0 ? '#fefae0' : color;
      const a = 4.19 - 2.46 * swing;
      c.beginPath();
      c.ellipse(0, -m.h * 0.42, m.edge - j * 7, m.h * 0.42 - j * 8, 0, a, a + 1.38);
      c.stroke();
    }
    c.restore();
  }
  const width = m.w + 44,
    y = -m.h - 12;
  if (m.state !== 'idle') {
    c.fillStyle = '#120e1e';
    c.fillRect(-width / 2 - 2, y - 2, width + 4, 7);
    if (m.breach) {
      c.fillStyle = '#f8f0d3';
      c.fillRect(-width / 2, y + 6, (width * m.breach) / (m.role === 'captain' ? 0.5 : 10), 2);
    }
    c.fillStyle = broken ? '#86f8ff' : m.phase > 1 ? '#ff7650' : color;
    c.fillRect(-width / 2, y, Math.ceil((width * m.hp) / m.maxHp), 3);
    for (let i = 1; i < m.scripts.length; i++) {
      c.fillStyle = '#fff5cd';
      c.fillRect(-width / 2 + width / 2 ** i - 1, y - 2, 2, 7);
    }
  }
  if (wind && !m.core) {
    c.fillStyle = '#fff2b9';
    c.fillRect(-2, y - 16, 4, 9);
    c.fillRect(-2, y - 5, 4, 3);
  }
}
export function mark(c, m, seconds) {
  // A hunt's gold mark stays above the target even before it notices Yuki.
  c.save();
  c.translate(0, -m.h - 28 + Math.round(Math.sin(seconds * 4) * 2));
  c.fillStyle = c.shadowColor = '#fbcf62';
  c.shadowBlur = 5;
  shape(c, [-10, -5, -4, -1, 0, -8, 4, -1, 10, -5, 7, 4, -7, 4], '#ffdd81', armor);
  c.fillRect(-6, 5, 12, 2);
  c.fillStyle = '#a05721';
  c.fillRect(-1, -2, 3, 4);
  c.restore();
}
