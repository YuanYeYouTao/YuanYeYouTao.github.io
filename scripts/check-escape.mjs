// Test both sides of every optional time trial. Only the starting save is seeded.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const useWebkit = process.argv.includes('--webkit');
const site = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:4321';
const file = site.startsWith('file:');
const out = '.astro/escape/' + (file ? 'offline-' : '') + (useWebkit ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const browser = useWebkit ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const report = [],
  errors = [];
try {
  for (const [id, seconds] of [
    [6, 31],
    [13, 33],
    [15, 31],
    [23, 35],
    [26, 35],
  ]) {
    const page = await browser.newPage({ offline: file, viewport: { width: 1024, height: 640 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((room) => {
      localStorage.setItem(
        'yuki:star-sea:2',
        JSON.stringify({ room, cleared: room, gear: [null, null, null], memories: [], seen: [room] })
      );
      const frames = new Map(),
        now = performance.now.bind(performance);
      let t = 0,
        serial = 0;
      performance.now = () => (window.meadow ? t : now());
      window.requestAnimationFrame = (f) => {
        frames.set(++serial, f);
        return serial;
      };
      window.cancelAnimationFrame = (i) => frames.delete(i);
      window.advance = (n) => {
        while (n > 0) {
          const count = Math.min(n, 10);
          n -= count;
          t += count * (1000 / 120 + 1e-7);
          const batch = [...frames.values()];
          frames.clear();
          for (const f of batch) f(t);
        }
        const { room, hp, maxHp, time, mode, x } = meadow.state();
        return { room, hp, maxHp, time, mode, x, goal: document.querySelector('#goal').textContent };
      };
    }, id);
    await page.goto(file ? site : new URL('/play/', site).href);
    await page.waitForFunction(() => !!window.meadow, null, { polling: 30 });
    const step = (n) => page.evaluate((n) => advance(n), n);
    const down = (key) => page.keyboard.down(key),
      up = (key) => page.keyboard.up(key);
    const trial = { id, seconds };
    report.push(trial);
    if (id === 6) {
      // Arrive at x=405 as the first vent ignites (1.55 s at 120 Hz).
      // Waiting on it from the start lets the bat hit first and grant immunity.
      await down('a');
      await step(30);
      await up('a');
      await down('d');
      trial.beforeFire = await step(156);
      await up('d');
      assert.equal(trial.beforeFire.hp, trial.beforeFire.maxHp);
      trial.hit = await step(3);
      assert.equal(trial.hit.maxHp - trial.hit.hp, 21);
      trial.inFlames = await step(83);
      assert.equal(trial.inFlames.hp, trial.hit.hp);
      await page.keyboard.press('r');
    }
    await down('a');
    await step(20);
    await up('a');
    trial.before = await step(seconds * 120 - 21);
    trial.after = await step(102);
    await page.screenshot({ path: out + '/' + id + '-expired.png' });
    assert.equal(trial.before.hp, trial.before.maxHp);
    assert.equal(trial.after.hp, trial.before.hp);
    assert.equal(trial.after.mode, 'play');
    assert(!trial.after.goal.includes('-1s'));
    for (const late of [true, false]) {
      if (!late) await page.keyboard.press('r');
      const checkpoint = await page.evaluate(() => meadow.state());
      assert.equal(checkpoint.room, id);
      assert.equal(checkpoint.mode, 'play', 'Opening scene interrupted the time trial');
      await down('d');
      const result = await page.evaluate((id) => {
        let s = meadow.state();
        const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
        for (let i = 0; i < 600 && s.room === id && s.mode === 'play'; i++) {
          const close = s.foes.some((f) => f.hp && Math.abs(f.x - s.x) < 255);
          const cast = close && !s.magic ? 'KeyK' : !s.dodge ? 'KeyL' : null;
          if (cast) {
            key('keydown', cast);
            key('keyup', cast);
          }
          if (s.floor) {
            key('keydown', 'Space');
            key('keyup', 'Space');
          }
          advance(10);
          s = meadow.state();
        }
        return {
          room: s.room,
          hp: s.hp,
          mode: s.mode,
          earned: JSON.parse(localStorage.getItem('yuki:star-sea:2')).relics.includes(id),
        };
      }, id);
      await up('d');
      trial[late ? 'late' : 'onTime'] = result;
      assert.equal(result.room, id + 1);
      assert.equal(result.earned, !late);
      // Arrival may start a scene. The trial reward still belongs to the previous room.
      assert.equal(result.mode, [7, 14, 24].includes(id + 1) ? 'talk' : 'play');
      if (late) {
        await page.reload();
        await page.waitForFunction(() => !!window.meadow, null, { polling: 30 });
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(id + 1, 'OK');
  }
} finally {
  await writeFile(out + '/trace.json', JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
