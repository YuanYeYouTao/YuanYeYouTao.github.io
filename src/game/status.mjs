import { artInfo, artDelay } from './arts.mjs';
export const gold = '#e0c67d';
const ivory = '#fff7e7';
export const spellSlots = [433, 492, 551, 610, 669];
export function spellAt(x, y, p) {
  if (y < 9 || y >= 67) return;
  const i = spellSlots.findIndex((left) => x >= left && x < left + 54);
  if (i >= 0) return i < 4 ? i : p.ultimate;
}
export function tint(c, y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function strip(c, x, y, w, h, t, palette) {
  c.fillStyle = '#05050b';
  c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  c.strokeStyle = '#877541';
  c.lineWidth = 0.7;
  c.strokeRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = tint(c, y, h, ['#020208', '#15141c']);
  c.fillRect(x, y, w, h);
  c.fillStyle = tint(c, y, h, palette);
  c.fillRect(x, y, Math.round(w * t), h);
  if (h >= 5) {
    c.fillStyle = '#21132473';
    c.fillRect(x, y, w, 1);
    c.fillRect(x, y + h - 1, w, 1);
    c.fillStyle = '#fff5d757';
    c.fillRect(x, y + 1, Math.round(w * t), 1);
  }
  if (t > 0.02) {
    c.fillStyle = '#fff7cc9e';
    c.fillRect(x + Math.round(w * t) - 1, y, 1, h);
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

const hpColors = ['#a7b8df', '#ede5fb', '#adbbe4', '#626e9c', '#333b64'];
const spColors = ['#ffdaa0', '#f7bb69', '#d97c39', '#86442b'];
const xpColors = ['#d6ecc8', '#8bb480', '#40683f'];
const values = ['level', 'xp', 'nextXp', 'hp', 'maxHp', 'sp', 'skill', 'ultimate'];

export function statusPanel(art, touch) {
  const canvas = document.getElementById('rail');
  const b = canvas.getContext('2d');
  const arrow = new Path2D('M5 0L-4 -5L-2 0L-4 5Z');
  const shown = { masks: [], tenths: [] };

  const [slash, ice, dash, jump, storm] = document.querySelectorAll('#skills button');

  const en = document.documentElement.lang === 'en';
  const labels = ['Ice', 'Fire', 'Bolt', 'Gale', 'Frost', 'Sun'].map((word, id) =>
    en ? word : artInfo(id, en).name
  );
  const hints = labels.map((_, id) => {
    const { name, desc } = artInfo(id, en);
    const key = id < 4 ? id + 1 : 'I';
    const follow =
      id < 4
        ? en
          ? 'Use a different spell or a slash within 2.4s for bonus damage and 8 SP.'
          : '2.4 秒内换招或挥剑引爆印记，追加伤害并回复 8 SP。'
        : en
          ? '100 SP · U to swap'
          : '100 SP · U 切换奥义';
    return key + ' · ' + name + '\n' + desc + '\n' + follow;
  });
  canvas.onpointermove = (e) => {
    if (touch.matches) return;
    const id = spellAt((e.offsetX * 854) / canvas.clientWidth, (e.offsetY * 76) / canvas.clientHeight, shown);
    canvas.style.cursor = id === undefined ? '' : 'pointer';
    canvas.title = hints[id] ?? '';
  };
  function setArt(button, id, ultimate) {
    const { name, desc } = artInfo(id, en);
    if (ultimate) paintTile(4, id);
    const hint = name + ' · ' + desc;
    const key = ultimate ? 'I' : 'K';
    const toggle = ultimate ? 'U' : 'Q';
    button.title = key + ' · ' + hint + ' (' + toggle + (en ? ' to swap' : ' 切换') + ')';
    button.setAttribute('aria-label', hint);
    button.querySelector('span').textContent = labels[id];
    const label = document.getElementById(ultimate ? 'ultimate-name' : 'skill-name');
    if (label) label.textContent = name;
    const context = button.querySelector('canvas').getContext('2d');
    context.clearRect(0, 0, 64, 64);
    context.imageSmoothingEnabled = false;
    context.drawImage(art.gear, id * 32, 96, 32, 32, 0, 0, 64, 64);
  }
  // Skills change much less often than the cooldowns drawn over them.
  const plate = document.createElement('canvas');
  plate.width = 854;
  plate.height = 76;
  const paper = plate.getContext('2d');
  paper.imageSmoothingEnabled = false;
  paper.drawImage(art.bar, 0, 0, 854, 76);
  function paintTile(i, id) {
    const x = spellSlots[i];
    paper.fillStyle = '#0b0c15';
    paper.fillRect(x + 1, 10, 52, 38);
    paper.drawImage(art.gear, id * 32, 96, 32, 32, x + 11, 13, 32, 32);
  }
  for (let i = 0; i < 4; i++) paintTile(i, i);
  function paintSpell(p, i) {
    const x = spellSlots[i];
    const ultimate = i === 4;
    const id = ultimate ? p.ultimate : i;
    const mask = ultimate ? Math.ceil(38 * (1 - p.sp / 100)) : p.masks[i];
    const selected = id === p.skill;
    const lit = p.active === id || (ultimate && p.sp === 100);
    if (mask > 0) {
      b.fillStyle = '#030717af';
      b.fillRect(x + 1, 10, 52, mask);
      if (!ultimate) text(b, (p.tenths[i] / 10).toFixed(1), x + 27, 36, 15, '#fff', 'center', 'bold');
    }
    if (selected || lit) {
      b.strokeStyle = lit ? '#fff1ad' : '#d3af67';
      b.lineWidth = 1;
      b.strokeRect(x + 0.5, 9.5, 53, 57);
      b.fillStyle = lit ? '#fff3ae38' : '#f0b9451f';
      b.fillRect(x + 1, lit ? 10 : 50, 52, lit ? 56 : 16);
      b.fillStyle = '#ffe49b';
      for (const dx of [0, 1])
        for (const dy of [0, 1]) {
          b.fillRect(x + dx * 46, 9 + dy * 56, 8, 2);
          b.fillRect(x + dx * 52, 9 + dy * 50, 2, 8);
        }
    }
    text(b, ultimate ? 'I' : i + 1, x + 7, 22, 11, gold, 'center', 'bold');
    if (selected) text(b, 'K', x + 46, 22, 11, '#ffe49b', 'center', 'bold');
    text(b, labels[id], x + 27, 62, 11.5, selected || lit ? ivory : gold, 'center');
  }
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
    text(b, 'SP ' + p.sp, 233, 43, 11, '#e6cb8b', 'right');
    strip(b, 64, 48, 167, 3, p.xp / p.nextXp, xpColors);
  }

  function layout() {
    canvas.width = touch.matches ? 480 : 1708;
    canvas.height = touch.matches ? 116 : 152;
    if (touch.matches) {
      storm.classList.toggle('ready', shown.sp >= 100);
      [slash, dash, jump].forEach((button, i) => {
        const tile = button.querySelector('canvas');
        tile.getContext('2d').drawImage(art.controls, i * 64, 0, 64, 64, 0, 0, 64, 64);
      });
    }
    if (shown.level) paint();
  }

  function paint() {
    const p = shown;
    const { kills, total, dir } = p;
    b.setTransform(2, 0, 0, 2, 0, 0);
    if (touch.matches) {
      paintTouch(p);
      return;
    }
    b.imageSmoothingEnabled = false;
    b.drawImage(plate, 0, 0);
    b.imageSmoothingEnabled = true;
    text(b, 'Yuki', 78, 28, 18, ivory, 'left', 'italic bold');
    text(b, 'Lv.', 135, 28, 12, gold);
    text(b, p.level, 157, 29, 21, ivory);
    strip(b, 79, 38, 106, 5, p.xp / p.nextXp, xpColors);
    text(b, 'MEM', 78, 60, 9.5, gold);
    text(b, p.xp + ' / ' + p.nextXp, 186, 60, 10.5, ivory, 'right');
    text(b, 'HP', 214, 28, 13, gold);
    text(b, p.hp + ' / ' + p.maxHp, 319, 29, 22, ivory, 'center');
    strip(b, 215, 35, 190, 10, p.hp / p.maxHp, hpColors);
    text(b, 'SP', 214, 64, 11, gold);
    strip(b, 239, 56, 116, 6, p.sp / 100, spColors);
    text(b, p.sp + ' / 100', 407, 63, 10, ivory, 'right');
    for (let i = 0; i < spellSlots.length; i++) paintSpell(p, i);
    text(b, en ? 'Foes' : '讨伐', 748, 28, 12, gold);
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
      cooldown(ice, p.cooldowns[p.skill]);
      cooldown(dash, p.dodge);
      if (shown.sp !== p.sp) storm.classList.toggle('ready', p.sp >= 100);
    }
    // The simulation ticks at 120 Hz. Compare the pixels and numbers that
    // reach the plate, leaving the actual spell timers at full precision.
    let changed = 0;
    if (!touch.matches) {
      for (let i = 0; i < p.cooldowns.length; i++) {
        const t = p.cooldowns[i];
        const mask = t ? Math.ceil(38 * Math.min(1, t / artDelay(i, p))) : 0;
        const tenths = Math.ceil(t * 10);
        if (shown.masks[i] === mask && shown.tenths[i] === tenths) continue;
        shown.masks[i] = mask;
        shown.tenths[i] = tenths;
        changed |= 1 << i;
      }
    }
    const active = !touch.matches && (p.action === 'cast' || p.action === 'storm') ? p.casting : -1;
    if (
      shown.kills === kills &&
      shown.total === total &&
      shown.dir === dir &&
      shown.active === active &&
      values.every((key) => shown[key] === p[key])
    ) {
      // If only cooldowns moved, restore those cells from the static backplate.
      // Include the gold corners and both edges of each number's shadow.
      for (let i = 0; changed; i++, changed >>= 1) {
        if (!(changed & 1)) continue;
        const x = spellSlots[i] - 1;
        b.imageSmoothingEnabled = false;
        b.drawImage(plate, x, 6, 56, 64, x, 6, 56, 64);
        b.imageSmoothingEnabled = true;
        paintSpell(shown, i);
      }
      return;
    }

    if (shown.skill !== p.skill) setArt(ice, p.skill, false);
    if (shown.ultimate !== p.ultimate) setArt(storm, p.ultimate, true);
    for (const key of values) shown[key] = p[key];
    Object.assign(shown, { kills, total, dir, active });
    paint();
  };
}
