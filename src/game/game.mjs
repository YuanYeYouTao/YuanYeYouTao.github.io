import { harbour } from './harbour.mjs';
import { hollow } from './hollows.mjs';
import { wayside } from './wayside.mjs';
import { settlement } from './town.mjs';
import { castArts, paintArts, artInfo, strikeMark } from './arts.mjs';
import { companions } from './companions.mjs';
import { supplies } from './supplies.mjs';
import { region } from './regions.mjs';
import { crossing } from './crossing.mjs';
import { voyage } from './voyage.mjs';
import { pouch } from './shop.mjs';
import { logbook, preloadCover } from './logbook.mjs';
import { controls } from './controls.mjs';
import { statusPanel, spellAt } from './status.mjs';
import { combatEffects, comboMark } from './effects.mjs';
import { loadArt, loadShores } from './assets.mjs';
import { moves, strike, cut, contact, weaponInfo } from './blade.mjs';
import { animator } from './yuki.mjs';
import { meadowAudio } from './meadow-audio.mjs';
import { creatures } from './critters.mjs';
const en = document.documentElement.lang === 'en';
const $ = (id) => document.getElementById(id);
const canvas = $('world'),
  c = canvas.getContext('2d', { alpha: false });
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  tau = 2 * Math.PI;
const book = voyage(en);
let room, sceneArt, ground, quest, journal, party, loot, drift;
let art, planes;
let sound;
let input;
const presses = new Map();
const touch = matchMedia('(pointer:coarse),(max-width:760px)');
const portrait = matchMedia('(max-aspect-ratio:4/5)');
const sceneWidth = () => (touch.matches && portrait.matches ? 540 : 854);

function clearInput() {
  input.clear();
  presses.clear();
}
const timers = ['fireFeather', 'wind', 'keep', 'safe', 'dodge', 'skid', 'sink', 'guard', 'grace'];
const chain = Object.keys(moves);
const active = {
  storm: 0.92,
  ...Object.fromEntries(chain.map((action) => [action, moves[action].end])),
  dash: 0.15,
  cast: 0.28,
  hurt: 0.155,
};
let panel,
  drawYuki,
  pack,
  p,
  clock,
  mode,
  cam,
  kills,
  shake,
  stop,
  red,
  finish,
  muted = false;
const particles = [],
  bolts = [],
  shades = [];
function changeGear() {
  const stats = book.stats(room.level);
  Object.assign(p, stats);
  p.hp = Math.min(p.maxHp, p.hp);
  p.xp = book.data.memories.length;
}
// The first meadow is playable on its own. Fetch the rest after the first kill.
let loading, shores;
function prepare() {
  return (loading ??= loadShores()
    .then((images) => {
      Object.assign(art, images);
      shores = images;
      return images;
    })
    .catch(() => {
      loading = null;
      return null;
    }));
}

