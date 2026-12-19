// node scripts/check-hollows.mjs http://127.0.0.1:4321 [--webkit]
// Each line names the shelves visited on the way to the chest and back up
// to the exit. Numbers index meadow.state().ledges, from zero. No teleports.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const mobile = process.argv.includes('--webkit');
const root = process.argv.slice(2).find((v) => !v.startsWith('--')) ?? 'http://127.0.0.1:4321';
const file = root.startsWith('file:');
const dest = '.astro/hollows/' + (file ? 'offline-' : '') + (mobile ? 'webkit' : 'chrome');
const twice = (shelf) => ({ shelf });
const routes = [
  [
    [0, 1, 2, twice(5)],
    [twice(3), 4, 6],
  ],
  [
    [0, twice(1), twice(2), twice(5), 7],
    [2, twice(3), twice(4), twice(8)],
  ],
  [
    [twice(0), twice(2), 3, 4, twice(10)],
    [twice(5), twice(6), 7, 11],
  ],
  [
    [0, twice(1), twice(8)],
    [twice(3), twice(4), twice(5), twice(6), 9],
  ],
  [
    [0, 1, twice(2), twice(8), twice(9), twice(10)],
    [twice(8), 2, twice(3), twice(4), twice(5), twice(6), 11],
  ],
  [[0, twice(1), twice(2), twice(3), twice(4), twice(5), twice(6), twice(12), 11], [12]],
];
function checkpoint(room) {
  localStorage.setItem(
    'yuki:star-sea:2',
    JSON.stringify({ room, cleared: room, seen: [room], memories: [], gear: [null, null, null] })
  );
  // Play exactly the requested number of 120 Hz physics ticks. Only browser
  // time is advanced. Input, collision, rewards, and drawing use the real game.
  let now = 0,
    seq = 0;
  const frames = new Map();
  const real = performance.now.bind(performance);
  performance.now = () => (window.meadow ? now : real());
  window.requestAnimationFrame = (f) => {
    frames.set(++seq, f);
    return seq;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  window.step = (n) => {
    while (n > 0) {
      const ticks = Math.min(n, 6);
      now += ticks * (1000 / 120 + 1e-7);
      n -= ticks;
      const list = [...frames.values()];
      frames.clear();
      for (const f of list) f(now);
    }
    return meadow.state();
  };
}
const report = [];
await mkdir(dest, { recursive: true });
const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
try {
  for (const [zone, [chest, exit]] of routes.entries()) {
    const id = zone * 5;
    const record = { room: id, landings: [], errors: [] };
    report.push(record);
    const page = await browser.newPage(
      mobile
        ? { hasTouch: true, isMobile: true, viewport: { width: 340, height: 780 } }
        : { viewport: { width: 1280, height: 804 } }
    );
    page.on('pageerror', (e) => record.errors.push(e.message));
    await page.addInitScript(checkpoint, id);
    let s;
    const step = async (n) => (s = await page.evaluate((n) => window.step(n), n));
    const shot = (k) => page.screenshot({ path: dest + '/' + id + '-' + k + '.png' });
    async function use() {
      if (mobile) {
        const box = await page.locator('#talk').boundingBox();
        assert(box, 'No interaction prompt');
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      } else await page.keyboard.press('KeyE');
      await step(2);
    }
    const ticksTo = (x) => Math.round((Math.abs(s.x - x) * 120) / 255);
    async function run(x) {
      const key = s.x < x ? 'KeyD' : 'KeyA';
      await page.keyboard.down(key);
      await step(ticksTo(x));
      await page.keyboard.up(key);
      await step(2);
    }
    async function jump(hop) {
      const index = hop.shelf ?? hop;
      const from = s.ledges.find((l) => l.y === s.y && s.x >= l.x && s.x <= l.x + l.w),
        to = s.ledges[index];
      const target = to.x + to.w / 2;
      await run(from ? Math.max(from.x + 13, Math.min(from.x + from.w - 13, target)) : target);
      const key = s.x < target ? 'KeyD' : 'KeyA',
        release = ticksTo(target);
      await page.keyboard.down(key);
      await page.keyboard.down('Space');
      for (let tick = 0; tick < 210;) {
        if (tick === release) await page.keyboard.up(key);
        if (tick === 42 && hop.shelf !== undefined) {
          await page.keyboard.up('Space');
          await page.keyboard.down('Space');
        }
        const n = Math.min(6, release > tick ? release - tick : 6, tick < 42 ? 42 - tick : 6);
        await step(n);
        if (s.floor) break;
        tick += n;
      }
      await page.keyboard.up(key);
      await page.keyboard.up('Space');
      await step(2);
      record.landings.push({ index, x: Math.round(s.x), y: s.y });
      assert(s.platform && s.y === to.y, 'Missed shelf ' + index);
    }
    try {
      await page.goto(file ? root : new URL('/play/', root).href);
      await page.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 12000 });
      await step(2);
      assert.equal(s.room, id);
      assert.equal(s.mode, 'play', 'Opening scene interrupted the vault route');
      const width = s.width;
      await run(303);
      await use();
      assert(s.inside, 'Entrance unavailable');
      await run(s.cave.entry.x);
      await shot('return');
      await use();
      assert(!s.inside && s.x === 303, 'Wrong return');
      await use();
      assert(s.inside, 'Re-entry failed');
      await shot('entry');
      for (const hop of chest) await jump(hop);
      await run(s.cave.treasure.x);
      await step(24);
      await shot('sealed');
      assert(!s.cave.opened, 'Chest opened automatically');
      const hp = s.maxHp;
      await use();
      await step(16);
      assert(s.cave.opened && s.maxHp === hp + 5, 'Missing reward');
      await shot('loot');
      for (const hop of exit) await jump(hop);
      await run(s.cave.exit.x);
      await step(24);
      await shot('exit');
      const visible = await page.evaluate(() => {
        const t = document.getElementById('talk').getBoundingClientRect();
        const m = document.getElementById('mission').getBoundingClientRect();
        return t.width > 0 && (t.top > m.bottom || t.left > m.right || t.right < m.left);
      });
      assert(visible, 'Exit label overlaps the objective');
      await use();
      assert(!s.inside && s.room === id && s.x > width / 2, 'Wrong exit');
    } catch (e) {
      record.errors.push(e.message);
      await shot('error');
    } finally {
      console.log(id, record.errors.length ? record.errors : 'OK');
      await page.close();
    }
  }
  assert(report.every((r) => !r.errors.length));
} finally {
  await browser.close();
  await writeFile(dest + '/checks.json', JSON.stringify(report, null, 2));
}
