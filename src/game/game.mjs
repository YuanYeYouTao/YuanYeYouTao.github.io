import { statusPanel } from './status.mjs';
import { combatEffects, comboMark } from './effects.mjs';
import { loadArt } from './assets.mjs';
import { moves, strike, cut, contact } from './blade.mjs';
import { animator } from './yuki.mjs';
import { meadowAudio } from './meadow-audio.mjs';
import { creatures } from './critters.mjs';
const en = document.documentElement.lang === 'en';
const $ = (id) => document.getElementById(id);
const canvas = $('world'),
  c = canvas.getContext('2d', { alpha: false });
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  tau = 2 * Math.PI;
const ground = (x) =>
  x < 265
    ? 336
    : x < 393
      ? 315
      : x < 865
        ? 336
        : x < 1021
          ? 322
          : x < 1287
            ? 336
            : x < 1560
              ? 313
              : x < 1791
                ? 336
                : x < 1901
                  ? 315
                  : 336;
let art, planes;
let sound;
const held = new Set(),
  presses = new Map();
const timers = ['boost', 'keep', 'safe', 'magic', 'dodge', 'skid', 'sink', 'guard', 'grace'];
const chain = Object.keys(moves);
const active = {
  storm: 0.92,
  ...Object.fromEntries(chain.map((action) => [action, moves[action].end])),
  dash: 0.15,
  cast: 0.48,
  hurt: 0.22,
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
function reset() {
  p = {
    x: 138,
    y: 336,
    w: 22,
    h: 60,
    vx: 0,
    vy: 0,
    hp: 100,
    maxHp: 100,
    level: 1,
    xp: 0,
    nextXp: 30,
    power: 17,
    combo: 0,
    sp: 0,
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
  pack = creatures(art, ground, event);
  held.clear();
  presses.clear();
  bolts.length = particles.length = shades.length = 0;
  clock = cam = kills = shake = stop = red = finish = 0;
  show('play');
}
function show(next) {
  const playing = mode === 'play';
  mode = next;
  const play = next === 'play';
  $('veil').hidden = play;
  $('tools').style.visibility = play ? 'visible' : 'hidden';
  $('pad').style.visibility = play ? 'visible' : 'hidden';
  $('again').style.display = 'grid';
  $('again').hidden = false;
  sound.scene(next);
  if (play) {
    if (!playing) {
      debt = 0;
      last = performance.now();
      frame(last);
    }
    return;
  }
  cancelAnimationFrame(frameId);
  held.clear();
  presses.clear();
  document.querySelectorAll('#pad button').forEach((b) => b.classList.remove('active'));
  $('status').textContent = next === 'pause' ? 'Y U K I' : kills + '  /  ' + pack.list.length;
  $('veil').querySelector('h1').textContent = (
    en
      ? { pause: 'Paused', won: 'Meadow cleared', lost: 'Yuki fell' }
      : { pause: '暫停', won: '討伐完成', lost: 'Yuki 倒下了' }
  )[next];
  $('again').textContent =
    next === 'pause' ? (en ? 'Resume · P' : '繼續 · P') : en ? 'Try again · R' : '再玩一次 · R';
}
function enter(name) {
  p.action = name;
  p.age = 0;
  p.fired = false;
  p.hit = new Set();
}
function damage(amount, x) {
  if (p.safe > 0 || p.hp <= 0) return false;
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
function event(type, x, y, dmg, labelY = y) {
  if (type === 'tell' || type === 'danger') return;
  if (type === 'down') {
    p.xp += dmg;
    if (p.xp >= p.nextXp) {
      p.xp -= p.nextXp;
      p.nextXp += 20;
      p.level++;
      p.power += 3;
      p.maxHp += 16;
      p.hp = Math.min(p.maxHp, p.hp + 28);
      p.boost = 1.38;
      sound.play('magic');
    }
    kills++;
    sound.play('down');
    spark(x, y, '#ebdc83', 15, 91);
    if (kills === pack.list.length) finish = 1.65;
    return;
  }
  p.combo++;
  p.keep = 1.6;
  if (p.action !== 'storm') p.sp = Math.min(100, p.sp + 18);
  const frost = type === 'cold';
  shake = Math.max(shake, 0.083);
  // One beat per cut, even when a second target catches its tip a tick later.
  if (frost || p.hit.size === 1) stop = p.action === 'storm' ? 0.016 : frost ? 0.025 : moves[p.action].freeze;
  sound.play(type);
  spark(x, y, frost ? '#7adeff' : '#ffcf75', 14);
  particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    g: 0,
    ttl: 0.16,
    life: 0.16,
    glow: true,
    heavy: !frost && p.action === 'thrust',
    color: frost ? '#98eaff' : '#ffe7af',
  });
  float(x, labelY - 19, String(dmg), frost ? '#aaf2ff' : '#ffedab');
}
function attack(kind) {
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
      ttl: 0.26,
    });
  enter(kind);
  sound.play(kind === 'cast' || kind === 'storm' ? 'magic' : kind);
  if (kind === 'storm') {
    p.sp = 0;
    p.safe = 1;
    p.waves = 0;
  }
  if (kind === 'dash') {
    p.safe = Math.max(p.safe, 0.225);
    p.dodge = 0.77;
    p.vy = 0;
    p.hopping = false;
    p.trail = 22;
    p.dashFrom = p.x;
    if (p.onFloor) heel(p.x, p.y, p.dir, 5);
  }
  if (kind === 'cast') p.magic = 2;
}
const speed = 210;
const axis = () => Number(held.has('KeyD')) - Number(held.has('KeyA'));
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
  if (presses.has('Space') && p.grace > 0) {
    presses.delete('Space');
    p.vy = -552;
    p.hopping = true;
    p.onFloor = false;
    p.grace = p.sink = p.skid = 0;
    sound.play('jump');
    heel(p.x, p.y, p.dir, 4);
    heel(p.x, p.y, -p.dir, 2);
  }
  const move = moves[p.action];
  const next =
    presses.has('KeyK') && !p.magic ? 'KeyK' : presses.has('KeyJ') || held.has('KeyJ') ? 'KeyJ' : null;
  if (next && (!active[p.action] || (move && p.age >= move.link))) {
    p.dir = presses.get(next)?.dir || dx || p.dir;
    presses.delete(next);
    attack(next === 'KeyK' ? 'cast' : chain[p.guard ? p.chain : 0]);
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
    // Commit the feet during contact; forward input lengthens the step.
    // A stationary swing moves one foot, not a full running stride.
    const q = (p.age - cut.first + 0.04) / 0.104;
    const drive = cut.drive + (dx === p.dir ? 12 : dx ? -cut.drive : 0);
    p.vx = q > 0 && q < 1 ? (p.dir * drive * Math.sin(q * Math.PI) * Math.PI) / 0.208 : 0;
  } else if (p.action === 'cast') p.vx = dx * 32;
}
function physical(dt) {
  const dash = p.action === 'dash',
    start = p.x;
  if (p.action === 'hurt') p.vx *= Math.exp(-dt * 9);
  if (dash) {
    const q = clamp((p.age + dt) / active.dash, 0, 1);
    p.x = clamp(p.dashFrom + p.dir * 89 * (1 - (1 - q) ** 1.48), 24, 2260);
  } else {
    let stride = p.vx * dt;
    if (p.onFloor && moves[p.action] && stride) {
      for (const m of pack.list) {
        const gap = (m.x - p.x) * p.dir;
        if (!m.hp || gap < 0 || m.y < p.y - p.h || m.y - m.h > p.y) continue;
        const room = Math.max(0, gap - m.w * 0.42 - p.w * 0.55);
        if (room < Math.abs(stride)) stride = p.dir * room;
      }
    }
    p.x = clamp(p.x + stride, 24, 2260);
  }
  const floor = ground(p.x);
  if (!dash) {
    // Cut the remaining upward velocity once, preserving all heights
    // between a short tap and holding through the apex.
    if (p.hopping && !held.has('Space')) {
      p.vy *= 0.64;
      p.hopping = false;
    }
    p.vy += dt * (p.vy < 0 ? 1510 : 1840);
    if (p.vy >= 0) p.hopping = false;
  }
  p.y += p.vy * dt;
  if (p.y >= floor) {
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
  if (a === 'storm' && p.waves < 4 && p.age > 0.16 + 0.176 * p.waves) {
    p.waves++;
    for (const m of pack.list)
      if (m.hp && Math.abs(m.x - p.x) < 225) {
        pack.hurt(m, p.power + 3, Math.sign(m.x - p.x) || 1, true);
      }
  }
  if (a === 'cast' && p.age >= 0.175 && !p.fired) {
    p.fired = true;
    const x = p.x + 20 * p.dir,
      y = p.y - 34;
    bolts.push({ x, y, dir: p.dir, ttl: 0.8, hit: new Set() });
    spark(x, y, '#87dfff', 9, 64);
  }
  const move = moves[a];
  if (move && p.age >= move.first && p.age < move.last) {
    if (!p.fired) {
      p.fired = true;
      p.guard = 0.57;
      p.chain = (chain.indexOf(a) + 1) % chain.length;
    }
    const blade = strike(a, p.age);
    for (const m of pack.list) {
      if (!m.hp || p.hit.has(m)) continue;
      const y = contact(blade, p, m);
      if (y === undefined) continue;
      p.hit.add(m);
      pack.hurt(m, p.power + move.extra, p.dir, false, { x: p.x, y });
    }
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.x += dt * b.dir * 548;
    b.ttl -= dt;
    const nearest = nearestFoe(b.x, b.dir);
    const y = nearest ? nearest.y - nearest.h * 0.47 : ground(b.x) - 22;
    b.y += clamp(y - b.y, -dt * 186, dt * 186);
    for (const m of pack.list)
      if (
        m.hp &&
        !b.hit.has(m) &&
        Math.abs(m.x - b.x) < m.w * 0.5 + 12 &&
        b.y > m.y - m.h - 15 &&
        b.y < m.y + 9
      ) {
        b.hit.add(m);
        pack.hurt(m, p.power + 18, b.dir, true, b);
      }
    if (b.ttl <= 0 || b.x <= 0 || b.x >= 2300) bolts.splice(i, 1);
  }
}
function simulate(dt) {
  if (stop > 0) {
    stop -= dt;
    return;
  }
  clock += dt;
  p.age += dt;
  for (const key of timers) p[key] = Math.max(0, p[key] - dt);
  if (!p.keep) p.combo = 0;
  shake = Math.max(0, shake - dt);
  red = Math.max(0, red - dt);
  if (p.hp > 0 && !finish) {
    control();
    physical(dt);
    fight(dt);
    pack.update(dt, p);
  } else {
    if (!finish) {
      finish = 0.69;
      enter('lost');
      p.y = ground(p.x);
    }
    bolts.length = 0;
    if (p.hp > 0) {
      // Let the last swing or spell complete on its own clock during the victory delay.
      if (p.age >= active[p.action]) enter('idle');
      pack.update(dt, p);
    }
    if (kills === pack.list.length && p.action !== 'won' && finish < 0.51) enter('won');
    if (!p.onFloor && p.hp > 0) {
      p.vx = 0;
      physical(dt);
    }
    finish -= dt;
    if (finish <= 0) {
      show(p.hp > 0 ? 'won' : 'lost');
      sound.play(p.hp > 0 ? 'win' : 'lose');
      return;
    }
  }
  cam += (clamp(p.x - 354, 0, 1446) - cam) * (1 - Math.exp(-dt * 11));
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
function glow(x, y, r, col, power) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = power;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(0.32, col + '7c');
  g.addColorStop(1, col + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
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
  if (p.action === 'cast' && p.age < 0.37) {
    const q = Math.sin((p.age / 0.37) * Math.PI);
    const x = p.x + 24 * p.dir;
    glow(x, p.y - 33, 33 * q + 0.01, '#6acaff', q * 0.69);
    snow(x, p.y - 33, 13 * q, p.age * 3);
  }
  for (const b of bolts) {
    c.save();
    c.translate(b.x, b.y);
    c.scale(b.dir, 1);
    for (let i = 0; i < 8; i++)
      glow(-i * 5, Math.sin(i * 1.5 + clock * 23) * i * 0.66, 14 - i, '#54cfff', 0.92 - i / 10);
    snow(0, 0, 11, clock * 7);
    c.restore();
  }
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
      c.rotate(v.heavy ? -0.03 : -0.49);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha;
      c.fillStyle = v.color;
      const wide = (v.heavy ? 43 : 26) * alpha;
      for (const size of [wide, wide * 0.55]) {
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
  for (const [x, h] of mushrooms) {
    if (x + h < left || x - h > right) continue;
    c.drawImage(art.kinoko, x - h * 0.32, ground(x) - h, h * 0.63, h);
  }
  for (let i = 0; i < 28; i++) {
    const center = 47 + i * 81;
    if (center + 30 < left || center - 30 > right) continue;
    const x = center + Math.sin(clock * 1.3 + i * 7) * 26;
    const y = 313 - 34 * (1 + Math.cos(clock * 1.3 + i * 2));
    glow(x, y, 4, '#f8f98a', 0.15 + 0.15 * Math.sin(i * 19 + clock * 3));
  }
  pack.paint(c, clock, left, right);
  c.fillStyle = '#0a0c16a6';
  c.beginPath();
  c.ellipse(p.x, ground(p.x), 16 - 0.067 * (ground(p.x) - p.y), 3.5, 0, 0, tau);
  c.fill();
  for (const echo of shades) {
    const separation = clamp(Math.abs(p.x - echo.x) / 17, 0, 1);
    drawYuki(c, echo, clock, 0.67 * separation * (echo.ttl / 0.26) ** 1.25);
  }
  drawYuki(c, p, clock);
  afterglow();
  combatEffects(c, p, snow, glow, clock);
  c.restore();
}
function world() {
  const offset = Math.max(0, Math.round(cam + shake * 24 * Math.sin(clock * 156)));
  for (const [plane, speed, w, h] of planes) {
    if (speed > 1) actors(offset);
    c.drawImage(plane, -Math.round(offset * speed), 0, w, h);
  }
}
function hud() {
  if (red) {
    c.fillStyle = 'rgba(224,40,15,' + red * 0.62 + ')';
    c.fillRect(0, 0, 854, 404);
  }
  comboMark(c, p, clock);
  const closest = nearestFoe(p.x);
  panel(p, kills, pack.list.length, closest ? Math.sign(closest.x - p.x) : 0);
}
function state() {
  const { maxHp, xp, nextXp, level, combo, sp, power } = p;
  return {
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
    magic: p.magic,
    foes: pack.list.map(({ x, y, hp, kind }) => ({ x, y, hp, kind })),
  };
}
function togglePause() {
  if (mode === 'play') show('pause');
  else if (mode === 'pause') show('play');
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
  const alias = {
    ArrowRight: 'KeyD',
    ArrowLeft: 'KeyA',
    ArrowUp: 'Space',
    KeyW: 'Space',
    ShiftLeft: 'KeyL',
    ShiftRight: 'KeyL',
    Escape: 'KeyP',
  };
  const keys = ['KeyD', 'KeyA', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyP', 'KeyR', 'KeyM', 'KeyF'];
  function push(code) {
    sound.start();
    if (code === 'KeyP') return togglePause();
    if (code === 'KeyM') return mute();
    if (code === 'KeyF') return fullscreen();
    if (code === 'KeyR') return reset();
    if (mode !== 'play') return;
    if (code === 'KeyI' && p.sp < 100) {
      float(p.x, p.y - 73, 'SP ' + p.sp + ' / 100', '#d7f2ff');
      return;
    }
    held.add(code);
    if (code === 'KeyA' || code === 'KeyD') return;
    // Preserve the direction of a quick tap during hit stop. The most recent
    // sword or spell tap occupies the single follow-up slot.
    const combo = code === 'KeyJ' || code === 'KeyK';
    if (combo) presses.delete(code === 'KeyJ' ? 'KeyK' : 'KeyJ');
    const link = combo && moves[p.action] ? moves[p.action].link - p.age : 0;
    presses.set(code, { dir: axis(), until: clock + Math.max(0.15, link + 1 / 120) });
  }
  addEventListener('keydown', (e) => {
    if (e.target === $('music-level') && e.code.startsWith('Arrow')) return;
    const key = alias[e.code] || e.code;
    if (e.metaKey || e.ctrlKey || e.altKey || !keys.includes(key)) return;
    e.preventDefault();
    if (!e.repeat) push(key);
  });
  addEventListener('keyup', (e) => held.delete(alias[e.code] || e.code));
  for (const el of document.querySelectorAll('[data-key]')) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('active');
      push(el.dataset.key);
    });
    el.addEventListener('lostpointercapture', () => {
      el.classList.remove('active');
      held.delete(el.dataset.key);
    });
  }
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('blur', () => {
    held.clear();
    presses.clear();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play') show('pause');
  });
  $('sound').onclick = mute;
  $('music-level').oninput = (e) => sound.volume(Number(e.target.value) / 100);
  $('pause').onclick = togglePause;
  $('fs').onclick = fullscreen;
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
    $('fs').remove();
  $('again').onclick = () => {
    sound.start();
    if (mode === 'pause') show('play');
    else reset();
  };
}
// Always simulate in 1/120 s steps. Resume from the present, without a backlog of paused time.
let frameId, last, debt;
function frame(now) {
  debt += clamp((now - last) / 1000, 0, 0.085);
  last = now;
  while (debt >= 1 / 120 && mode === 'play') {
    simulate(1 / 120);
    debt -= 1 / 120;
  }
  world();
  hud();
  if (mode === 'play') frameId = requestAnimationFrame(frame);
}
async function init() {
  const scene = await loadArt();
  art = scene.art;
  planes = scene.planes;
  drawYuki = animator(scene.frames);
  panel = statusPanel(art);
  sound = meadowAudio();
  inputs();
  window.meadow = { state };
  reset();
}
init().catch((e) => {
  $('status').textContent = en ? 'Game unavailable' : '遊戲載入失敗';
  $('again').hidden = false;
  $('again').textContent = en ? 'Reload' : '重新載入';
  $('again').onclick = () => location.reload();
  $('volume').hidden = true;
  throw e;
});
