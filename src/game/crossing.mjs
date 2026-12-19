const gold = '#ffd589',
  aqua = '#a1f1ff';
function light(c, x, y, color, r) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + 'be');
  g.addColorStop(0.42, color + '54');
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function layer(width, height) {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  return image.getContext('2d');
}
function embers(c, x, y, t, tint, count) {
  c.save();
  for (let j = 0; j < count; j++) {
    const u = (j * 0.37 + t * 0.65) % 1;
    const size = j % 3 === 0 ? 2 : 1;
    c.globalAlpha = Math.sin(u * Math.PI);
    box(c, x + Math.sin(j * 7 + u * 2) * 14, y - 24 * u, size, size, tint);
  }
  c.restore();
}
function beacon(c, x, y, lamp, t, props) {
  const k = lamp.lit ? 1 : lamp.charge;
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(x, y);
  c.fillStyle = '#10091980';
  c.beginPath();
  c.ellipse(0, 0, 17, 3, 0, 0, Math.PI * 2);
  c.fill();
  if (!lamp.lit) c.drawImage(props, 33, 6, 30, 110, -15, -110, 30, 110);
  if (k > 0) {
    c.globalAlpha = k;
    c.drawImage(props, 129, 6, 30, 110, -15, -110, 30, 110);
    c.globalAlpha = k * (0.92 + 0.08 * Math.sin(t * 12));
    light(c, 0, -86, '#ffb334', 43);
    light(c, 0, -86, '#fff1aa', 12);
    embers(c, 0, -89, t, gold, 6);
    if (!lamp.lit) {
      c.globalAlpha = 1;
      c.drawImage(props, 293, 214, 86, 22, -24, -125, 48, 8);
      box(c, -20, -123, 40, 4, '#221526');
      box(c, -20, -123, Math.round(40 * k), 3, gold);
    }
  } else {
    c.globalAlpha = 0.63 + 0.17 * Math.sin(t * 2.2);
    light(c, 0, -86, aqua, 14);
    embers(c, 0, -86, t, aqua, 4);
  }
  c.restore();
}
function catlight(c, x, y, t, waiting, reverse, cat) {
  c.save();
  c.translate(x, Math.round(y));
  if (reverse) c.scale(-1, 1);
  const glow = waiting ? '#ff6748' : aqua;
  light(c, 0, 0, glow, 33 + 2 * Math.sin(t * 5));
  embers(c, -14, 10, t, glow, 5);
  c.imageSmoothingEnabled = false;
  c.drawImage(cat, -18, -16, 36, 32);
  if (waiting) {
    light(c, 1, -23, '#ff8751', 13);
    box(c, 0, -29, 2, 7, '#ffe796');
    box(c, 0, -20, 2, 2, '#fffad7');
  }
  c.restore();
}

// The gate shares its weathering with the viaduct. Fit just the columns
// below the lintel to the two sides of a step, leaving the arch untouched.
function gateway(x, ground, props) {
  const c = layer(116, 178);
  c.imageSmoothingEnabled = false;
  c.drawImage(props, 194, 6, 92, 62, 1, 1, 114, 78);
  for (let i = 0; i < 114; i++) {
    const foot = ground(x + i - 57) - ground(x);
    c.drawImage(props, 194 + Math.floor((92 * i) / 114), 68, 1, 48, i + 1, 79, 1, 60 + foot);
  }
  return c.canvas;
}
function gate(c, x, y, open, t, image, props) {
  c.save();
  c.translate(x, y);
  c.imageSmoothingEnabled = false;
  if (open) {
    light(c, 0, -54, '#40d2dd', 65);
    c.globalAlpha = 0.72 + 0.16 * Math.sin(t * 2.1);
    light(c, 0, -52, '#f7ffff', 32);
    for (let j = 0; j < 18; j++) {
      const k = (t * 23 + j * 7) % 87;
      box(c, Math.sin(j * 7 + k * 0.049) * 23, -k, 1, j % 3 ? 2 : 5, '#ceffefc7');
    }
    c.globalAlpha = 1;
  } else {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      c.translate(0, -52);
      c.rotate(0.93);
      c.drawImage(props, 303, 125, 12, 74, -6, -48, 12, 55);
      c.restore();
    }
  }
  c.drawImage(image, -58, -139);
  if (!open) c.drawImage(props, 312, 216, 48, 19, -12, -57, 24, 10);
  c.restore();
}
// Sample the bright core and the separate tongues of the fire gem. Stagger
// them into a short loop once instead of resizing complete icons in combat.
function fireline(gear) {
  const c = layer(96 * 12, 68);
  c.imageSmoothingEnabled = false;
  for (let frame = 0; frame < 12; frame++) {
    const phase = (frame * Math.PI) / 6;
    for (let j = 0; j < 11; j++) {
      const x = frame * 96 + 13 + j * 7;
      const k = j * 2.51 + phase;
      const h = Math.round(42 - 1.7 * Math.abs(j - 5) + 12 * Math.sin(k) + 6 * Math.sin(k * 2.2 - phase * 0.2));
      const wide = 9 + Math.cos(j * 23) * 3;
      for (let row = 0; row < h; row++) {
        const q = row / h;
        const w = Math.round(wide * (1 - 0.66 * q));
        const u = 7 + Math.floor((j % 3 === 0 ? 4 : 14) * q);
        const sway = q * (5 * Math.cos(k + q * 4) + 3 * Math.sin(k * 2 - q * 6));
        c.drawImage(
          gear,
          32 + u - 5,
          116 - Math.floor(q * 19),
          11,
          1,
          Math.round(x + sway) - w,
          62 - row,
          2 * w,
          1
        );
      }
    }
  }
  return c.canvas;
}
function memoryGem(gear) {
  const c = layer(32, 32);
  c.drawImage(gear, 160, 64, 32, 32, 0, 0, 32, 32);
  const rgba = c.getImageData(0, 0, 32, 32),
    px = rgba.data;
  for (let i = 0; i < px.length; i += 4) {
    const l = px[i] * 0.35 + px[i + 1] * 0.55 + px[i + 2] * 0.1;
    px[i] = 1.4 * l + 31;
    px[i + 1] = l * 0.97;
    px[i + 2] = l * l * 0.003;
  }
  c.putImageData(rgba, 0, 0);
  return c.canvas;
}