async function go(id, back = false, walk = false) {
  if (id && !shores) {
    show('loading');
    journal.loading(true);
    const loaded = await prepare();
    journal.loading(false);
    if (!loaded) {
      journal.failed(id);
      return;
    }
  }
  const reward = id === room.id + 1 && book.data.pending ? book.item(room.id) : null;
  book.setRoom(id, back);
  reset(back, walk);
  if (reward) journal.announce('✧ ' + reward.name + '　·　' + reward.bonus + '　 /　' + room.title, 3000);
}
const running = () => mode === 'play';
const talk = $('talk');
// The field stays intact while a side area owns the camera and controls.
let roadside, cave, town, outside;
const showPouch = pouch($('potion'), book, usePotion, en);
function syncPouch() {
  showPouch(running() && !outside);
}
function usePotion(kind) {
  if (p.hp <= 0) return;
  const key = kind === 'red' ? 'hp' : 'sp';
  const max = key === 'hp' ? p.maxHp : 100;
  if (!book.data.potions[kind]) {
    journal.announce(en ? 'Restock in town' : '药用完了，去镇里补给吧', 1500);
    return;
  }
  if (p[key] >= max) {
    journal.announce(key.toUpperCase() + (en ? ' full' : ' 已满'), 1000);
    return;
  }
  const gain = Math.min(max - p[key], key === 'hp' ? Math.ceil(max * 0.4) : 50);
  p[key] += gain;
  book.data.potions[kind]--;
  book.save();
  sound.play('short');
  if (running())
    float(p.x, p.y - 64, '+' + gain + ' ' + key.toUpperCase(), key === 'hp' ? '#ffadb3' : '#92deff');
  syncPouch();
  hud();
}
const width = () => sceneArt.width ?? room.width;
const treasureID = () => (cave ? 30 + room.zone : room.id);
const opened = () => book.data.finds.includes(treasureID());
const interaction = () => (town ? town.target(p) : roadside.target(p, cave, opened()));
function converse() {
  if (!running() || finish || !p.hp) return;
  const action = interaction();
  if (!action) return;
  sound.start();
  if (town && action.kind !== 'field') return show(action.kind);
  if (action.kind === 'talk') {
    book.bookmark('side');
    return show('talk');
  }
  if (action.kind === 'treasure') {
    book.treasure(treasureID());
    cave?.collect();
    changeGear();
    const amount = cave ? 5 : 2;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    sound.play('magic');
    spark(action.x, action.y - 15, '#ffdb85', 24);
    journal.announce((en ? 'Heart shard · Max HP +' : '心之碎片 · 生命上限 +') + amount);
    return;
  }
  clearInput();
  bolts.length = particles.length = shades.length = 0;
  if (action.kind === 'town') {
    outside = sceneArt;
    town = sceneArt = settlement(room, art, outside.skyline, en);
    p.x = town.entry;
    p.dir = -1;
    journal.announce(en ? '← Outfitter · Café · Neighbour' : '← 武器药铺 · 咖啡店 · 找镇民聊天');
  } else if (action.kind === 'enter') {
    outside = sceneArt;
    cave = sceneArt = hollow(room.zone, art, planes);
    if (opened()) cave.collect();
    p.x = sceneArt.entry.x + 68;
  } else {
    sceneArt = outside;
    outside = town = cave = null;
    if (action.kind === 'field') {
      p.x = 138;
      p.dir = 1;
      journal.announce(room.title);
    } else p.x = action.kind === 'high' ? room.width - 240 : 303;
  }
  ground = sceneArt.ground;
  p.y = ground(p.x);
  p.vy = p.vx = 0;
  p.airJump = p.onFloor = true;
  p.platform = null;
  p.safe = outside ? 0 : 0.65;
  p.diving = false;
  enter('idle');
  cam = cameraTarget();
  sound.scene(town ? 'local' : 'play');
  sound.play('short');
  syncPouch();
  world();
  hud();
}
function reset(back = false, walk = false, title = false) {
  if (!walk) clearInput();
  else presses.clear();
  const id = book.data.room;
  const same = room?.id === id && !outside;
  outside = town = cave = null;
  room = book.read(id);
  if (!same) sceneArt = region(planes, room, shores, art.props, art);
  ground = sceneArt.ground;
  const stats = book.stats(room.level);
  journal.begin(room);
  quest = crossing(
    room,
    book,
    en,
    ground,
    (msg, found) => {
      journal.announce(msg);
      if (found) {
        sound.play('magic');
        spark(p.x, p.y - 45, '#ffdf98', 18);
        changeGear();
      }
    },
    sceneArt.ledges,
    art
  );
  party = companions(room, quest, ground, art.friends, sound, art.strides);
  loot = supplies(room, sceneArt.ledges, quest, art, en);
  drift = harbour(room, book, en, sound, journal);
  pack = creatures(art, ground, event, room, sceneArt.ledges);
  p = {
    x: 138,
    y: ground(138),
    w: 22,
    h: 60,
    vx: 0,
    vy: 0,
    ...stats,
    hp: stats.maxHp,
    level: room.level,
    xp: book.data.memories.length,
    nextXp: 30,
    airJump: true,
    platform: null,
    diving: false,
    combo: 0,
    sp: 25,
    cooldowns: [0, 0, 0, 0],
    aim: 0,
    hit: new Set(),
    dir: 1,
    onFloor: true,
    steps: 0,
    hopping: false,
    action: 'idle',
    age: 0,
    damage,
    chain: 0,
    trail: 0,
  };
  for (const timer of timers) p[timer] = 0;
  p.grace = 0.088;

  bolts.length = particles.length = shades.length = 0;
  clock = cam = kills = shake = stop = red = finish = 0;
  roadside = wayside(room, ground, art, sceneArt.ledges, quest, loot.drops, en);
  if (book.data.pending) pack.list.length = 0;
  if (back || book.data.pending) {
    p.x = room.width - (back ? 155 : 302);
    p.dir = back ? -1 : 1;
    p.y = ground(p.x);
    cam = cameraTarget();
  }
  if (title) return show('title');
  if (book.data.finished || book.data.page?.scene === 'ending') return show('ending');
  if (book.data.page || (room.main && !book.data.seen.includes(id))) return readScene();
  show('play');
}
function readScene() {
  if (!book.data.page) book.bookmark('main');
  show('talk');
}
function show(next) {
  const playing = running();
  mode = next;
  const play = running();
  if (!play) talk.hidden = true;
  $('veil').hidden = play;
  $('tools').style.visibility = play ? 'visible' : 'hidden';
  $('pad').style.visibility = play ? 'visible' : 'hidden';
  syncPouch();
  if (!play && next !== 'title' && next !== 'talk') world();
  sound.scene(play && town ? 'local' : next);
  journal.show(next);
  if (play) {
    if (!playing) {
      debt = 0;
      last = performance.now();
      frame(last);
    }
    return;
  }
  cancelAnimationFrame(frameId);
  clearInput();
}
function enter(name) {
  p.action = name;
  p.age = 0;
  p.fired = p.firedAim = false;
  p.hit.clear();
}
function damage(amount, x) {
  if (p.safe > 0 || p.hp <= 0) return false;
  if (p.ward) {
    p.ward = false;
    p.safe = 0.55;
    spark(p.x, p.y - 28, '#9affcc', 14);
    return false;
  }
  amount = Math.round(amount * (1 - p.guardPct / 100));
  if (amount >= p.hp && p.bell) {
    p.bell = false;
    p.safe = 1.2;
    p.hp = Math.ceil(0.3 * p.maxHp);
    sound.play('long');
    spark(p.x, p.y - 28, '#ffdd79', 24);
    return false;
  }
  p.diving = false;
  p.hp = Math.max(0, p.hp - amount);
  p.sp = Math.min(100, p.sp + 8);
  p.keep = p.combo = 0;
  p.safe = 0.82;
  p.vx = (x < p.x ? 1 : -1) * 170;
  p.vy = -138;
  p.hopping = false;
  p.onFloor = false;
  enter('hurt');
  red = 0.27;
  shake = 0.13;
  sound.play('hurt');
  spark(p.x, p.y - 37, '#ff9879', 9, 100);
  float(p.x, p.y - p.h, '−' + amount, '#ff977e');
  return true;
}
function float(x, y, text, color) {
  particles.push({ x, y, text, color, ttl: 0.69, life: 0.69, vx: 0, vy: -32, g: 18 });
}
function spark(x, y, color, n = 10, speed = 110) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + clock,
      v = speed * (0.32 + (0.67 * ((i * 13) % 17)) / 17);
    const life = 0.13 + (i % 7) * 0.045;
    particles.push({ x, y, vx: v * Math.cos(a), vy: v * Math.sin(a) - 27, g: 195, color, ttl: life, life });
  }
}
function heel(x, y, dir, weight) {
  // Grounded marks stay on the platform while the sprite moves on.
  for (let i = 0; i < weight + 1; i++) {
    const life = 0.09 + i * 0.023;
    particles.push({
      x: x - dir * i * 1.8,
      y: y - 1,
      vx: -dir * (22 + i * 9),
      vy: -19 - i * 11,
      g: 350,
      color: i % 2 ? '#b7b684' : '#fff0c2',
      ttl: life,
      life,
      grass: true,
    });
  }
}
function event(type, x, y, dmg, labelY = y, source) {
  if (type === 'tell' || type === 'danger') return;
  if (type === 'down') {
    p.hp = Math.min(p.maxHp, p.hp + p.heal);
    kills++;
    drift?.release(x, y);
    book.earn();
    syncPouch();
    if (kills === 1 && !shores) prepare();
    sound.play('down');
    spark(x, y, '#ebdc83', 15, 91);
    return;
  }
  p.combo++;
  p.keep = 1.6;
  if (p.action !== 'storm') p.sp = Math.min(100, p.sp + 7 + p.gain);
  const frost = type === 'cold';
  const steel = source?.blade;
  const heavy = source?.heavy;
  const color = frost ? '#87ddff' : steel ? weaponInfo(p.weapon).color : '#ffe299';
  shake = Math.max(shake, heavy ? 0.138 : 0.076);
  if (steel && p.hit.size === 1) stop = (heavy ? 6 : p.onFloor ? 3 : 2) / 120;
  if (!steel || p.hit.size === 1) sound.play(heavy ? 'crush' : type);
  spark(x, y, color, heavy ? 18 : 10, heavy ? 215 : 157);
  particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    g: 0,
    ttl: 0.16,
    life: 0.16,
    glow: true,
    heavy,
    dir: p.dir,
    angle: p.action === 'rise' ? -0.99 : p.action === 'slash' ? 0.67 : 0,
    color: frost ? '#98eaff' : '#ffe7af',
  });
  float(
    x + ((p.combo % 3) - 1) * 12,
    Math.max(26, labelY - 16 - (p.combo % 2) * 14),
    String(dmg),
    heavy ? '#ffc56c' : frost ? '#aaf2ff' : '#fffad6'
  );
}
function attack(kind, spell = p.skill) {
  if (kind === 'dash')
    shades.push({
      x: p.x,
      y: p.y,
      dir: p.dir,
      action: p.action,
      onFloor: p.onFloor,
      age: p.age,
      steps: p.steps,
      vy: p.vy,
      guard: p.guard,
      weapon: p.weapon,
      aim: p.aim,
      ttl: 0.26,
    });
  enter(kind);
  if (kind === 'cast' || kind === 'storm') p.casting = kind === 'storm' ? p.ultimate : spell;
  sound.play(kind === 'cast' || kind === 'storm' ? 'magic' : kind);
  if (kind === 'storm') {
    p.sp = 0;
    p.safe = 1;
    p.waves = 0;
  }
  if (kind === 'dash') {
    p.safe = Math.max(p.safe, 0.225);
    p.dodge = p.wind ? 0.26 : p.dashDelay;
    p.diving = false;
    p.vy = 0;
    p.hopping = false;
    p.trail = 22;
    p.dashFrom = p.x;
    if (p.onFloor) heel(p.x, p.y, p.dir, 5);
  }
}
const speed = 255;
const swingSpeed = () => 1.25 * weaponInfo(p.weapon).speed;
function aimCut() {
  if (p.diving) return 1;
  if (input.held.has('KeyW') || input.held.has('ArrowUp')) return -1;
  if (p.onFloor) return 0;
  // Follow the enemy under the leading foot, without steering the player's movement.
  const m = nearestFoe(p.x, p.dir);
  if (!m || Math.abs(m.x - p.x) > 105) return 0;
  if (m.y - m.h > p.y - 8) return 1;
  if (m.y < p.y - 75) return -1;
  return 0;
}

