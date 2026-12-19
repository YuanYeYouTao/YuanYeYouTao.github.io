// Run against the game page. Rank and gear data mimic a save from the smith.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright-core';

const url = process.argv.slice(2).find((s) => !s.startsWith('--')) ?? 'http://127.0.0.1:4321';
const safari = process.argv.includes('--webkit');
const out = join(process.env.ARMORY_OUT ?? join(tmpdir(), 'yuki-armory'), safari ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const engine = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [],
  results = [];
try {
  for (const [width, height, lang] of [
    [1280, 760, 'zh'],
    [390, 844, 'en'],
    [667, 300, 'zh'],
    [320, 568, 'en'],
  ]) {
    const mobile = width < 1000;
    const page = await engine.newPage({ viewport: { width, height }, hasTouch: mobile });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (err) => errors.push(err.message));
    const click = (s) => (mobile ? page.locator(s).tap() : page.locator(s).click());
    const snap = (tag) =>
      page.screenshot({ path: join(out, width + '-' + tag + '.png'), animations: 'disabled' });
    const key = 'yuki:star-sea:2';
    await page.addInitScript((key) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({
            room: 0,
            cleared: 0,
            seen: [0],
            memories: [],
            gear: [0, 4, 26],
            relics: [0, 4, 26, 27, 28, 29],
            upgrades: { 0: 2, 4: 3, 26: 1, 27: 5 },
          })
        );
    }, key);
    await page.goto(new URL(lang === 'en' ? '/en/play/' : '/play/', url).href);
    const open = async () => {
      await page.waitForFunction(() => !!window.meadow);
      await click('#pause');
      await click('#bag');
      await page.evaluate(() => document.fonts.ready);
    };
    await open();
    await snap('worn');
    const portrait = page.locator('.a-portrait');
    const badge = page.locator('.a-badge canvas');
    const pixels = (canvas) => canvas.evaluate((el) => el.toDataURL());
    const size = await portrait.evaluate((el) => [el.width, el.height, el.offsetWidth, el.offsetHeight]);
    const name = () => page.locator('.a-badge').innerText();
    const stats = () => page.locator('.a-stat i').allTextContents();
    assert.deepEqual(size.slice(0, 2), [128, 128]);
    assert.equal(size[2], size[3]);
    const first = await pixels(badge);
    const initial = await stats();
    assert.match(await name(), /\+2/);
    assert.match(await page.locator('[data-item="27"]').innerText(), /\+5/);
    await click('[data-item="3"]');
    assert.ok(await page.locator('#equip').isDisabled());
    await click('[data-item="27"]');
    const chosen = await page.locator('.a-title').innerText();
    assert.match(chosen, /\+5/);
    assert.equal(first, await pixels(badge));
    await snap('compare');
    await click('#equip');
    assert.equal(await name(), chosen);
    assert.notEqual(first, await pixels(badge));
    const after = await stats();
    assert.notDeepEqual(initial, after);
    await snap('equipped');
    for (let slot = 1; slot < 5; slot++) {
      await click('[data-slot="' + slot + '"]');
      if (slot < 3) assert.match(await page.locator('.a-title').innerText(), slot === 1 ? /\+3/ : /\+1/);
      assert.equal(await name(), chosen);
      if (slot === 2 || slot === 3) await snap('slot-' + slot);
      assert.ok(await page.locator('#collection').evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
    await page.reload();
    await open();
    assert.equal(await name(), chosen);
    assert.deepEqual(await stats(), after);
    results.push({ width, height, lang, size, initial, chosen, after });
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log(out, results);
} finally {
  await writeFile(join(out, 'results.json'), JSON.stringify({ results, errors }, null, 2));
  await engine.close();
}
