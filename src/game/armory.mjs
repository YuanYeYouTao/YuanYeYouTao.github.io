import { drawWeapon, weaponInfo } from './weapons.mjs';
import { artInfo, artPower } from './arts.mjs';

function node(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function button(cls, title, action) {
  const el = node('button', cls);
  el.type = 'button';
  el.title = title;
  el.setAttribute('aria-label', title);
  el.onclick = action;
  return el;
}
function icon(sheet, index, skill) {
  const image = node('canvas', 'a-icon');
  image.width = image.height = 32;
  const row = skill ? 3 : index % 3;
  const col = skill ? index : Math.floor(index / 3);
  image.getContext('2d').drawImage(sheet, 32 * col, 32 * row, 32, 32, 0, 0, 32, 32);
  return image;
}
// Yuki occupies the final cell of the dialogue portraits. Keep the native
// artwork intact across screen sizes and put the equipped blade on its own plate.
function portrait(faces, badge) {
  const frame = node('div', 'a-picture');
  const dial = node('div', 'a-dial');
  const face = node('canvas', 'a-portrait');
  face.width = face.height = 128;
  face.getContext('2d').drawImage(faces, 384, 128, 128, 128, 0, 0, 128, 128);
  dial.append(face);
  frame.append(dial, badge);
  return frame;
}
export function armory(list, room, book, actions, en) {
  const { data } = book;
  const { art } = actions;
  const slots = en
    ? ['Weapon', 'Armor', 'Charm', 'Skill', 'Ultimate']
    : ['武器', '防具', '护符', '技能', '奥义'];
  const root = node('section', '');
  root.id = 'armory';
  const hero = node('div', 'a-hero'),
    vitals = node('div', 'a-vitals'),
    stats = node('div', 'a-stats');
  const name = node('div', 'a-name', 'Yuki');
  name.append(node('i', '', 'Lv. ' + room.level));
  vitals.append(name, stats);
  const badge = node('div', 'a-badge');
  const blade = node('canvas', 'a-blade');
  blade.height = 48;
  function showBlade() {
    const id = data.gear[0];
    const weapon = weaponInfo(id);
    blade.width = weapon.reach + 20;
    drawWeapon(blade.getContext('2d'), id, 16, 24, 0);
    badge.replaceChildren(blade, id === null ? (en ? 'Shortsword' : '佩剑') : book.item(id).name);
  }
  showBlade();
  hero.append(portrait(art.faces, badge), vitals);
  const tabs = node('div', 'a-tabs'),
    grid = node('div', 'a-grid'),
    detail = node('div', 'a-detail');
  const copy = node('div', 'a-copy'),
    equip = button('a-equip', '', apply);
  equip.id = 'equip';
  detail.append(copy, equip);
  copy.setAttribute('aria-live', 'polite');
  root.append(hero, tabs, grid, detail);
  list.replaceChildren(root);
  let slot = 0,
    pick;
  const worn = (s) => (s < 3 ? data.gear[s] : data.arts[s - 3]);
  const info = (s, id) => (s < 3 ? book.item(id) : artInfo(id, en));
  const locked = (id) => slot < 3 && !data.relics.includes(id);
  const tabButtons = slots.map((title, i) => {
    const tab = button('a-slot', title, () => select(i));
    tab.dataset.slot = i;
    tabs.append(tab);
    return tab;
  });
  function updateSlots() {
    tabButtons.forEach((tab, i) => {
      const id = worn(i);
      const label = (i === 3 ? 'K ' : i === 4 ? 'I ' : '') + slots[i];
      tab.replaceChildren(
        id === null ? node('i', 'a-empty', '◇') : icon(art.gear, id, i >= 3),
        node('b', '', label)
      );
      tab.title = label + ' · ' + (id === null ? '—' : info(i, id).name);
      tab.setAttribute('aria-label', tab.title);
      tab.setAttribute('aria-pressed', String(i === slot));
    });
  }
  function select(s) {
    slot = s;
    updateSlots();
    grid.replaceChildren();
    const skills = slot >= 3;
    grid.classList.toggle('a-arts', skills);
    const ids = skills
      ? slot === 3
        ? [0, 1, 2, 3]
        : [4, 5]
      : Array.from({ length: 10 }, (_, i) => slot + 3 * i);
    for (const id of ids) {
      const item = info(s, id);
      const tile = button('a-tile', item.name, () => preview(id));
      tile.dataset[skills ? 'art' : 'item'] = id;
      tile.value = id;
      tile.append(icon(art.gear, id, skills));
      if (skills) tile.append(node('b', '', item.name));
      else {
        if (item.rank) tile.append(node('b', 'a-rank', '+' + item.rank));
        tile.title += ' · ' + book.setInfo(id).name;
        tile.classList.add('a-group-' + item.family);
      }
      if (locked(id)) {
        tile.classList.add('a-locked');
        tile.append(node('i', '', String(id + 1)));
      }
      grid.append(tile);
    }
    preview(worn(slot) ?? ids[0]);
  }
  function compare(now, after) {
    const values = (s) => [
      s.maxHp,
      Math.round(s.power * weaponInfo(s.weapon).power),
      s.guardPct,
      artPower(s.skill, s),
      artPower(s.ultimate, s),
      +s.magicDelay.toFixed(2),
    ];
    const current = values(now);
    const labels = en
      ? ['HP', 'ATK', 'Guard', 'K', 'I', 'CD']
      : ['生命', '攻击', '减伤', '技能', '奥义', '冷却'];
    stats.replaceChildren();
    values(after).forEach((n, i) => {
      const line = node('div', 'a-stat');
      const suffix = i === 2 ? '%' : i === 5 ? 's' : '';
      line.append(node('b', '', labels[i]), node('i', '', current[i] + suffix));
      if (n !== current[i])
        line.append(node('em', n > current[i] !== (i === 5) ? 'a-plus' : 'a-minus', '› ' + n + suffix));
      stats.append(line);
    });
  }
  function preview(id) {
    pick = id;
    const item = info(slot, id);
    for (const tile of grid.children) {
      tile.classList.toggle('a-worn', +tile.value === worn(slot));
      tile.setAttribute('aria-pressed', String(+tile.value === id));
    }
    const gear = data.gear.slice(),
      arts = data.arts.slice();
    if (slot < 3) gear[slot] = id;
    else arts[slot - 3] = id;
    const next = book.stats(room.level, gear, arts);
    compare(book.stats(room.level), next);
    const title = node('div', 'a-title', item.name);
    const description = node(
      'div',
      'a-text',
      slot === 0 ? weaponInfo(id, en).desc + ' · ' + item.bonus : (item.bonus ?? item.desc)
    );
    copy.replaceChildren(title, description);
    if (slot < 3) {
      const set = book.setInfo(id, gear);
      const bonus = node('div', 'a-set a-group-' + item.family);
      bonus.append(
        node('b', '', set.name + ' ' + set.count + '/3'),
        node('i', set.count >= 2 ? 'a-on' : '', 'Ⅱ ' + set.pair),
        node('i', set.count === 3 ? 'a-on' : '', 'Ⅲ ' + set.full)
      );
      copy.append(bonus);
    } else {
      const mult = [1, 3, 1, 2, 4, 1][id];
      title.append(
        node(
          'i',
          '',
          artPower(id, next) +
            (mult > 1 ? ' × ' + mult : '') +
            '  ·  ' +
            (slot === 3 ? +next.magicDelay.toFixed(2) + ' s' : '100 SP')
        )
      );
    }
    const active = worn(slot) === id;
    equip.disabled = active || locked(id);
    equip.textContent = locked(id)
      ? (en ? 'Objective ' : '完成目标 ') + (id + 1)
      : active
        ? en
          ? 'Equipped'
          : '已装备'
        : en
          ? 'Equip'
          : '装备';
    equip.title = equip.textContent;
    equip.setAttribute('aria-label', equip.textContent + ' ' + item.name);
  }
  function apply() {
    if (slot < 3) book.equip(pick);
    else book.selectArt(pick);
    actions.changeGear();
    if (slot === 0) showBlade();
    updateSlots();
    preview(pick);
  }
  root.onkeydown = (e) => {
    const index = [...grid.children].indexOf(e.target);
    if (index < 0) return;
    if (e.key === 'Enter' && e.target.getAttribute('aria-pressed') === 'true') {
      e.preventDefault();
      equip.click();
      return;
    }
    const step = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = grid.children[index + step];
    if (next) {
      next.focus();
      preview(+next.value);
    }
  };
  select(0);
}
