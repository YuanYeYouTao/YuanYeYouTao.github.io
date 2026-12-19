// The original save is left intact. Try all three menu choices from the counter.
import { chromium, webkit } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const wk = process.argv.includes('--webkit');
const site = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://127.0.0.1:4321';
const local = site.startsWith('file:');
const key = 'yuki:star-sea:2',
  oldKey = 'yuki:star-sea:1';
const out = '.astro/orders/' + (local ? 'file-' : '') + (wk ? 'webkit' : 'chrome');
const engine = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const trace = [],
  errors = [];
await mkdir(out, { recursive: true });
try {
  for (const i of [0, 1, 2]) {
    const p = await engine.newPage({ hasTouch: true, viewport: { width: 390, height: 844 }, offline: local });
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 230)));
    if (local)
      p.on('request', (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
    p.setDefaultTimeout(9500);
    const load = () => p.waitForFunction(() => window.meadow);
    const snap = (name) => p.screenshot({ path: out + '/' + i + '-' + name + '.png', animations: 'disabled' });
    const tap = (id) => p.locator(id).tap();
    const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const readTo = async (id) => {
      const text = [];
      while (!(await p.locator(id).isVisible())) {
        assert.ok(['talk', 'ending'].includes(await p.evaluate(() => meadow.state().mode)), 'missing ' + id);
        text.push(await p.locator('#speech').textContent());
        await tap('#again');
      }
      return text.join('\n');
    };
    const prior = JSON.stringify({
      room: 29,
      finished: true,
      complete: true,
      gear: [3, null, null],
      relics: [3],
      arts: [1, 4],
      memories: [1],
      finds: [10],
      page: { scene: 'ending', line: 30 },
    });
    await p.addInitScript(
      ([oldKey, value]) => {
        if (!localStorage.getItem(oldKey)) localStorage.setItem(oldKey, value);
      },
      [oldKey, prior]
    );
    await p.goto(local ? site : new URL('/play/', site).href);
    await load();
    assert.equal(await p.evaluate(() => meadow.state().mode), 'title');
    await tap('#again');
    await tap('#skip');
    assert.equal((await saved()).room, 0);
    assert.deepEqual((await saved()).gear, [3, null, null]);
    const checkpoint = async (room, page = null) => {
      await p.evaluate(
        ([key, room, page]) => {
          const data = JSON.parse(localStorage.getItem(key));
          localStorage.setItem(key, JSON.stringify({ ...data, room, page }));
        },
        [key, room, page]
      );
      await p.reload();
      await load();
    };
    await checkpoint(12);
    const pick = '[data-order="' + i + '"]';
    await readTo(pick);
    await tap(pick);
    const name = await p.locator(pick).textContent();
    await p.reload();
    await load();
    assert.equal((await saved()).order, i);
    await snap('order');
    await checkpoint(29, { scene: 'ending', line: 0 });
    const story = await readTo('#souvenir');
    assert.ok(story.includes(name));
    await p.locator('#souvenir').evaluate((img) => img.decode());
    await snap('end');
    assert.ok((await saved()).complete);
    assert.equal(await p.evaluate((k) => localStorage.getItem(k), oldKey), prior);
    trace.push({ i, name });
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(trace);
} finally {
  await writeFile(out + '/results.json', JSON.stringify({ trace, errors }, null, 2));
  await engine.close();
}
