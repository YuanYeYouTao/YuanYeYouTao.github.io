// Start at a room checkpoint. All movement, pickups and attacks use real controls.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const useWebkit = process.argv.includes('--webkit');
const root = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:4321';
const file = root.startsWith('file:');
const out = '.astro/supplies/' + (file ? 'offline-' : '') + (useWebkit ? 'webkit' : 'chrome');
const report = [];
await mkdir(out, { recursive: true });
const browser = useWebkit ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
try {
  for (const [room, platform, label] of [
    [4, 0, '火羽'],
    [2, 0, '风翼'],
    [0, 0, '蓝瓶'],
    [1, 0, '翡翠盾'],
    [0, -1, '梅子饭团'],
    [4, -1, '猫铃'],
    [0, 2, '火羽'],
  ]) {
    const record = { room, platform, label, errors: [] };
    report.push(record);
    const p = await browser.newPage({ viewport: { width: 1000, height: 630 } });
    p.on('pageerror', (e) => record.errors.push(e.message.slice(0, 220)));
    await p.addInitScript((id) => {
      localStorage.setItem(
        'yuki:star-sea:2',
        JSON.stringify({ room: id, cleared: id, seen: [id], memories: [], gear: [null, null, null] })
      );
      const frames = new Map();
      let seq = 0,
        now = 0;
      const real = performance.now.bind(performance);
      performance.now = () => (window.meadow ? now : real());
      window.requestAnimationFrame = (f) => {
        frames.set(++seq, f);
        return seq;
      };
      window.cancelAnimationFrame = (n) => frames.delete(n);
      window.step = (n) => {
        for (let i = 0; i < n; i++) {
          now += 1000 / 60;
          const list = [...frames.values()];
          frames.clear();
          for (const f of list) f(now);
        }
        const { x, y, time, hp, pickups, mode, dodge, action } = meadow.state();
        return {
          x,
          y,
          time,
          hp,
          pickups,
          mode,
          dodge,
          action,
          message: document.getElementById('message').textContent,
        };
      };
    }, room);
    try {
      await p.goto(file ? root : new URL('/play/', root).href);
      await p.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 12000 });
      const checkpoint = await p.evaluate(() => meadow.state());
      assert.equal(checkpoint.room, room);
      assert.equal(checkpoint.mode, 'play', 'Opening scene interrupted the supply run');
      const result = await p.evaluate((index) => {
        const key = (code, down) =>
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
        const deck = meadow.state().ledges.at(index);
        const target = deck.x + deck.w / 2,
          runUp = target < 610 ? 236 : 185;
        let s = step(3);
        key('KeyD', true);
        for (let i = 0; i < 700 && s.x < target - runUp; i++) {
          if (!s.dodge && target - s.x > 500) {
            key('KeyL', true);
            key('KeyL', false);
          }
          s = step(1);
        }
        key('Space', true);
        step(19);
        key('Space', false);
        key('Space', true);
        s = step(11);
        key('Space', false);
        for (let i = 0; i < 80 && s.x < target; i++) s = step(1);
        key('KeyD', false);
        return step(28);
      }, platform);
      record.collected = result;
      assert.ok(result.pickups > 0 && result.message.includes(label), JSON.stringify(result));
      await p.screenshot({ path: out + '/' + room + '-' + platform + '.png' });
      const step = (n) => p.evaluate((n) => window.step(n), n);
      await p.keyboard.press('l');
      record.dash = await step(4);
      await p.keyboard.down('j');
      record.sword = await step(30);
      await p.keyboard.up('j');
      record.after = await step(56);
      assert.ok(record.after.time > result.time + 1);
      if (label === '风翼') assert.ok(record.dash.dodge > 0 && record.dash.dodge < 0.26);
      if (label === '火羽' || label === '风翼') {
        await p.keyboard.down('a');
        const back = await step(105);
        await p.keyboard.up('a');
        record.expired = await step(660);
        assert.ok(record.expired.time > result.time + 12 && record.expired.time > back.time);
      }
    } catch (e) {
      record.errors.push(e.message.slice(0, 300));
    }
    await p.close();
    console.log(room, label, record.errors.length ? record.errors : 'OK');
  }
  assert.ok(report.every((r) => !r.errors.length));
} finally {
  await browser.close();
  await writeFile(out + '/checks.json', JSON.stringify(report, null, 2));
}
