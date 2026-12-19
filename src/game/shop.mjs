const stock = {
  red: { names: ['红药', 'Red tonic'], key: 'H', effect: '+40% HP', price: 8 },
  blue: { names: ['蓝药', 'Blue tonic'], key: 'B', effect: '+50 SP', price: 10 },
};
function add(parent, tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function button(parent, id, label, click) {
  const el = add(parent, 'button', label);
  el.id = id;
  el.type = 'button';
  el.onclick = click;
  return el;
}
function bottle(parent, kind) {
  const canvas = add(parent, 'canvas');
  canvas.width = 10;
  canvas.height = 12;
  const c = canvas.getContext('2d');
  const fill = (color, ...area) => {
    c.fillStyle = color;
    c.fillRect(...area);
  };
  fill('#e6a75b', 3, 0, 4, 2);
  fill('#fff3cf', 2, 2, 6, 1);
  fill('#99afcc', 3, 3, 4, 9);
  fill('#bcdff4', 1, 5, 8, 6);
  fill('#bcdff4', 2, 4, 6, 8);
  fill(kind === 'red' ? '#a42045' : '#384bba', 2, 6, 6, 5);
  fill(kind === 'red' ? '#fb5360' : '#45b9ff', 2, 6, 6, 3);
  fill('#fff4dd', 2, 5, 2, 2);
  fill('#ffe399', 4, 8, 2, 2);
}
export function pouch(root, book, use, en) {
  const counts = Object.entries(stock).map(([kind, item]) => {
    const btn = button(root, 'potion-' + kind, '', () => use(kind));
    btn.onpointerdown = (e) => {
      if (!e.isPrimary) use(kind);
    };
    bottle(btn, kind);
    add(btn, 'kbd', item.key);
    const count = add(btn, 'b');
    return () => {
      const n = book.data.potions[kind];
      count.textContent = n;
      btn.title = item.names[+en] + ' ×' + n + ' · ' + item.effect + ' (' + item.key + ')';
      btn.setAttribute('aria-label', btn.title);
      btn.disabled = !n;
    };
  });
  const purse = add(root, 'small');
  return (visible) => {
    root.hidden = !visible;
    if (visible) {
      for (const update of counts) update();
      purse.textContent = '◈ ' + book.data.coins;
    }
  };
}

export function market(list, room, book, actions, en) {
  const { data } = book;
  const root = add(list, 'section');
  root.id = 'market';
  const label = (zh, english) => (en ? english : zh);
  const header = add(root, 'header');
  add(header, 'b', label('镇上补给站', 'Town supplies'));
  const cash = add(header, 'b');
  const goods = add(root, 'div');
  goods.className = 'goods';
  const hp = add(goods, 'div');
  const flasks = Object.entries(stock).map(([kind, item]) => {
    const row = add(goods, 'div');
    row.className = 'trade';
    bottle(row, kind);
    const info = add(row, 'div');
    const title = add(info, 'b');
    add(info, 'small', item.effect + ' · ' + item.key);
    const name = item.names[+en];
    const buy = button(row, 'buy-' + kind, label('买 ', 'Buy ') + item.price, () => {
      data.coins -= item.price;
      data.potions[kind]++;
      book.save();
      update(label('已装入药袋 · ', 'Packed · ') + name);
    });
    const drink = button(row, 'drink-' + kind, label('喝', 'Use'), () => {
      actions.usePotion(kind);
      update(label('喝下了', 'Used ') + name);
    });
    return (p) => {
      title.textContent = name + ' ×' + data.potions[kind];
      buy.disabled = data.coins < item.price;
      drink.disabled = !data.potions[kind] || (kind === 'red' ? p.hp === p.maxHp : p.sp === 100);
      buy.setAttribute('aria-label', label('购买', 'Buy ') + name + ' · ' + item.price);
      drink.setAttribute('aria-label', label('喝下', 'Drink ') + name);
    };
  });
  const rest = button(
    goods,
    'rest',
    label('免费休息 · 恢复全部生命与能量', 'Rest free · Restore all HP and SP'),
    () => {
      actions.rest();
      update(label('睡了个好觉，精神满满！', 'Well rested and ready to go!'));
    }
  );
  const forge = add(root, 'div');
  forge.className = 'forge';
  add(forge, 'div', label('强化穿戴中的装备 · 最高 +5', 'Upgrade worn gear · Up to +5'));
  const pieces = data.gear.map((id, slot) => {
    const row = add(forge, 'div');
    row.className = 'trade';
    if (id === null) {
      add(
        row,
        'small',
        label('未穿戴 · ', 'Empty · ') + (en ? ['Weapon', 'Armor', 'Charm'] : ['武器', '防具', '护符'])[slot]
      );
      return;
    }
    const icon = add(row, 'canvas');
    icon.width = icon.height = 32;
    icon
      .getContext('2d')
      .drawImage(actions.art.gear, Math.floor(id / 3) * 32, slot * 32, 32, 32, 0, 0, 32, 32);
    const info = add(row, 'div');
    const title = add(info, 'b');
    const bonus = add(info, 'small');
    const upgrade = button(row, 'forge-' + slot, '', () => {
      book.upgrade(id);
      actions.changeGear();
      update(label('强化完成 · ', 'Upgraded · ') + book.item(id).name);
    });
    return () => {
      const piece = book.item(id);
      title.textContent = piece.name;
      bonus.textContent = piece.price ? piece.improvement : piece.bonus;
      upgrade.disabled = !piece.price || data.coins < piece.price;
      upgrade.textContent = piece.price ? label('强化 ', 'Forge ') + piece.price : label('已满级', 'Max');
      upgrade.setAttribute('aria-label', piece.name + ' · ' + upgrade.textContent);
    };
  });
  const note = add(root, 'footer');
  note.setAttribute('role', 'status');
  function update(message) {
    const p = actions.vitals();
    cash.textContent = '◈ ' + data.coins + label(' 枚金币', ' coins');
    hp.textContent = 'HP ' + p.hp + '/' + p.maxHp + '　SP ' + p.sp + '/100';
    for (const render of flasks) render(p);
    for (const render of pieces) render?.();
    rest.disabled = p.hp === p.maxHp && p.sp === 100;
    note.textContent = message;
  }
  update(
    label(
      '击败敌人、首次完成关卡目标都能赚金币。战斗时点药瓶或按 H、B。',
      'Earn coins from foes and first clears. In combat, tap a bottle or press H or B.'
    )
  );
}