const axis = () => Number(input.held.has('KeyD')) - Number(input.held.has('KeyA'));
function control() {
  for (const [key, input] of presses) if (clock > input.until) presses.delete(key);
  const dx = axis();
  if (p.age >= active[p.action]) {
    if (p.action === 'dash' && p.onFloor) {
      p.skid = 0.05;
      spark(p.x, p.y - 2, '#c4e0dc', 6, 52);
    }
    enter('idle');
  }
  if (p.action === 'hurt') return;
  if (presses.has('KeyI') && p.sp === 100) {
    presses.delete('KeyI');
    attack('storm');
  }
  if (p.action === 'storm') {
    p.vx = 0;
    return;
  }
  const dodge = presses.get('KeyL');
  if (dodge && !p.dodge) {
    presses.delete('KeyL');
    p.dir = dodge.dir || dx || p.dir;
    attack('dash');
  }
  if (p.action === 'dash') return;
  if (presses.delete('KeyS') && (!p.onFloor || p.platform)) {
    p.diving = true;
    p.vy = 690;
    p.grace = 0;
    p.onFloor = p.hopping = false;
    presses.delete('Space');
  }
  if (presses.has('Space') && (p.grace > 0 || p.airJump)) {
    presses.delete('Space');
    const midair = !p.grace;
    p.diving = false;
    p.vy = midair ? -595 : -690;
    p.hopping = true;
    p.onFloor = false;
    p.grace = p.sink = p.skid = 0;
    sound.play('jump');
    if (midair) {
      p.airJump = false;
      spark(p.x, p.y, '#bcf7ff', 13, 98);
    } else {
      heel(p.x, p.y, p.dir, 4);
      heel(p.x, p.y, -p.dir, 2);
    }
  }
  const move = moves[p.action];
  const spell = presses.get('KeyK')?.spell;
  const next =
    spell != null && !p.cooldowns[spell]
      ? 'KeyK'
      : presses.has('KeyJ') || (!outside && input.held.has('KeyJ'))
        ? 'KeyJ'
        : null;
  if (
    next &&
    (!active[p.action] ||
      (p.action === 'cast' && p.age >= 0.18) ||
      (move && p.age >= (next === 'KeyK' ? move.last : move.link)))
  ) {
    p.dir = presses.get(next)?.dir || dx || p.dir;
    presses.delete(next);
    p.aim = aimCut();
    attack(next === 'KeyK' ? 'cast' : chain[p.guard ? p.chain : 0], spell);
  } else if (!active[p.action] || (move && !next && dx && p.age >= move.last)) {
    if (dx) {
      if (p.action !== 'run' || dx !== p.dir) {
        enter('run');
        p.steps = 0;
      }
      p.dir = dx;
    } else if (p.action !== 'idle') {
      if (p.action === 'run' && p.onFloor) {
        p.sink = 0.032;
        heel(p.x, p.y, -p.dir, 2);
      }
      enter('idle');
    }
  }
  p.vx = dx * speed;
  if (!p.onFloor) return;
  const cut = moves[p.action];
  if (cut) {
    // Preserve running speed between cuts, with a short push through the contact.
    const q = (p.age - cut.first + 0.038) / 0.096;
    const step = q > 0 && q < 1 ? (cut.drive * Math.sin(Math.PI * q) * Math.PI) / 0.192 : 0;
    p.vx = dx ? dx * speed * 0.93 + (dx === p.dir ? dx * step * 0.42 : 0) : p.dir * step;
  } else if (p.action === 'cast') p.vx = dx * speed * 0.75;
}
function physical(dt) {
  const dash = p.action === 'dash',
    start = p.x;
  if (p.action === 'hurt') p.vx *= Math.exp(-dt * 9);
  if (dash) {
    const q = clamp((p.age + dt) / active.dash, 0, 1);
    p.x = clamp(p.dashFrom + p.dir * 109 * (1 - (1 - q) ** 1.48), 24, width() - 40);
  } else {
    let stride = p.vx * dt;
    if (p.onFloor && moves[p.action] && stride * p.dir > 0) {
      for (const m of pack.list) {
        const gap = (m.x - p.x) * p.dir;
        if (!m.hp || gap < 0 || m.y < p.y - p.h || m.y - m.h > p.y) continue;
        const room = Math.max(0, gap - m.w * 0.42 - p.w * 0.55);
        if (room < Math.abs(stride)) stride = p.dir * room;
      }
    }
    p.x = clamp(p.x + stride, 24, width() - 40);
  }
  const previousY = p.y;
  if (!dash) {
    // Cut the remaining upward velocity once, preserving all heights
    // between a short tap and holding through the apex.
    if (p.hopping && !input.held.has('Space')) {
      p.vy *= p.airJump ? 0.57 : 0.68;
      p.hopping = false;
    }
    p.vy += dt * (p.vy < 0 ? 2020 : 2530);
    if (p.vy >= 0) p.hopping = false;
  }
  p.y += p.vy * dt;
  if (p.y < 72) {
    p.vy = 0;
    p.y = 72;
  }
  // A platform only catches feet crossing its top from above. Going up,
  // walking underneath and dropping through never snap to the upper path.
  p.platform = null;
  if (!p.diving && p.vy >= 0) {
    for (const deck of sceneArt.ledges) {
      if (p.x >= deck.x - 4 && p.x <= deck.x + deck.w + 4 && previousY <= deck.y && p.y >= deck.y) {
        p.platform = deck;
        break;
      }
    }
  }
  const floor = p.platform?.y ?? ground(p.x);
  if (p.y >= floor) {
    if (p.diving) {
      spark(p.x, floor - 3, '#aff5ff', 10);
      p.diving = false;
    }
    p.airJump = true;
    if (!p.onFloor) {
      if (p.vy > 265) {
        p.sink = 0.067;
        sound.play('land');
        heel(p.x, floor, p.dir, 4);
        heel(p.x, floor, -p.dir, 3);
      }
      p.steps = 17;
    } else if (p.action === 'run') {
      const before = p.steps;
      p.steps += Math.abs(p.x - start);
      if (Math.floor((before + 17) / 34) !== Math.floor((p.steps + 17) / 34)) {
        heel(p.x + 2 * p.dir, floor, p.dir, 1);
        sound.play('step');
      }
    }
    p.vy = 0;
    p.y = floor;
    p.onFloor = true;
    p.grace = 0.088;
  } else p.onFloor = false;
  if (dash && Math.abs(p.x - p.dashFrom) >= p.trail && p.x !== start) {
    shades.push({ x: p.x, y: p.y, dir: p.dir, action: 'dash', onFloor: p.onFloor, age: p.age, ttl: 0.248 });
    p.trail += 22;
  }
}
function nearestFoe(x, dir = 0) {
  let nearest,
    distance = Infinity;
  for (const m of pack.list) {
    const dx = m.x - x;
    if (!m.hp || (dir && dx * dir <= 0)) continue;
    if (Math.abs(dx) < distance) {
      nearest = m;
      distance = Math.abs(dx);
    }
  }
  return nearest;
}
function fight(dt) {
  const a = p.action;
  castArts(dt, p, bolts, pack, ground, room.width, spark);
  const move = moves[a];
  if (move && p.age >= move.first && p.age < move.last) {
    if (!p.fired) {
      p.fired = true;
      p.guard = 0.57;
      p.chain = (chain.indexOf(a) + 1) % chain.length;
    }
    if (!p.firedAim || p.diving) p.aim = aimCut();
    p.firedAim = true;
    const blade = strike(a, p.age, p);
    const weapon = weaponInfo(p.weapon);
    for (const m of pack.list) {
      if (!m.hp || p.hit.has(m)) continue;
      const y = contact(blade, p, m);
      if (y === undefined) continue;
      p.hit.add(m);
      const heavy = weapon.style === 'axe' || weapon.style === 'great';
      const finisher = a === 'thrust';
      const damage = Math.round(
        (p.power + move.extra) *
          weapon.power *
          (p.fireFeather ? 1.4 : 1) *
          (finisher ? 1.28 + p.third / 100 : 1) *
          (p.onFloor ? 1 : p.diving ? 1.65 : 1.3)
      );
      const burst = strikeMark(m, p, bolts, spark);
      pack.hurt(m, damage + burst, Math.sign(m.x - p.x) || p.dir, weapon.style === 'snow' && finisher, {
        x: p.x,
        y,
        blade: true,
        heavy: heavy || finisher,
        launch: !p.diving && a === 'rise' && p.aim < 1,
      });
      // Keep the remaining airtime of a glancing hit. A deliberate dive still goes down.
      if (p.hit.size === 1 && !p.onFloor && !p.diving && p.vy > 0) p.vy *= 0.54;
    }
  }
}
const cameraTarget = () => clamp(p.x - Math.round((canvas.width * 354) / 854), 0, width() - canvas.width);
function fitCamera() {
  // Frame Yuki more closely on narrow phones without scaling the physics.
  if (canvas.width === sceneWidth()) return;
  canvas.width = sceneWidth();
  cam = cameraTarget();
  world();
  hud();
}

