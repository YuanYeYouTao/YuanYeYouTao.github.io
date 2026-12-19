// Each visit starts from an ordinary Star Sea checkpoint. Follow the train
// windows in the rendered skyline while Yuki stays at the landing.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = process.argv.slice(2).find((x) => !x.startsWith('--')) ?? 'http://127.0.0.1:4321';
const safari = process.argv.includes('--webkit');
const file = root.startsWith('file:');
const out = '.astro/railway/' + (file ? 'offline-' : '') + (safari ? 'webkit' : 'chrome');
const visits = [],
  errors = [];
await mkdir(out, { recursive: true });
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
try {
  for (const visit of [25, 26, 27, 28, 29, 'mobile']) {
    const phone = visit === 'mobile';
    const page = await browser.newPage({
      hasTouch: phone,
      isMobile: phone,
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 760 },
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(
      (room) => {
        localStorage.setItem(
          'yuki:star-sea:2',
          JSON.stringify({
            room,
            cleared: room,
            seen: [room],
            memories: [],
            gear: [null, null, null],
          })
        );
        const frames = new Map(),
          real = performance.now.bind(performance);
        let id = 0,
          time = 0;
        performance.now = () => (window.meadow ? time : real());
        requestAnimationFrame = (f) => {
          frames.set(++id, f);
          return id;
        };
        cancelAnimationFrame = (i) => frames.delete(i);
        window.advance = (ticks) => {
          for (let i = 0; i < ticks; i++) {
            time += 1000 / 30;
            const pending = [...frames.values()];
            frames.clear();
            for (const frame of pending) frame(time);
          }
          const field = document.querySelector('#world');
          const w = field.width;
          const { data } = field.getContext('2d').getImageData(0, 112, w, 58);
          // Warm panes are wider than individual stars. Use the median so a
          // foreground mast or a passing patrol can cover some windows.
          const pane = (i) => data[i] >= 169 && data[i + 1] >= 110 && data[i + 2] < 135;
          const xs = [];
          for (let x = 0; x < w - 1; ++x)
            for (let y = 0; y < 57; ++y) {
              const j = 4 * (x + y * w);
              if (pane(j) && pane(j + 4) && pane(j + w * 4) && pane(j + w * 4 + 4)) xs.push(x);
            }
          const { mode, room, x } = meadow.state();
          return { room, mode, x, w, light: xs[Math.floor(xs.length / 2)] };
        };
      },
      phone ? 25 : visit
    );
    await page.goto(file ? root : new URL('/play/', root).href);
    await page.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 20000 });
    const start = await page.evaluate(() => advance(3));
    await page.screenshot({ path: out + '/' + visit + '-start.png' });
    const end = await page.evaluate(() => advance(60));
    await page.screenshot({ path: out + '/' + visit + '-moving.png' });
    visits.push({ visit, start, end });
    await page.close();
  }
  assert.deepEqual(errors, []);
  for (const { visit, start, end } of visits) {
    assert.equal(start.room, visit === 'mobile' ? 25 : visit);
    assert.equal(start.mode, 'play');
    assert.equal(start.w, visit === 'mobile' ? 540 : 854);
    assert.equal(end.x, start.x);
    assert.ok(end.light < start.light, 'Expected leftward train travel in ' + visit);
  }
  console.log('Verified five Star Sea routes and portrait mode.', out);
} finally {
  await writeFile(out + '/checks.json', JSON.stringify({ errors, visits }, null, 2));
  await browser.close();
}
