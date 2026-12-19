// Single held J, predictable tap jumps and horizontal movement. No aim or magic input.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const wk = process.argv.includes('--webkit');
const site = process.argv.slice(2).find((x) => !x.startsWith('--')) || 'http://127.0.0.1:4321';
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const out = '.astro/rush/' + (process.argv.includes('--before') ? 'before' : wk ? 'webkit' : 'chrome');
const errors = [],
  runs = [];
await mkdir(out, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 768 } });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await page.addInitScript(() => {
    const queue = new Map();
    let n = 0,
      id = 0;
    const real = performance.now.bind(performance);
    performance.now = () => (window.meadow ? (n * 1000) / 60 : real());
    window.requestAnimationFrame = (f) => {
      queue.set(++id, f);
      return id;
    };
    window.cancelAnimationFrame = (id) => queue.delete(id);
    window.step = () => {
      n++;
      const pending = [...queue.values()];
      queue.clear();
      for (const f of pending) f((n * 1000) / 60);
      return meadow.state();
    };
  });
  await page.goto(site.startsWith('file:') ? site : new URL('/play/', site).href);
  await page.waitForFunction(() => window.meadow, null, { polling: 20, timeout: 15000 });
  await page.evaluate(() => {
    document.querySelector('#again').click();
    document.querySelector('#skip').click();
  });
  for (const mode of ['skip', 'run', 'jump']) {
    const run = await page.evaluate((mode) => {
      const key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
      key('KeyR', true);
      key('KeyR', false);
      const s0 = step(),
        rows = [];
      let s = s0,
        hits = 0,
        aerial = 0,
        peak = 0,
        maxCombo = 0,
        progress = 0;
      const sheet = document.createElement('canvas'),
        c = sheet.getContext('2d');
      sheet.width = 240 * 5;
      sheet.height = 128 * 4;
      const world = document.querySelector('#world');
      let start;
      if (mode !== 'skip') {
        key('KeyD', true);
        key('KeyJ', true);
      }
      for (let i = 0; i < (mode === 'skip' ? 60 : 600) && s.room === 0 && s.mode === 'play'; i++) {
        if ((mode === 'jump' && i % 38 === 22) || (mode === 'skip' && i === 0)) key('Space', true);
        if ((mode === 'jump' && i % 38 === 26) || (mode === 'skip' && i === 2)) key('Space', false);
        const prev = s;
        if (s.x >= s.width - 60) break;
        s = step();
        if (s.room || s.x > s.width - 48) break;
        if (s.combo > prev.combo) {
          hits += s.combo - prev.combo;
          if (!s.floor) aerial += s.combo - prev.combo;
          if (start == null) start = i;
        }
        if (start != null && (i - start) % 2 === 0 && i - start < 40) {
          const k = (i - start) / 2;
          c.drawImage(
            world,
            Math.max(0, Math.min(614, s.x - 88)),
            s.y - 103,
            240,
            128,
            (k % 5) * 240,
            Math.floor(k / 5) * 128,
            240,
            128
          );
        }
        peak = Math.max(peak, s0.y - s.y);
        maxCombo = Math.max(maxCombo, s.combo);
        progress = s.x;
        if (i % 3 === 0 || s.combo !== prev.combo)
          rows.push([i, Math.round(s.x), Math.round(s.y), s.action, s.combo, s.kills, s.floor]);
      }
      for (const code of ['KeyD', 'KeyJ', 'Space']) key(code, false);
      return {
        mode,
        peak,
        maxCombo,
        hits,
        aerial,
        progress,
        kills: rows.at(-1)[5],
        rows,
        img: sheet.toDataURL().split(',')[1],
      };
    }, mode);
    const { img, rows, ...result } = run;
    if (mode !== 'skip') await writeFile(out + '/' + mode + '.png', Buffer.from(img, 'base64'));
    runs.push({ ...result, rows });
    console.log(result);
  }
  assert.deepEqual(errors, []);
  assert.ok(runs[0].peak > 32 && runs[0].peak < 80);
  assert.ok(runs[1].kills >= 6 && runs[2].kills >= 5 && runs[2].aerial >= 4);
} finally {
  await writeFile(out + '/result.json', JSON.stringify({ errors, runs }));
  await browser.close();
}
