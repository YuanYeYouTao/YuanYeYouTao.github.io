// Enter town, shop, fight, die and reload. No writes to active game state.
import { chromium, webkit } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const site = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://127.0.0.1:4321';
const file = site.startsWith('file:');
const safari = process.argv.includes('--webkit');
const out = '.astro/market/' + (file ? 'offline-' : '') + (safari ? 'webkit' : 'chrome');
const report = [],
  errors = [];
await mkdir(out, { recursive: true });
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 760 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.on('pageerror', (e) => errors.push(e.message));
    const run = { mobile };
    report.push(run);
    await p.addInitScript((mobile) => {
      if (!localStorage.getItem('yuki:star-sea:2')) {
        const checkpoint = {
          room: 0,
          seen: [0],
          gear: [null, null, null],
          relics: [],
          memories: [],
          cleared: 0,
        };
        if (mobile) Object.assign(checkpoint, { gear: [0, 1, 2], relics: [0, 1, 2], coins: 72 });
        localStorage.setItem('yuki:star-sea:2', JSON.stringify(checkpoint));
      }
      let now = 0,
        seq = 0;
      const real = performance.now.bind(performance);
      performance.now = () => (window.meadow ? now : real());
      const frames = new Map();
      window.requestAnimationFrame = (cb) => {
        frames.set(++seq, cb);
        return seq;
      };
      window.cancelAnimationFrame = (i) => frames.delete(i);
      window.tick = (n) => {
        while (n-- > 0) {
          now += 1000 / 60;
          const fs = [...frames.values()];
          frames.clear();
          for (const cb of fs) cb(now);
        }
        return meadow.state();
      };
    }, mobile);
    const load = () => p.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 16000 });
    const state = (n = 0) => p.evaluate((n) => window.tick(n), n);
    const shot = (s) => p.screenshot({ path: out + '/' + (mobile ? 'mobile-' : '') + s + '.png' });
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('yuki:star-sea:2')));
    async function press(selector) {
      const [x, y] = await p.locator(selector).evaluate((el) => {
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      });
      if (mobile) await p.touchscreen.tap(x, y);
      else await p.mouse.click(x, y);
    }
    async function walk(key, target) {
      await p.keyboard.down(key);
      let s = await state();
      for (let i = 0; i < 170 && !target(s); i++) s = await state(3);
      await p.keyboard.up(key);
      assert.ok(target(s), 'Did not reach ' + target + ' while walking ' + key + ' at ' + s.x);
      return s;
    }
    const interact = async () => (mobile ? press('#talk') : p.keyboard.press('e'));
    await p.goto(file ? site : new URL(mobile ? '/en/play/' : '/play/', site).href);
    await load();
    const start = await state(3);
    await interact();
    assert.ok((await state(2)).town);
    await walk('a', (s) => s.interaction === 'market');
    await interact();
    assert.equal((await state()).mode, 'market');
    await shot('shop');
    await press('#buy-red');
    await press('#buy-blue');
    const bought = await saved();
    assert.deepEqual(bought.potions, { red: 2, blue: 2 });
    assert.equal(bought.coins, mobile ? 54 : 0);
    assert.ok(await p.isDisabled('#drink-red'));
    if (mobile) {
      for (let i = 0; i < 3; i++) await press('#forge-' + i);
      const forged = await state();
      assert.ok(forged.power > start.power);
      assert.equal(forged.maxHp, start.maxHp + 10);
      assert.equal(forged.ice, start.ice + 6);
      assert.equal(forged.storm, start.storm + 6);
      assert.deepEqual((await saved()).upgrades, { 0: 1, 1: 1, 2: 1 });
      run.upgraded = { power: forged.power, hp: forged.maxHp, ice: forged.ice, storm: forged.storm };
      await press('#rest');
      const full = await state();
      assert.equal(full.hp, full.maxHp);
      assert.equal(full.sp, 100);
      assert.ok(await p.isDisabled('#drink-blue'));
    } else {
      assert.equal(await p.locator('[id^=forge-]:enabled').count(), 0);
    }
    assert.equal((await saved()).coins, 0);
    assert.ok(await p.isDisabled('#buy-red'));
    await shot('stock');
    await press('#shop');
    await walk('d', (s) => s.interaction === 'field');
    await interact();
    assert.equal((await state(2)).town, null);
    if (mobile) {
      await p.keyboard.press('i');
      await state(65);
      await press('#potion-blue');
    } else await p.keyboard.press('b');
    assert.equal((await saved()).potions.blue, 1);
    const hurt = await walk('d', (s) => s.hp < s.maxHp);
    if (mobile) await press('#potion-red');
    else await p.keyboard.press('h');
    const healed = await state();
    assert.ok(healed.hp > hurt.hp);
    assert.equal((await saved()).potions.red, 1);
    await shot('field');
    const lost = await state(2400);
    assert.equal(lost.mode, 'lost');
    await p.keyboard.press('r');
    await state(3);
    assert.deepEqual((await saved()).potions, { red: 1, blue: 1 });
    await p.reload();
    await load();
    const reloaded = await state(2);
    assert.equal(reloaded.maxHp, start.maxHp + (mobile ? 10 : 0));
    assert.deepEqual(reloaded.potions, { red: 1, blue: 1 });
    run.earned = await p.evaluate(() => {
      function clear() {
        const held = new Set();
        function set(code, on) {
          if (held.has(code) === on) return;
          if (on) held.add(code);
          else held.delete(code);
          window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
        }
        let s = tick(2);
        for (let i = 0; i < 700 && !s.door && s.mode === 'play'; i++) {
          const foe = s.foes.find((f) => f.hp > 0);
          const dx = (foe?.x ?? s.width) - s.x;
          set('KeyD', dx > 36);
          set('KeyA', dx < -30);
          set('KeyJ', Math.abs(dx) < 100);
          if (!s.magic && Math.abs(dx) < 290) {
            set('KeyK', true);
            set('KeyK', false);
          }
          if (s.sp === 100 && Math.abs(dx) < 140) {
            set('KeyI', true);
            set('KeyI', false);
          }
          s = tick(4);
        }
        for (const code of held) set(code, false);
        return { door: s.door, kills: s.kills, coins: s.coins };
      }
      const a = clear();
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyR' }));
      return [a, clear()];
    });
    const [a, b] = run.earned;
    assert.ok(a.door && b.door);
    assert.equal(a.coins, reloaded.coins + a.kills * 2 + (mobile ? 0 : 16));
    assert.equal(b.coins, a.coins + b.kills * 2);
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log('Town purchases, three upgrades, potions, rest, death, rewards and replay passed.', out);
} finally {
  await browser.close();
  await writeFile(out + '/results.json', JSON.stringify({ report, errors }, null, 2));
}
