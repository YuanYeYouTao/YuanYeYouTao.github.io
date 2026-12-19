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

const hpColors = ['#f9c6bc', '#d56756', '#b13c35', '#652329'];
const spColors = ['#f8ffff', '#79c8ed', '#3c6cad', '#283e69'];
const xpColors = ['#f7efac', '#c3bf51', '#5c752b'];
const vitals = ['level', 'xp', 'nextXp', 'hp', 'maxHp', 'sp'];
const values = [...vitals, 'magic', 'dodge'];

export function statusPanel(art, touch) {
  const canvas = document.getElementById('rail');
  const b = canvas.getContext('2d');
  const arrow = new Path2D('M5 0L-4 -5L-2 0L-4 5Z');
  const shown = {};

  const buttons = [...document.querySelectorAll('#skills button')];
  const [, ice, dash, , storm] = buttons;

  function paintTouch(p) {
    const { kills, total, dir } = p;
    // The face, health and the next enemy stay visible above the player's thumbs.
    b.clearRect(0, 0, 240, 58);
    b.drawImage(art.bar, 11, 8, 58, 58, 0, 0, 58, 58);
    text(b, 'Lv.' + p.level, 63, 17, 14, gold, 'left', 'bold');
    text(b, p.hp + ' / ' + p.maxHp, 148, 17, 15, ivory, 'center', 'bold');
    text(b, kills + '/' + total, 220, 17, 13, gold, 'right');
    if (dir) {
      b.save();
      b.translate(230, 12);
      b.scale(dir, 1);
      b.fillStyle = gold;
      b.fill(arrow);
      b.restore();
    }
    strip(b, 64, 23, 167, 8, p.hp / p.maxHp, hpColors);
    strip(b, 64, 36, 123, 5, p.sp / 100, spColors);
    text(b, 'SP ' + p.sp, 233, 43, 11, '#b8ebff', 'right');
    strip(b, 64, 48, 167, 3, p.xp / p.nextXp, xpColors);
  }

  function layout() {
    canvas.width = touch.matches ? 480 : 1708;
    canvas.height = touch.matches ? 116 : 152;
    if (touch.matches) {
      storm.classList.toggle('ready', shown.sp >= 100);
      buttons.forEach((button, i) => {
        const tile = button.querySelector('canvas');
        tile.getContext('2d').drawImage(art.controls, i * 64, 0, 64, 64, 0, 0, 64, 64);
      });
    }
    if (shown.level) paint();
  }

  function paint() {
    const p = shown;
    const { kills, total, dir, active } = p;
    b.setTransform(2, 0, 0, 2, 0, 0);
    if (touch.matches) {
      paintTouch(p);
      return;
    }
    b.drawImage(art.bar, 0, 0, 854, 76);
    text(b, 'Yuki', 78, 28, 18, ivory, 'left', 'italic bold');
    text(b, 'Lv.', 135, 28, 12, gold);
    text(b, p.level, 157, 29, 21, ivory);
    strip(b, 79, 38, 106, 5, p.xp / p.nextXp, xpColors);
    text(b, 'EXP', 78, 60, 9.5, gold);
    text(b, p.xp + ' / ' + p.nextXp, 186, 60, 10.5, ivory, 'right');
    text(b, 'HP', 214, 28, 13, gold);
    text(b, p.hp + ' / ' + p.maxHp, 319, 29, 22, ivory, 'center');
    strip(b, 215, 35, 190, 10, p.hp / p.maxHp, hpColors);
    text(b, 'SP', 214, 64, 11, gold);
    strip(b, 239, 56, 116, 6, p.sp / 100, spColors);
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
  layout();
  touch.addEventListener('change', layout);

  // Don't redraw the mobile HUD on each cooldown tick. Use the buttons themselves.
  function cooldown(button, remaining) {
    const label = remaining > 0 ? (Math.ceil(remaining * 10) / 10).toFixed(1) : '';
    if (button.dataset.cooldown !== label) button.dataset.cooldown = label;
  }
  return (p, kills, total, dir) => {
    if (touch.matches) {
      cooldown(ice, p.magic);
      cooldown(dash, p.dodge);
      if (shown.sp !== p.sp) storm.classList.toggle('ready', p.sp >= 100);
    }
    const action = p.action === 'rise' || p.action === 'thrust' ? 'slash' : p.action;
    const active = touch.matches ? -1 : slots.findIndex(([kind]) => kind === action);
    if (
      shown.kills === kills &&
      shown.total === total &&
      shown.dir === dir &&
      shown.active === active &&
      (touch.matches ? vitals : values).every((key) => shown[key] === p[key])
    )
      return;

    for (const key of values) shown[key] = p[key];
    Object.assign(shown, { kills, total, dir, active });
    paint();
  };
}
