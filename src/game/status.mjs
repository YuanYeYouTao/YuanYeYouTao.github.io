import { pigment } from './pigment.mjs';
import { icon } from './skill-icons.mjs';
const ta = Math.PI * 2,
  gold = '#e3c994',
  ivory = '#fff4da';
function tint(c, y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function strip(c, x, y, w, h, t, palette) {
  c.fillStyle = '#05050b';
  c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  c.strokeStyle = '#8c7a57';
  c.lineWidth = 0.7;
  c.strokeRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = tint(c, y, h, ['#10111a', '#272a39']);
  c.fillRect(x, y, w, h);
  c.fillStyle = tint(c, y, h, palette);
  c.fillRect(x, y, w * t, h);
  if (t > 0.02) {
    c.fillStyle = '#fff7cc9e';
    c.fillRect(x + w * t - 1, y, 1, h);
  }
}
function line(c, a, b, y, color) {
  c.strokeStyle = color;
  c.lineWidth = 0.65;
  c.beginPath();
  c.moveTo(a, y);
  c.lineTo(b, y);
  c.stroke();
}
function text(c, s, x, y, n, col = ivory, align = 'left', style = '') {
  c.textAlign = align;
  c.font = style + ' ' + n + 'px Georgia, "Songti SC", serif';
  c.fillStyle = col;
  c.shadowColor = '#000';
  c.shadowOffsetY = 1;
  c.shadowBlur = 2;
  c.fillText(s, x, y);
  c.shadowBlur = c.shadowOffsetY = 0;
}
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
const slots = [
  ['slash', 'J', '剑击'],
  ['ice', 'K', '冰枪'],
  ['dash', 'L', '闪避'],
  ['jump', 'Space', '跳'],
  ['storm', 'I', '雪华'],
];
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
export function statusPanel(img) {
  const canvas = document.getElementById('rail'),
    b = canvas.getContext('2d');
  const touch = matchMedia('(pointer:coarse),(max-width:760px)');
  let patina;
  const base = document.createElement('canvas');
  base.width = canvas.width;
  base.height = canvas.height;
  function foundation() {
    const c = base.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    engraving(c);
    if (!touch.matches) portrait(c, img);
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
    patina = pigment(base, 0.49, 14);
  }
  foundation();
  touch.addEventListener('change', foundation);
  return (p, kills, total, dir, t) => {
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.drawImage(patina, 0, 0, canvas.width, canvas.height);
    b.setTransform(2, 0, 0, 2, 0, 0);
    const x = touch.matches ? 125 : 78;
    if (!touch.matches) text(b, 'Yuki', x, 28, 18, ivory, 'left', 'italic bold');
    text(b, 'Lv.', 135, 28, 12, gold);
    text(b, p.level, 157, 29, 21, ivory);
    strip(b, x + 1, 38, 184 - x, 5, p.xp / p.nextXp, ['#f7efac', '#c3bf51', '#5c752b']);
    text(b, 'EXP', x, 60, 9.5, gold);
    text(b, p.xp + ' / ' + p.nextXp, 186, 60, 10.5, ivory, 'right');
    text(b, 'HP', 214, 28, 13, gold);
    text(b, p.hp + ' / ' + p.maxHp, 319, 29, 22, ivory, 'center');
    strip(b, 215, 35, 190, 10, p.hp / p.maxHp, ['#f9c6bc', '#d56756', '#b13c35', '#652329']);
    text(b, 'SP', 214, 64, 11, gold);
    strip(b, 239, 56, 116, 6, p.sp / 100, ['#f8ffff', '#79c8ed', '#3c6cad', '#283e69']);
    text(b, p.sp + ' / 100', 407, 63, 10, ivory, 'right');
    const ratio = [0, p.magic / 2, p.dodge / 0.77, 0, 1 - p.sp / 100];
    ratio.forEach((r, i) => {
      const ix = 433 + 59 * i;
      if (r > 0) {
        b.fillStyle = '#050711b3';
        b.fillRect(ix + 1, 10, 52, 39 * r);
        if (i !== 4) text(b, ((i === 1 ? 2 : 0.77) * r).toFixed(1), ix + 27, 37, 15, '#fff', 'center', 'bold');
      }
      if (
        (i === 4 && p.sp >= 100) ||
        p.action === slots[i][0] ||
        (i === 0 && (p.action === 'rise' || p.action === 'thrust'))
      ) {
        b.strokeStyle = '#ffda8c';
        b.shadowBlur = 6;
        b.shadowColor = '#e3b167';
        b.lineWidth = 1.2;
        b.strokeRect(ix, 9, 54, 58);
        b.shadowBlur = 0;
      }
    });
    text(b, document.documentElement.lang === 'en' ? 'Foes' : '討伐', 748, 28, 12, gold);
    text(b, kills + ' / ' + total, 815, 28, 14, ivory, 'right');
    if (dir) {
      b.save();
      b.translate(830, 23);
      b.scale(dir, 1);
      b.fillStyle = '#e9ce8f';
      b.fill(new Path2D('M5 0L-4 -5L-2 0L-4 5Z'));
      b.restore();
    }
    line(b, 746, 839, 34, '#938059');
  };
}
