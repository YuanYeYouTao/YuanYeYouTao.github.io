import { pigment } from './pigment.mjs';
import { icon } from './skill-icons.mjs';
import { line, spellSlots, tint } from '../../src/game/status.mjs';

const ta = Math.PI * 2;
// Draw in final pixel units. The same little brass fitting turns at all four corners.
const fitting = [
  '34433322211111111112221111',
  '434431111121111111111111',
  '343332....1121...1221',
  '33342321...342122332',
  '332344231.24434321',
  '312234322..13321',
  '21.22334.121.11',
  '21..134.34421',
  '21..1222433321',
  '21...1.13312321',
  '112...11.21.121',
  '111321.12..1',
  '11.242.1321',
  '11.1431..21',
  '11.13321',
  '11..121',
  '11..11',
  '111.1',
  '12..1',
  '11',
];
function flourish(c, x, y, dx, dy) {
  const brass = ['', '#4e3716', '#947036', '#c4a563', '#ffe6a1'];
  c.save();
  c.translate(x, y);
  c.scale(dx, dy);
  for (let row = 0; row < fitting.length; row++) {
    for (let col = 0; col < fitting[row].length; col++) {
      const code = fitting[row][col];
      if (code === '.') continue;
      c.fillStyle = brass[code];
      c.fillRect(col, row, 1, 1);
    }
  }
  c.restore();
}
function engraving(c) {
  // Light catches the metal in the lower half of the lacquered backing.
  const ground = c.createLinearGradient(0, 0, 854, 0);
  for (const [position, tone] of [
    [0, '#090d25'],
    [0.27, '#050519'],
    [0.53, '#0c0713'],
    [0.82, '#08070c'],
    [1, '#1b120b'],
  ])
    ground.addColorStop(position, tone);
  c.fillStyle = ground;
  c.fillRect(0, 0, 854, 76);
  c.fillStyle = tint(c, 0, 76, ['#06050d00', '#02040a4c', '#44324572']);
  c.fillRect(0, 0, 854, 76);
  // Alternating fern fronds are engraved at the bottom of the panel.
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate(30 + 54 * i, 73);
    for (const sign of [1, -1]) {
      c.save();
      c.scale(sign, 1);
      c.fillStyle = '#9d87652b';
      c.fill(
        new Path2D(
          'M0 0Q2 -8 17 -13Q25 -16 25 -24Q26 -18 21 -14Q15 -11 12 -9Q6 -6 0 0M6 -6Q11 -12 4 -18Q12 -19 11 -10M10 -7Q18 -12 23 -7Q15 -8 10 -7M19 -14Q19 -19 15 -22Q20 -22 19 -14M22 -14Q25 -20 29 -17Q25 -16 22 -14'
        )
      );
      c.strokeStyle = '#c3ad9040';
      c.lineWidth = 0.8;
      c.stroke(
        new Path2D('M2 0Q15 -7 16 -17Q16 -27 9 -26Q2 -25 6 -22Q8 -20 9 -22 M8 0Q16 -5 22 -4Q27 -3 24 -1')
      );
      c.restore();
    }
    c.restore();
  }
  let seed = 56;
  for (let j = 0; j < 4600; j++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    c.fillStyle = j % 2 ? '#96869310' : '#00000023';
    c.fillRect(seed % 854, (seed >>> 12) % 76, 1 + (j % 3), 1);
  }
  for (const [y, color] of [
    [0, '#18110d'],
    [1, '#d9c280'],
    [2, '#4b341d'],
    [3, '#8d7038'],
    [72, '#785b2a'],
    [73, '#281e12'],
    [74, '#af9358'],
    [75, '#21150c'],
  ]) {
    c.fillStyle = color;
    c.fillRect(1, y, 852, 1);
  }
  for (const x of [1, 852]) {
    c.fillStyle = '#b4995c';
    c.fillRect(x, 1, 1, 74);
    c.fillStyle = '#7d6334';
    c.fillRect(x === 1 ? 3 : 850, 3, 1, 70);
  }
  for (const x of [3, 851]) for (const y of [3, 73]) flourish(c, x, y, x === 3 ? 1 : -1, y === 3 ? 1 : -1);
  for (const x of [199, 420, 735]) {
    c.fillStyle = tint(c, 4, 68, ['#826a36', '#413022', '#1a1721', '#51422b', '#84683b']);
    c.fillRect(x, 4, 1, 68);
    for (const sign of [1, -1]) {
      c.save();
      c.translate(x, sign === 1 ? 4 : 72);
      c.scale(1, sign);
      for (const [dy, w, color] of [
        [0, 19, '#775426'],
        [1, 13, '#aa8c4e'],
        [2, 7, '#6d5328'],
        [3, 3, '#ceaf65'],
        [5, 3, '#977339'],
        [6, 5, '#dfc285'],
        [7, 3, '#81552a'],
        [8, 1, '#a88949'],
      ]) {
        c.fillStyle = color;
        c.fillRect((1 - w) / 2, dy, w, 1);
      }
      c.restore();
    }
  }
}
function portrait(c, img) {
  c.save();
  c.translate(41, 38);
  for (const [r, col] of [
    [29, '#080e1b'],
    [28, tint(c, -27, 55, ['#ab8b49', '#dec074', '#795322'])],
    [26.8, '#252934'],
    [25, '#615239'],
  ]) {
    c.beginPath();
    c.arc(0, 0, r, 0, ta);
    c.fillStyle = col;
    c.fill();
  }
  c.beginPath();
  c.arc(0, 0, 24.4, 0, ta);
  c.clip();
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 384, 128, 128, 128, -24.5, -24.5, 49, 49);
  c.restore();
}

export function buildControls() {
  const sheet = document.createElement('canvas');
  const icons = ['slash', 'dash', 'jump'];
  sheet.width = 64 * icons.length;
  sheet.height = 64;
  const c = sheet.getContext('2d');
  icons.forEach((kind, i) => icon(c, kind, i * 64 + 32, 32, 62));
  return pigment(sheet, 1, 12);
}

export function buildPanel(img) {
  const base = document.createElement('canvas');
  base.width = 854 * 2;
  base.height = 76 * 2;
  const c = base.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  engraving(c);
  portrait(c, img);
  for (const x of spellSlots) {
    c.fillStyle = tint(c, 9, 58, ['#6e603f', '#3c3532', '#211d21', '#674e30']);
    c.fillRect(x, 9, 54, 58);
    c.fillStyle = '#080b12';
    c.fillRect(x + 1, 10, 52, 56);
    c.fillStyle = tint(c, 11, 53, ['#05050b', '#10111c', '#0a0b11']);
    c.fillRect(x + 2, 11, 50, 54);
    line(c, x + 5, x + 49, 49, '#92795394');
  }
  return pigment(base, 0.5, 10);
}
