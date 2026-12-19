import { pigment } from './pigment.mjs';
import { icon } from './skill-icons.mjs';
import { gold, line, slots, text, tint } from '../../src/game/status.mjs';

const ta = Math.PI * 2;
function flourish(c, x, y, dx, dy) {
  c.save();
  c.translate(x, y);
  c.scale(dx, dy);
  const gold = tint(c, 0, 22, ['#785933', '#fbe8b2', '#ab8248', '#695132']);
  c.strokeStyle = gold;
  c.fillStyle = gold;
  c.lineWidth = 0.85;
  c.stroke(new Path2D('M0 22 V5 Q0 0 6 0 H35 M1 13 Q3 4 15 1 M8 7 Q9 12 4 12 C0 12 4 1 11 3 C21 7 24 1 27 1'));
  c.fill(new Path2D('M2 19Q1 12 6 12Q3 14 2 19M14 3Q17 10 23 6Q17 6 14 3M8 3L12 8L10 11L7 7Z'));
  c.restore();
}
function engraving(c) {
  c.fillStyle = tint(c, 0, 76, ['#242641', '#101629', '#0b101d', '#171628']);
  c.fillRect(0, 0, 854, 76);
  let r = 56;
  const rand = () => ((r = (Math.imul(1664525, r) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let j = 0; j < 7600; j++) {
    c.fillStyle = j % 2 ? '#aaaadb0b' : '#00000014';
    c.fillRect(rand() * 854, rand() * 76, rand() * 4, 0.5 + rand() * 1.05);
  }
  c.save();
  for (let j = 0; j < 26; j++) {
    c.save();
    c.translate(14 + 36 * j, 74);
    c.rotate(-0.3);
    c.strokeStyle = '#acadcd13';
    c.lineWidth = 1.3;
    c.stroke(
      new Path2D(
        'M-22 3Q-10 -2 0 -18C10 -36 24 -29 19 -20C17 -16 11 -21 15 -23M-8 -8Q-17 -33 -5 -39C-2 -36 -2 -29 -7 -28 M-8 -26C-4 -19 -1 -15 1 -20'
      )
    );
    c.restore();
  }
  c.restore();
  for (const [y, col] of [
    [0, '#191413'],
    [1, '#e3c589'],
    [2, '#523c27'],
    [4, '#856834'],
    [72, '#765931'],
    [74, '#dec087'],
    [75, '#302623'],
  ])
    line(c, 1, 853, y, col);
  for (const x of [3, 851]) for (const y of [4, 72]) flourish(c, x, y, x === 3 ? 1 : -1, y === 4 ? 1 : -1);
  for (const x of [199, 420, 735]) {
    c.save();
    c.translate(x, 38);
    const border = tint(c, -36, 72, ['#c5a467', '#5d4729', '#382f26', '#83623c', '#ceb376']);
    c.strokeStyle = border;
    c.lineWidth = 0.84;
    c.beginPath();
    c.moveTo(0, -34);
    c.lineTo(0, 34);
    c.stroke();
    c.fillStyle = border;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(1, side);
      c.fill(new Path2D('M-9 33Q-1 33 0 21Q1 33 9 33L5 34L0 30L-5 34Z M-2 23L0 18L2 23L0 25Z'));
      c.restore();
    }
    c.restore();
  }
}
function crystal(c, x, y) {
  c.save();
  c.translate(x, y);
  c.shadowColor = '#50b9ff';
  c.shadowBlur = 8;
  for (let i = 0; i < 6; i++) {
    c.rotate(ta / 6);
    c.fillStyle = tint(c, -18, 17, ['#fbffff', '#8ae1ff', '#3672bf']);
    c.fill(new Path2D('M0 0L-2 -6L-7 -10L-2 -9L0 -18L2 -9L7 -10L2 -6Z'));
    c.strokeStyle = '#ffffffbd';
    c.lineWidth = 0.55;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -17);
    c.stroke();
  }
  c.restore();
}
function portrait(c, img) {
  c.save();
  c.translate(41, 38);
  for (const [r, col] of [
    [29, '#080e1b'],
    [28, tint(c, -27, 55, ['#d1ab68', '#fff9ca', '#9e7539'])],
    [26.8, '#252934'],
    [25, '#b79962'],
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
  c.drawImage(img, 99, 0, 770, 770, -24.5, -24.5, 49, 49);
  c.restore();
}

export function buildControls() {
  const sheet = document.createElement('canvas');
  sheet.width = 64 * slots.length;
  sheet.height = 64;
  const c = sheet.getContext('2d');
  slots.forEach(([kind], i) => {
    const x = i * 64 + 32;
    if (kind === 'storm') {
      c.save();
      c.translate(x, 32);
      c.scale(1.5, 1.5);
      crystal(c, 0, 0);
      c.restore();
    } else icon(c, kind, x, 32, 62);
  });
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
  slots.forEach(([kind, key], i) => {
    const x = 433 + 59 * i;
    c.fillStyle = tint(c, 9, 58, ['#987d48', '#645438', '#332e29', '#817253']);
    c.fillRect(x, 9, 54, 58);
    c.fillStyle = '#080b12';
    c.fillRect(x + 1, 10, 52, 56);
    c.fillStyle = tint(c, 11, 53, ['#0c101a', '#212639', '#101118']);
    c.fillRect(x + 2, 11, 50, 54);
    if (kind === 'storm') crystal(c, x + 27, 30);
    else icon(c, kind, x + 27, 30, 37);
    line(c, x + 5, x + 49, 49, '#92795394');
    text(c, key, x + 27, 61, key === 'Space' ? 11 : 12, gold, 'center');
  });
  return pigment(base, 0.49, 14);
}
