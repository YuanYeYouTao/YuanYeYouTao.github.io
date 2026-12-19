// npm run preview; node scripts/check-budget.mjs http://127.0.0.1:4321 before
// Repeat with "after" against the next build. No network shaping or frame-time gate.
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const [root = 'http://127.0.0.1:4321', label = 'after'] = process.argv.slice(2);
const out = '.astro/budget/' + label;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const viewport = { width: 1280, height: 760 };
const data = {
  date: new Date(),
  root,
  chrome: browser.version(),
  viewport,
  loads: [],
  fights: [],
  live: [],
  errors: [],
};
const save = () => writeFile(out + '/results.json', JSON.stringify(data, null, 2));
function summary(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const round = (n) => Number(n.toFixed(3));
  const pct = (p) => round(sorted[Math.ceil(p * samples.length) - 1]);
  return {
    count: samples.length,
    mean: round(samples.reduce((a, b) => a + b, 0) / samples.length),
    median: pct(0.5),
    p95: pct(0.95),
    p99: pct(0.99),
    max: pct(1),
  };
}
async function inspect(page, tag) {
  await page.waitForFunction(() => window.firstReady != null);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
  const result = await page.evaluate(() => {
    const { room, mode } = meadow.state();
    const entries = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ];
    const files = entries
      .filter((e) => /^https?:/.test(e.name))
      .map((e) => ({
        file: new URL(e.name).pathname,
        initiator: e.initiatorType,
        transfer: e.transferSize,
        encoded: e.encodedBodySize,
        decoded: e.decodedBodySize,
        start: Math.round(e.startTime),
        end: Math.round(e.responseEnd),
      }));
    return {
      room: room + 1,
      mode,
      readyMs: Math.round(window.firstReady),
      fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      transferred: files.reduce((s, e) => s + e.transfer, 0),
      files,
    };
  });
  data.loads.push({ tag, ...result });
  const names = result.files.map((e) => e.file);
  console.log(tag, result.readyMs, 'ms', result.transferred, 'B', names.join(' '));
  await page.screenshot({ path: out + '/' + tag + '.png' });
  await save();
  assert.equal(names.filter((s) => s.includes('meadow-visuals')).length, 1);
  assert.equal(names.filter((s) => s.includes('meadow-shores')).length, Number(result.room > 1));
  assert.ok(!names.some((s) => /meadow-(aac|ogg)|souvenir/.test(s)));
  assert.equal(new Set(names).size, names.length, 'duplicate startup requests');
}

