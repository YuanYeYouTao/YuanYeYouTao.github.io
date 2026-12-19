// Rescue a drifting town without forcing a kill count, on both input surfaces.
import { chromium, webkit } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const wk = process.argv.includes('--webkit');
const base = process.argv.slice(2).find((s) => !s.startsWith('--')) || 'http://127.0.0.1:4321';
const out = '.astro/harbour/' + (wk ? 'touch' : 'desktop');
await mkdir(out, { recursive: true });
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [],
  frames = [];
try {
  const page = await browser.newPage({
    hasTouch: wk,
    viewport: wk ? { width: 844, height: 390 } : { width: 1250, height: 740 },
  });
  page.on('pageerror', (err) => errors.push(err.message));
  const key = 'yuki:star-sea:2';
  await page.addInitScript((key) => {
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          room: 20,
          cleared: 20,
          seen: [],
          relics: [],
          gear: [null, null, null],
          finds: [],
          memories: [],
        })
      );
    let f = 0,
      id = 0;
    const queue = new Map(),
      now = performance.now.bind(performance);
    performance.now = () => (window.meadow ? (f * 1000) / 60 : now());
    window.requestAnimationFrame = (cb) => {
      queue.set(++id, cb);
      return id;
    };
    window.cancelAnimationFrame = (k) => queue.delete(k);
    window.step = (n) => {
      while (n--) {
        f++;
        const callbacks = [...queue.values()];
        queue.clear();
        for (const cb of callbacks) cb((f * 1000) / 60);
      }
      const { hp, x, kills, mode, sp } = meadow.state();
      return { hp, x, kills, mode, sp, data: JSON.parse(localStorage.getItem(key)).havens };
    };
  }, key);
  const step = async (n) => {
    const s = await page.evaluate((n) => step(n), n);
    frames.push(s);
    return s;
  };
  const ready = () => page.waitForFunction(() => window.meadow, null, { polling: 35, timeout: 15000 });
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.png' });
  await page.goto(new URL(wk ? '/en/play/' : '/play/', base).href);
  await ready();
  const coord = async (key) => {
    const b = await page.locator('[data-key="' + key + '"]').boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  if (wk) {
    const { x, y } = await coord('KeyJ');
    await page.mouse.move(x, y);
    await page.mouse.down();
  } else await page.keyboard.down('j');
  await page.keyboard.down('d');
  let s;
  for (let i = 0; i < 40; i++) {
    s = await step(6);
    if (s.kills) break;
  }
  assert.ok(s.kills);
  await page.keyboard.up('d');
  s = await step(60);
  assert.deepEqual(s.data, []);
  await snap('waiting');
  if (wk) await page.mouse.up();
  else await page.keyboard.up('j');
  s = await step(90);
  assert.deepEqual(s.data, [20]);
  await snap('saved');
  await page.reload();
  await ready();
  assert.deepEqual((await step(2)).data, [20]);
  assert.deepEqual(errors, []);
  console.log('Sheltered the first town, saved and resumed.');
} finally {
  await writeFile(out + '/session.json', JSON.stringify({ frames, errors }, null, 2));
  await browser.close();
}
