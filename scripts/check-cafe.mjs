// One story checkpoint per chapter. All orders use the real menu and the live save.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const site = process.argv.slice(2).find((arg) => !arg.startsWith('--')) || 'http://127.0.0.1:4321';
const file = site.startsWith('file:');
const safari = process.argv.includes('--webkit');
const swap = !file && process.argv.includes('--swap-locale');
const out = '.astro/cafe/' + (file ? 'offline-' : swap ? 'swap-' : '') + (safari ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const recipes = ['137', '248', '256', '158', '036', '047'];
const errors = [],
  orders = [];
const key = 'yuki:star-sea:2';
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 375, height: 740 } : { width: 1280, height: 750 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.on('pageerror', (error) => errors.push(error.message));
    p.setDefaultTimeout(12000);
    const press = (s) => (mobile ? p.tap(s) : p.click(s));
    const state = () =>
      p.evaluate(() => {
        const { mode, hp, maxHp } = window.meadow.state();
        return { mode, hp, maxHp };
      });
    const load = () => p.waitForFunction(() => !!window.meadow);
    const shot = (name) => p.screenshot({ path: out + '/' + (mobile ? 'touch-' : '') + name + '.png' });
    const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const pour = async (recipe) => {
      for (const item of recipe) await press('[data-mix="' + item + '"]');
      await press('#taste');
    };
    const en = mobile !== swap;
    await p.goto(file ? site : new URL(en ? '/en/play/' : '/play/', site).href);
    await load();
    await press('#again');
    for (const [i, recipe] of recipes.entries()) {
      if (i) {
        // Keep the previous stamps and revisit room 1 with the next chapter unlocked.
        await p.evaluate(
          ([k, id]) => {
            const data = JSON.parse(localStorage.getItem(k));
            data.unlocked = id;
            localStorage.setItem(k, JSON.stringify(data));
          },
          [key, i * 5]
        );
        await p.reload();
        await load();
      }
      if (i === 5) {
        await press('#skip');
        await p.keyboard.down('d');
        await p.waitForFunction(() => meadow.state().x > 475);
        await p.keyboard.up('d');
        await p.waitForFunction(() => meadow.state().hp <= meadow.state().maxHp - 15);
        await press('#pause');
        if (mobile) await p.setViewportSize({ width: 740, height: 375 });
      }
      const before = await state();
      assert.equal(before.mode, i === 5 ? 'pause' : 'talk');
      const bookmark = (await read()).page;
      await press('#cafe');
      if (!file) assert.equal(await p.textContent('#station-cafe header b'), en ? 'Station Café' : '旧站小店');
      assert.equal(await p.locator('[data-customer]:enabled').count(), i + 1);
      await press('[data-customer="' + i + '"]');
      assert.ok(await p.isDisabled('#taste'));
      if (i === 0) {
        await shot('order');
        await pour('046');
        assert.deepEqual(await state(), before);
        assert.deepEqual((await read()).served, []);
        assert.match(await p.textContent('#tasting'), /Cocoa|可可/);
        await shot('hint');
      }
      await pour(recipe);
      const after = await state();
      assert.equal(after.maxHp, before.maxHp + 4);
      assert.equal(after.hp, Math.min(before.hp + 15, after.maxHp));
      assert.deepEqual(
        (await read()).served,
        recipes.slice(0, i + 1).map((_, n) => n)
      );
      assert.deepEqual((await read()).page, bookmark);
      assert.ok(await p.locator('#collection').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      const reply = await p.textContent('#tasting');
      orders.push({ mobile, i, before, after, reply });
      await shot('stamp-' + i);
      await press('#cafe');
      await press('#cafe');
      await press('[data-customer="' + i + '"]');
      await pour(recipe);
      assert.deepEqual(await state(), after);
      assert.equal((await read()).served.length, i + 1);
      await press('#cafe');
    }
    const { maxHp } = await state();
    await p.reload();
    await load();
    assert.equal((await state()).maxHp, maxHp);
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log('All six orders, retries, healing and reloads passed.', out);
} finally {
  await browser.close();
  await writeFile(out + '/checks.json', JSON.stringify({ orders, errors }, null, 2));
}