// Keep the normal browser clock for a short run, separate from the batched samples.
// The gap between callbacks includes the browser's scheduling and presentation cadence.
async function live() {
  const key = (code, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  const tap = (code) => {
    key(code, true);
    key(code, false);
  };
  tap('KeyP');
  const raf = window.requestAnimationFrame;
  const gaps = [],
    callbacks = [];
  let last,
    engaged = false;
  return new Promise((resolve) => {
    window.requestAnimationFrame = (fn) =>
      raf((time) => {
        const start = performance.now();
        fn(time);
        callbacks.push(Number((performance.now() - start).toFixed(3)));
        if (last !== undefined) gaps.push(Number((time - last).toFixed(3)));
        last = time;
        const s = meadow.state();
        if (!engaged && s.foes.some((f) => f.hp > 0 && Math.abs(f.x - s.x) < 175)) {
          tap('KeyK');
          key('KeyJ', true);
          engaged = true;
        }
        if (callbacks.length === 96 || s.mode !== 'play') {
          window.requestAnimationFrame = raf;
          key('KeyD', false);
          key('KeyJ', false);
          resolve({ room: s.room + 1, x: Math.round(s.x), kills: s.kills, engaged, callbacks, gaps });
        }
      });
    tap('KeyR');
    key('KeyD', true);
  });
}

// Advance the real loop at 60 Hz. Only time the browser's frame callbacks;
// the controller, snapshots and synthetic clock are outside the interval.
function fight(instrument) {
  const key = (code, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  const tap = (code) => {
    key(code, true);
    key(code, false);
  };
  if (meadow.state().mode === 'play') tap('KeyP');
  const pending = new Map();
  let seq = 0;
  window.requestAnimationFrame = (f) => {
    pending.set(++seq, f);
    return seq;
  };
  window.cancelAnimationFrame = (id) => pending.delete(id);
  const calls = {};
  if (instrument) {
    const proto = CanvasRenderingContext2D.prototype;
    for (const name of [
      'drawImage',
      'fillRect',
      'fillText',
      'stroke',
      'fill',
      'arc',
      'save',
      'clip',
      'createLinearGradient',
      'createRadialGradient',
    ]) {
      const orig = proto[name];
      proto[name] = function (...args) {
        const key = (this.canvas.id || 'offscreen') + '.' + name;
        calls[key] = (calls[key] || 0) + 1;
        return orig.apply(this, args);
      };
    }
  }
  tap('KeyR');
  let now = performance.now();
  const samples = [],
    actions = {},
    held = new Set();
  function set(code, on) {
    if (held.has(code) === on) return;
    if (on) held.add(code);
    else held.delete(code);
    key(code, on);
  }
  let s = meadow.state();
  for (let i = 0; i < 360 && s.mode === 'play' && !s.door; i++) {
    const near = s.foes.filter((f) => f.hp > 0).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
    const dx = (near?.x ?? s.width) - s.x;
    set('KeyD', dx > 36);
    set('KeyA', dx < -34);
    set('KeyJ', Math.abs(dx) < 98);
    if (s.sp === 100 && Math.abs(dx) < 180) tap('KeyI');
    else if (!s.magic && Math.abs(dx) < 290 && i % 6 === 0) tap('KeyK');
    now += 1000 / 60;
    const frames = [...pending.values()];
    pending.clear();
    const start = performance.now();
    for (const cb of frames) cb(now);
    samples.push(Number((performance.now() - start).toFixed(3)));
    s = meadow.state();
    actions[s.action] = (actions[s.action] || 0) + 1;
  }
  for (const code of held) key(code, false);
  return {
    samples,
    actions,
    calls,
    room: s.room + 1,
    kills: s.kills,
    x: Math.round(s.x),
    hp: s.hp,
    mode: s.mode,
  };
}

try {
  for (const id of [0, 28, 29]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => data.errors.push(error.message));
    await page.addInitScript((room) => {
      if (room)
        localStorage.setItem(
          'yuki:star-sea:2',
          JSON.stringify({
            room,
            cleared: room,
            unlocked: room,
            seen: [room],
            memories: [],
            gear: [null, null, null],
          })
        );
      requestAnimationFrame(function check() {
        if (window.meadow) window.firstReady = performance.now();
        else requestAnimationFrame(check);
      });
    }, id);
    await page.goto(new URL('/play/', root).href, { waitUntil: 'domcontentloaded' });
    await inspect(page, id ? 'room-' + (id + 1) : 'title');
    if (!id) {
      await page.click('#again');
      await page.click('#skip');
      await page.waitForFunction(() => meadow.state().mode === 'play');
      await page.reload();
      await inspect(page, 'room-1-resume');
    }
    const natural = await page.evaluate(live);
    const timing = { callbackMs: summary(natural.callbacks), intervalMs: summary(natural.gaps) };
    data.live.push({ ...natural, ...timing });
    console.log('Native RAF', id + 1, timing, 'engaged', natural.engaged);
    for (let run = 0; run < 4; run++) {
      const profile = run === 3;
      const result = await page.evaluate(fight, profile);
      assert.equal(result.room, id + 1);
      const stats = summary(result.samples);
      data.fights.push({ run: run + 1, profile, stats, ...result });
      console.log(result.room, profile ? result.calls : stats, result.kills, result.actions);
      if (!run) await page.screenshot({ path: out + '/combat-' + (id + 1) + '.png' });
    }
    const all = data.fights.filter((r) => r.room === id + 1 && !r.profile);
    const stats = summary(all.flatMap((r) => r.samples));
    console.log('Room', id + 1, 'callback ms', stats);
    data['room' + (id + 1)] = stats;
    await save();
    await page.close();
  }
  assert.deepEqual(data.errors, []);
} finally {
  await browser.close();
  await save();
}
