export const gold = '#e3c994';
const ivory = '#fff4da';
export const slots = [
  ['slash', 'J'],
  ['ice', 'K'],
  ['dash', 'L'],
  ['jump', 'Space'],
  ['storm', 'I'],
];
export function tint(c, y, h, colors) {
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
export function line(c, a, b, y, color) {
  c.strokeStyle = color;
  c.lineWidth = 0.65;
  c.beginPath();
  c.moveTo(a, y);
  c.lineTo(b, y);
  c.stroke();
}
export function text(c, s, x, y, n, col = ivory, align = 'left', style = '') {
  c.textAlign = align;
  c.font = style + ' ' + n + 'px Georgia, "Songti SC", serif';
  c.fillStyle = col;
  c.shadowColor = '#000';
  c.shadowOffsetY = 1;
  c.shadowBlur = 2;
  c.fillText(s, x, y);
  c.shadowBlur = c.shadowOffsetY = 0;
}

const values = ['level', 'xp', 'nextXp', 'hp', 'maxHp', 'sp', 'magic', 'dodge'];

export function statusPanel(art) {
  const canvas = document.getElementById('rail');
  const b = canvas.getContext('2d');
  const touch = matchMedia('(pointer:coarse),(max-width:760px)');
  const arrow = new Path2D('M5 0L-4 -5L-2 0L-4 5Z');
  const shown = {};

  function paint() {
    const p = shown;
    const { kills, total, dir, active } = p;
    const compact = touch.matches;
    const patina = compact ? art.compact : art.bar;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.drawImage(patina, 0, 0, canvas.width, canvas.height);
    b.setTransform(2, 0, 0, 2, 0, 0);
    const x = compact ? 125 : 78;
    if (!compact) text(b, 'Yuki', x, 28, 18, ivory, 'left', 'italic bold');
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
      if ((i === 4 && p.sp >= 100) || i === active) {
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
      b.fill(arrow);
      b.restore();
    }
    line(b, 746, 839, 34, '#938059');
  }
  touch.addEventListener('change', paint);

  // The rail has its own canvas. Preserve the full cooldown values for the smooth overlay.
  return (p, kills, total, dir) => {
    const action = p.action === 'rise' || p.action === 'thrust' ? 'slash' : p.action;
    const active = slots.findIndex(([kind]) => kind === action);
    if (
      shown.kills === kills &&
      shown.total === total &&
      shown.dir === dir &&
      shown.active === active &&
      values.every((key) => shown[key] === p[key])
    )
      return;

    for (const key of values) shown[key] = p[key];
    Object.assign(shown, { kills, total, dir, active });
    paint();
  };
}