// Most memories hang in a break in the upper path. In the rooms marked
// with a zero the record instead sits at the top of the climbing route.
const memorySpots = [
  903, 1380, 0, 1650, 856, 0, 1975, 1809, 0, 1263, 1551, 1050, 0, 1990, 808, 1338, 1620, 0, 1690, 1353, 0, 2040,
  0, 1940, 863, 0, 2114, 1298, 1737, 1456,
];
export function crossing(room, book, en, ground, notify, ledges, art) {
  const { id, goal, width } = room;
  const upper = !memorySpots[id] && ledges.slice(1).sort((a, b) => a.y - b.y)[0];
  const shard = upper ? Math.floor(upper.x + upper.w / 2) : memorySpots[id] || Math.floor(width / 2);
  const shardY = upper ? upper.y - 42 : ground(shard) - 105;
  const lamps =
    goal === 'fire' ? [0.24, 0.51, 0.79].map((f) => ({ x: Math.floor(f * width), lit: false, charge: 0 })) : [];
  const exit = width - (room.boss ? 95 : 43);
  const escort = goal === 'escort';
  const timed = goal === 'escape';
  function open() {
    if (book.data.pending) return true;
    if (escort) return !waiting && orb >= exit - 85;
    return goal === 'fire' && lamps.every((l) => l.lit);
  }
  let door, gem, fire;
  let orb = 75,
    waiting = false,
    elapsed = 0,
    started = false;
  const limit = Math.ceil(width / 115) + 5;
  const traps = timed ? Array.from({ length: Math.floor(width / 405) }, (_, i) => 405 + i * 365) : [];
  let memory = book.data.memories.includes(id),
    hinted = false;
  let playerX = 138,
    enemyX;
  const labels = en
    ? {
        clear: room.zone >= 4 ? 'Break the shells' : 'Defeat all',
        escort: 'Guide the stray',
        fire: 'Stay by lamp',
        escape: 'Gear trial',
        hunt: room.zone >= 4 ? 'Break marked shell' : 'Hunt marked foe',
      }
    : {
        clear: room.zone >= 4 ? '打碎外壳' : '击退敌群',
        escort: '护送流浪猫',
        fire: '靠近灯柱稍候',
        escape: '限时取装',
        hunt: room.zone >= 4 ? '击破金印外壳' : '追击金印敌人',
      };
  function objective() {
    function point(x, line) {
      return x < playerX ? '← ' + line : x > playerX ? line + ' →' : line;
    }
    if (open()) return point(exit, en ? 'Continue' : '往下一区');
    if (timed && elapsed >= limit) return point(exit, en ? 'Time up · Continue' : '挑战逾时 · 继续前进');
    const label = room.boss ? room.bossName : labels[goal];
    if (escort && waiting) return point(orb, en ? 'Clear the path' : '清除挡路的敌人');
    if (timed) return point(exit, label + ' · ' + Math.ceil(limit - elapsed) + 's');
    if (lamps.length) {
      let unlit = 0;
      for (const lamp of lamps) if (!lamp.lit) unlit++;
      return point(lamps.find((l) => !l.lit).x, label + ' ' + (lamps.length - unlit) + '/3');
    }
    return point(escort ? exit : enemyX, label);
  }
  function tick(p, foes, dt) {
    playerX = p.x;

    if (!book.data.pending && goal === 'clear') {
      enemyX = undefined;
      for (const f of foes)
        if (f.hp > 0 && (enemyX === undefined || Math.abs(f.x - playerX) < Math.abs(enemyX - playerX)))
          enemyX = f.x;
      if (enemyX === undefined) book.reward();
    }
    if (!book.data.pending && goal === 'hunt') {
      const mark = foes.at(-1);
      if (mark.hp) enemyX = mark.x;
      else book.reward();
    }
    if (p.x !== 138 || p.action !== 'idle' || !p.onFloor) started = true;
    if (started) elapsed += dt;
    if (!memory) {
      const dx = Math.abs(p.x - shard);
      if (dx < 165 && !hinted) {
        notify(
          upper
            ? en
              ? 'Climb for the record'
              : '跳上高台拾取记录'
            : en
              ? 'Jump for the record'
              : '跳起拾取金色记录'
        );
        hinted = true;
      }
      if (dx < 44 && p.y - 44 <= shardY + 22) {
        book.remember();
        memory = true;
        notify('✦ ' + room.title + '   ' + book.data.memories.length + '/30', true);
      }
    }
    if (book.data.pending) return p.x >= exit;
    for (const lamp of lamps)
      if (!lamp.lit && Math.abs(p.x - lamp.x) < 72 && p.onFloor && p.action !== 'hurt') {
        lamp.charge += dt / 1.2;
        if (lamp.charge < 1) continue;
        lamp.lit = true;
        notify(en ? 'Beacon kindled' : '路灯已点亮', true);
      }
    if (escort) {
      const stop = foes.some((f) => f.hp > 0 && Math.abs(f.x - orb) < 105);
      if (!waiting && stop) notify(en ? 'The cat is trapped!' : '小猫被围住了！');
      waiting = stop;
      if (!stop) orb += Math.min(dt * 154, Math.max(0, p.x - 26 - orb));
    }
    if (timed) {
      traps.forEach((x, i) => {
        if ((elapsed + i * 0.66) % 2.3 > 1.55 && Math.abs(x - p.x) < 39 && ground(x) - p.y < 52)
          p.damage(14 + room.level, x);
      });
    }
    if (!room.boss) {
      if (timed ? p.x >= exit && elapsed < limit : open()) book.reward();
      return p.x >= exit;
    }
    if (!open()) {
      // Only the guardian can seal a road.
      playerX = p.x = Math.min(p.x, exit - 40);
      return false;
    }
    return p.x >= exit;
  }
  function paint(c, t, left = 0, right = width) {
    const visible = (x, radius) => x + radius >= left && x - radius <= right;
    if (room.boss && visible(exit, 68))
      gate(c, exit, ground(exit), open(), t, (door ??= gateway(exit, ground, art.props)), art.props);

    if (!memory && visible(shard, 34)) {
      const y = Math.round(shardY + 4 * Math.sin(t * 3));
      light(c, shard, y, gold, 32);
      c.drawImage((gem ??= memoryGem(art.gear)), shard - 16, y - 16);
      embers(c, shard, y + 8, t, '#fff4a7', 7);
    }
    if (book.data.pending && timed) return;
    for (const lamp of lamps) if (visible(lamp.x, 47)) beacon(c, lamp.x, ground(lamp.x), lamp, t, art.props);
    if (escort && visible(orb, 40))
      catlight(c, Math.round(orb), ground(orb) - 66 + 4 * Math.sin(t * 3), t, waiting, orb > playerX, art.tofu);
    traps.forEach((x, i) => {
      if (!visible(x, 58)) return;
      const age = (elapsed + i * 0.66) % 2.3;
      const y = ground(x);
      c.drawImage(art.props, 295, 214, 80, 20, x - 38, y - 3, 76, 7);
      if (age < 0.85) return;
      const active = age > 1.55;
      light(c, x, y - 8, '#ff4320', 18 + age * 12);
      const h = active ? 62 : Math.round(3 + 12 * (age - 0.85));
      const phase = (Math.floor(t * 17) + i * 5) % 12;
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage((fire ??= fireline(art.gear)), phase * 96, 0, 96, 63, x - 48, y - h + 1, 96, h);
      if (active) {
        embers(c, x - 17, y - 33, t * 3, '#ffb449', 8);
        embers(c, x + 16, y - 38, t * 4, '#ff8325', 6);
      }
      c.restore();
    });
  }
  return {
    tick,
    paint,
    objective,
    get lantern() {
      return lamps.find((l) => !l.lit)?.x;
    },
    get elapsed() {
      return elapsed;
    },
    get memory() {
      return memory;
    },
    shard,
    get shardY() {
      return shardY;
    },
    get orb() {
      return orb;
    },
    get waiting() {
      return waiting;
    },
    get started() {
      return started;
    },
  };
}
