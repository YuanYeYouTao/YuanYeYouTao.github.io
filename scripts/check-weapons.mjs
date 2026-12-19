// Start with the weapon collection unlocked. Equip via the bag, then drive the
// same keyboard controls on a fixed clock so each row shows the same exercise.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const url = process.argv.slice(2).find((x) => !x.startsWith('--')) || 'http://127.0.0.1:4321';
const safari = process.argv.includes('--webkit');
const out = '.astro/weapons/' + (safari ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [],
  results = [],
  idle = new Set();
const ids = Array.from({ length: 10 }, (_, index) => 3 * index);
try {
  const page = await browser.newPage({ viewport: { width: 1260, height: 760 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((relics) => {
    localStorage.setItem(
      'yuki:star-sea:2',
      JSON.stringify({
        room: 0,
        cleared: 0,
        seen: [0],
        memories: [],
        gear: [null, null, null],
        relics,
      })
    );
    let seq = 0,
      now = 0;
    const q = new Map(),
      real = performance.now.bind(performance);
    performance.now = () => (window.meadow ? now : real());
    window.requestAnimationFrame = (f) => {
      q.set(++seq, f);
      return seq;
    };
    window.cancelAnimationFrame = (id) => q.delete(id);
    window.step = () => {
      now += 1000 / 60;
      const frames = [...q.values()];
      q.clear();
      for (const frame of frames) frame(now);
      return meadow.state();
    };
  }, ids);
  await page.goto(url.startsWith('file:') ? url : new URL('/play/', url).href);
  await page.waitForFunction(() => !!window.meadow, null, { polling: 25 });
  for (const id of [null, ...ids]) {
    const row = await page.evaluate((id) => {
      const click = (s) => document.querySelector(s).click();
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
      const tap = (code) => {
        key(code, true);
        key(code, false);
      };
      let name = '起始';
      if (id !== null) {
        click('#pause');
        click('#bag');
        click('[data-item="' + id + '"]');
        name = document.querySelector('.a-title').firstChild.textContent;
        click('#equip');
        click('#bag');
        click('#again');
      }
      const world = document.querySelector('#world');
      const w = 280,
        h = 182,
        at = id === null ? 0 : 1 + id / 3;
      if (!at) {
        window.sheet = document.createElement('canvas');
        sheet.width = w * 6;
        sheet.height = h * 11;
      }
      const c = sheet.getContext('2d');
      const capture = (col, s) =>
        c.drawImage(
          world,
          Math.round(s.x) - 102,
          Math.round(s.y) - (col === 5 ? 80 : col === 4 ? 161 : 129),
          w,
          h,
          col * w,
          at * h,
          w,
          h
        );
      tap('KeyR');
      let s = step();
      capture(0, s);
      c.font = 'bold 14px sans-serif';
      c.fillStyle = '#141832';
      c.fillRect(0, at * h, 100, 23);
      c.fillStyle = '#ffefa8';
      c.fillText(name, 7, at * h + 17);
      const still = document.createElement('canvas');
      still.width = 130;
      still.height = 86;
      still.getContext('2d').drawImage(world, s.x, s.y - 72, 130, 86, 0, 0, 130, 86);
      const equipped = s.weapon;
      key('KeyJ', true);
      const trace = [];
      for (let f = 0; f < 80; f++) {
        s = step();
        if (s.action === 'slash' && trace.length === 3) break;
        if (!['slash', 'rise', 'thrust'].includes(s.action) || s.action === trace.at(-1)?.action) continue;
        if (s.age >= 0.12) {
          trace.push({ action: s.action, f });
          capture(trace.length, s);
        }
      }
      key('KeyJ', false);
      tap('KeyR');
      key('Space', true);
      key('KeyW', true);
      key('KeyJ', true);
      let up = false,
        down = false;
      for (let f = 0; f < 20; f++) {
        s = step();
        if (!s.floor && s.aim === -1 && s.action === 'slash' && s.age >= 0.1 && !up) {
          capture(4, s);
          up = true;
        }
        if (up && s.action === 'rise') break;
      }
      key('KeyW', false);
      key('Space', false);
      tap('KeyS');
      for (let f = 0; f < 20; f++) {
        s = step();
        if (s.floor) break;
        if (s.aim === 1 && s.diving && s.age >= 0.08 && s.age < 0.15) {
          capture(5, s);
          down = true;
          break;
        }
      }
      key('KeyJ', false);
      tap('KeyR');
      key('KeyD', true);
      for (let f = 0; f < 240; f++) {
        s = step();
        if (s.foes.some((m) => m.x - s.x <= 185)) break;
      }
      key('KeyJ', true);
      let first;
      for (let f = 0; f < 210; f++) {
        const previous = s.foes;
        s = step();
        if (s.combo && first === undefined) {
          const hit = s.foes.find((m, i) => m.hp < previous[i]?.hp);
          if (hit) first = Math.round(hit.x - s.x);
        }
        if (s.kills) break;
      }
      key('KeyJ', false);
      key('KeyD', false);
      return { id, name, equipped, trace, up, down, first, kills: s.kills, still: still.toDataURL() };
    }, id);
    idle.add(row.still);
    delete row.still;
    results.push(row);
  }
  const image = await page.evaluate(() => sheet.toDataURL('image/png').split(',')[1]);
  await writeFile(out + '/moves.png', Buffer.from(image, 'base64'));
  await writeFile(out + '/results.json', JSON.stringify({ errors, results }, null, 2));
  assert.deepEqual(errors, []);
  assert.equal(idle.size, results.length, 'Equipped weapons must render differently in hand');
  for (const row of results) {
    assert.equal(row.equipped, row.id);
    assert.deepEqual(
      row.trace.map((m) => m.action),
      ['slash', 'rise', 'thrust'],
      row.name
    );
    assert.ok(row.up && row.down && row.kills, JSON.stringify(row));
  }
  console.table(results.map(({ name, first, kills, trace }) => ({ name, first, kills, finisher: trace[2].f })));
} finally {
  await browser.close();
}