function simulate(dt) {
  if (stop > 0) {
    stop -= dt;
    return;
  }
  clock += dt;
  p.age += dt * (moves[p.action] ? swingSpeed() : 1);
  for (let i = 0; i < p.cooldowns.length; i++) p.cooldowns[i] = Math.max(0, p.cooldowns[i] - dt);
  for (const key of timers) p[key] = Math.max(0, p[key] - dt);
  if (!p.keep) p.combo = 0;
  shake = Math.max(0, shake - dt);
  red = Math.max(0, red - dt);
  if (p.hp > 0 && !finish) {
    control();
    physical(dt);
    if (!outside) {
      fight(dt);
      if (
        drift?.tick(
          dt,
          p,
          input.held.has('KeyJ') || chain.includes(p.action) || p.action === 'cast' || p.action === 'storm'
        )
      )
        drift = undefined;
      loot.collect(p, (label) => {
        sound.play('short');
        journal.announce(label);
        spark(p.x, p.y - 30, '#ffdf98', 12);
      });
      const passed = quest.tick(p, pack.list, dt);
      party.tick(dt, p, pack.list);
      if (passed && p.hp > 0) {
        sound.play(room.boss ? 'win' : 'short');
        if (room.id === 29) {
          book.bookmark('ending');
          show('ending');
        } else go(room.id + 1, false, true);
        return;
      }
      if (room.id > 0 && p.x <= 25 && axis() < 0 && p.hp > 0) {
        go(room.id - 1, true, true);
        return;
      }
      if (book.data.pending && pack.list.length) {
        pack.list.length = 0;
        syncPouch();
        changeGear();
        journal.announce('✧ ' + book.item(room.id).name + '　·　' + book.item(room.id).bonus);
      } else if (p.hp > 0) pack.update(dt, p);
    }
  } else {
    if (!finish) {
      finish = 0.69;
      enter('lost');
      p.y = ground(p.x);
    }
    pack.fade(dt);
    bolts.length = 0;
    finish -= dt;
    if (finish <= 0) {
      show('lost');
      sound.play('lose');
      return;
    }
  }
  cam += (cameraTarget() - cam) * (1 - Math.exp(-dt * 11));
  for (const list of [shades, particles]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const v = list[i];
      v.ttl -= dt;
      if (v.ttl <= 0) {
        list.splice(i, 1);
        continue;
      }
      if (list === particles) {
        v.vy += v.g * dt;
        v.y += v.vy * dt;
        v.x += v.vx * dt;
      }
    }
  }
}
// The palette is fixed. Draw the same radial falloff in local coordinates
// so moving sparks and growing spells can reuse it at any radius.
const halos = new Map();
function halo(color) {
  if (!halos.has(color)) {
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.32, color + '7c');
    gradient.addColorStop(1, color + '00');
    halos.set(color, gradient);
  }
  return halos.get(color);
}
function glow(x, y, r, color, power) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = power;
  c.fillStyle = halo(color);
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function snow(x, y, size, a) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.strokeStyle = '#effeff';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    c.moveTo(0, 0);
    c.lineTo(0, size);
    c.moveTo(-size * 0.25, size * 0.78);
    c.lineTo(0, size * 0.53);
    c.lineTo(size * 0.25, size * 0.78);
    c.rotate(Math.PI / 3);
  }
  c.stroke();
  c.restore();
}
function afterglow() {
  cut(c, p);
  paintArts(c, p, bolts, clock, glow, snow, outside ? [] : pack.list);
  for (const v of particles) {
    const alpha = v.ttl / v.life;
    c.save();
    c.globalAlpha = Math.min(1, alpha * 2);
    if (v.text) {
      c.textAlign = 'center';
      c.font = 'bold italic 17px Georgia';
      c.lineWidth = 3;
      c.strokeStyle = '#0a0c11';
      c.strokeText(v.text, v.x, v.y);
      c.fillStyle = v.color;
      c.fillText(v.text, v.x, v.y);
    } else if (v.grass) {
      c.globalAlpha = 0.78 * alpha;
      c.fillStyle = v.color;
      c.fillRect(Math.round(v.x), Math.round(v.y), Math.ceil(4 * alpha), Math.ceil(2 * alpha));
    } else if (v.glow) {
      glow(v.x, v.y, 22 * alpha, v.color, alpha);
      c.translate(v.x, v.y);
      c.rotate(v.angle * v.dir);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha;
      c.fillStyle = v.color;
      const wide = (v.heavy ? 66 : 43) * Math.sqrt(alpha);
      for (const size of [wide, wide * 0.33]) {
        c.beginPath();
        c.moveTo(-size, 0);
        c.lineTo(0, -2.5 * alpha);
        c.lineTo(size, 0);
        c.lineTo(0, 2.5 * alpha);
        c.fill();
        c.rotate(Math.PI / 2);
      }
      c.lineWidth = 1.4 * alpha;
      c.strokeStyle = v.color;
      c.beginPath();
      c.arc(0, 0, (1 - alpha) * 18 + 3, 0, tau);
      c.stroke();
    } else {
      c.translate(v.x, v.y);
      c.rotate(Math.atan2(v.vy, v.vx));
      c.fillStyle = v.color;
      c.fillRect(0, 0, 1 + alpha * 5, 1.6);
    }
    c.restore();
  }
}
const mushrooms = [
  [623, 26],
  [640, 14],
  [931, 17],
  [1332, 21],
  [1727, 23],
  [2184, 32],
];
function actors(left) {
  const right = left + canvas.width;
  c.save();
  c.translate(-left, 0);
  if (!outside && !room.zone) {
    for (const [x, h] of mushrooms) {
      if (x + h < left || x - h > right) continue;
      c.drawImage(art.kinoko, x - h * 0.32, ground(x) - h, h * 0.63, h);
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = halo('#f8f98a');
    for (let i = 0; i < 28; i++) {
      const center = 47 + i * 81;
      if (center + 30 < left || center - 30 > right) continue;
      const x = center + Math.sin(clock * 1.3 + i * 7) * 26;
      const y = 313 - 34 * (1 + Math.cos(clock * 1.3 + i * 2));
      c.setTransform(4, 0, 0, 4, x - left, y);
      c.globalAlpha = 0.15 + 0.15 * Math.sin(i * 19 + clock * 3);
      c.fillRect(-1, -1, 2, 2);
    }
    c.restore();
  }
  if (!outside) {
    quest.paint(c, clock, left, right);
    roadside.paint(c, clock, p, left, right, opened(), mode === 'talk');
    party.paint(c, clock, left, right);
    pack.paint(c, clock, left, right);
    loot.paint(c, clock, p, left, right);
    drift?.paint(c, clock, glow);
  }
  if (town) town.people(c, clock, p);
  const current = running() && !finish && interaction();
  if (current) {
    if (talk.hidden) talk.hidden = false;
    if (talk.textContent !== current.label) talk.textContent = current.label;
    talk.style.left = clamp((100 * (current.x - left)) / canvas.width, 10, 90) + '%';
    talk.style.bottom =
      (100 * (canvas.height - current.y + (cave?.offsetY ?? 0) + current.h)) / canvas.width + 'cqw';
  } else if (!talk.hidden) talk.hidden = true;
  c.fillStyle = '#0a0c16a6';
  c.beginPath();
  const shadowY = p.platform?.y ?? ground(p.x);
  c.ellipse(p.x, shadowY, Math.max(3, 16 - 0.055 * (shadowY - p.y)), 3.5, 0, 0, tau);
  c.fill();
  for (const echo of shades) {
    const separation = clamp(Math.abs(p.x - echo.x) / 17, 0, 1);
    drawYuki(c, echo, clock, 0.67 * separation * (echo.ttl / 0.26) ** 1.25);
  }
  drawYuki(c, p, clock, 1, !!town);
  afterglow();
  if (p.casting === 4) combatEffects(c, p, snow, glow, clock);
  c.restore();
}
function world() {
  const offset = Math.max(0, Math.round(cam + shake * (stop > 0 ? 24 * p.dir : 22 * Math.sin(clock * 156))));
  cave?.follow(p);
  sceneArt.paint(c, offset, clock, actors, roadside.backdrop);
}
function hud() {
  if (red) {
    c.fillStyle = 'rgba(224,40,15,' + red * 0.62 + ')';
    c.fillRect(0, 0, 854, 404);
  }
  comboMark(c, p, clock, touch.matches);
  journal.track(quest, room.boss ? pack.list.at(-1) : null, cave, town);
  if (outside) {
    panel(p, kills, pack.list.length, 0);
    return;
  }
  const target =
    room.goal === 'escort' && quest.waiting
      ? quest.orb
      : book.data.pending || room.goal === 'escape' || room.goal === 'fire'
        ? (quest.lantern ?? room.width)
        : (room.goal === 'hunt' ? pack.list.at(-1) : nearestFoe(p.x))?.x;
  panel(p, kills, pack.list.length || kills, target === undefined ? 0 : Math.sign(target - p.x));
}
function state() {
  const { maxHp, xp, nextXp, level, combo, sp, power } = p;
  return {
    room: room.id,
    coins: book.data.coins,
    potions: { ...book.data.potions },
    ice: p.ice,
    storm: p.storm,
    door: book.data.pending,
    goal: room.goal,
    width: width(),
    inside: !!cave,
    town: town ? { name: town.name, places: town.places } : null,
    cave: cave ? { entry: cave.entry, exit: cave.exit, treasure: cave.treasure, opened: cave.opened } : null,
    chest: roadside.cache,
    finds: book.data.finds.length,
    interaction: interaction()?.kind,
    time: quest.elapsed,
    shard: quest.shard,
    shardY: quest.shardY,
    memory: quest.memory,
    orb: quest.orb,
    ledges: sceneArt.ledges,
    platform: !!p.platform,
    airJump: p.airJump,
    diving: p.diving,
    pickups: loot.drops.filter((d) => d.taken).length,
    floor: p.onFloor,
    dodge: p.dodge,
    lantern: quest.lantern,
    maxHp,
    xp,
    nextXp,
    level,
    combo,
    sp,
    power,
    mode,
    x: p.x,
    y: p.y,
    hp: p.hp,
    kills,
    total: pack.list.length,
    action: p.action,
    magic: p.cooldowns[p.skill],
    cooldowns: p.cooldowns,
    skill: p.skill,
    ultimate: p.ultimate,
    casting: p.casting,
    weapon: p.weapon,
    age: p.age,
    aim: p.aim,
    vy: p.vy,
    stop,
    foes: pack.list.map(({ x, y, hp, kind, state, move, role, phase, delay, age, boss, mark }) => ({
      mark: mark?.id,
      x,
      y,
      hp,
      kind,
      state,
      move,
      role,
      phase,
      delay,
      age,
      boss,
    })),
  };
}
function togglePause() {
  if (running()) show('pause');
  else if (['pause', 'local', 'market', 'cafe'].includes(mode)) show('play');
  else if (mode === 'talk' || mode === 'ending') journal.back();
}
function mute() {
  muted = !muted;
  sound.mute(muted);
  $('waves').setAttribute('d', muted ? 'M16 9l6 6m-6 0l6-6' : 'M16 8q4 4 0 8m3-11q7 7 0 14');
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  else document.documentElement.webkitRequestFullscreen?.();
}
function inputs() {
  const press = (code) => {
    sound.start();
    if (code === 'KeyP') return togglePause();
    if (code === 'KeyM') return mute();
    if (code === 'KeyF') return fullscreen();
    if (code === 'KeyR' && ['play', 'pause', 'lost'].includes(mode)) return go(room.id);
    if (!running()) {
      if (code === 'KeyE') journal.forward();
      return;
    }
    const spell = code === 'KeyK' ? p.skill : /^Digit[1-4]$/.test(code) ? Number(code[5]) - 1 : undefined;
    if (spell != null) code = 'KeyK';
    if (outside && ['KeyI', 'KeyJ', 'KeyK'].includes(code)) return;
    if (code === 'KeyE') return converse();
    if (code === 'KeyH') return usePotion('red');
    if (code === 'KeyB') return usePotion('blue');
    if (code === 'KeyQ' || code === 'KeyU') {
      const id = book.cycle(code === 'KeyQ' ? 0 : 1);
      changeGear();
      hud();
      journal.announce((id >= 4 ? 'I · ' : 'K · ') + artInfo(id, en).name, 1200);
      return;
    }
    if (code === 'KeyI' && p.sp < 100) {
      float(p.x, p.y - 73, 'SP ' + p.sp + ' / 100', '#d7f2ff');
      return;
    }
    if (['KeyA', 'KeyD', 'KeyW', 'ArrowUp'].includes(code)) return;
    // Preserve the direction of a quick tap during hit stop. The most recent
    // sword or spell tap occupies the single follow-up slot.
    const combo = code === 'KeyJ' || code === 'KeyK';
    if (combo) presses.delete(code === 'KeyJ' ? 'KeyK' : 'KeyJ');
    const link = combo && moves[p.action] ? (moves[p.action].link - p.age) / swingSpeed() : 0;
    presses.set(code, { dir: axis(), spell, until: clock + Math.max(combo ? 0.2 : 0.15, link + 1 / 60) });
  };
  input = controls(press, running);
  $('rail').onpointerdown = (e) => {
    if (!running() || touch.matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const id = spellAt(
      ((e.clientX - rect.left) * 854) / rect.width,
      ((e.clientY - rect.top) * 76) / rect.height,
      p
    );
    if (id != null) press(id < 4 ? 'Digit' + (id + 1) : 'KeyI');
  };
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('blur', clearInput);
  matchMedia('(orientation:portrait)').addEventListener('change', clearInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running()) show('pause');
  });
  talk.onclick = converse;
  $('sound').onclick = mute;
  $('music-level').oninput = (e) => sound.volume(Number(e.target.value) / 100);
  // Secondary contacts don't generate a click while another thumb is held.
  $('pause').onpointerdown = (e) => {
    if (!e.isPrimary) togglePause();
  };
  $('pause').onclick = togglePause;
  $('fs').onclick = fullscreen;
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
    $('fs').remove();
}
// Always simulate in 1/120 s steps. Resume from the present, without a backlog of paused time.
let frameId, last, debt;
function frame(now) {
  debt += clamp((now - last) / 1000, 0, 0.085);
  last = now;
  while (debt >= 1 / 120 && running()) {
    simulate(1 / 120);
    debt -= 1 / 120;
  }
  world();
  hud();
  if (running()) frameId = requestAnimationFrame(frame);
}
async function init() {
  if (book.fresh) preloadCover();
  const [scene, extra] = await Promise.all([loadArt(), book.data.room ? loadShores() : null]);
  shores = extra;
  art = Object.assign(scene.art, extra);
  planes = scene.planes;
  drawYuki = animator(scene.frames);
  panel = statusPanel(art, touch);
  sound = meadowAudio();
  journal = logbook(en, book, {
    go,
    start: readScene,
    resume: () => show('play'),
    replay: () => {
      book.replay();
      reset();
    },
    stage: (line) => {
      roadside.stage(line);
      world();
    },

    usePotion,
    vitals: () => ({ hp: p.hp, maxHp: p.maxHp, sp: p.sp }),
    rest: () => {
      p.hp = p.maxHp;
      p.sp = 100;
      sound.play('long');
      hud();
    },
    serve: () => {
      p.hp = Math.min(p.maxHp, p.hp + 15);
      sound.play('long');
      hud();
    },
    audio: () => sound.start(),
    cue: (id) => sound.play(id),
    art,
    changeGear,
  });
  inputs();
  canvas.width = sceneWidth();
  window.meadow = { state };
  reset(false, false, book.fresh);
  touch.addEventListener('change', fitCamera);
  portrait.addEventListener('change', fitCamera);
}
init().catch((e) => {
  $('status').textContent = en ? 'Game unavailable' : '游戏加载失败';
  $('again').hidden = false;
  $('again').textContent = en ? 'Reload' : '重新加载';
  $('again').onclick = () => location.reload();
  $('volume').hidden = true;
  throw e;
});
