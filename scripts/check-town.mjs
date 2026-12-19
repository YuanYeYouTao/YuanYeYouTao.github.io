// Start at each chapter entrance and take the side street on foot. These
// visits never change game state directly after the chapter checkpoint.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const root = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? 'http://127.0.0.1:4321';
const file = root.startsWith('file:');
const phone = process.argv.includes('--mobile');
const out = '.astro/town/' + (file ? 'offline-' : '') + (phone ? 'mobile' : 'desktop');
await mkdir(out, { recursive: true });
const browser = phone ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const visits = [],
  errors = [];
try {
  for (const id of [0, 5, 10, 15, 20, 25]) {
    const page = await browser.newPage({
      hasTouch: phone,
      isMobile: phone,
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 760 },
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((room) => {
      localStorage.setItem(
        'yuki:star-sea:2',
        JSON.stringify({ room, cleared: room, seen: [room], gear: [null, null, null], memories: [] })
      );
      const pending = new Map(),
        real = performance.now.bind(performance);
      let id = 0,
        now = 0;
      performance.now = () => (window.meadow ? now : real());
      requestAnimationFrame = (f) => {
        pending.set(++id, f);
        return id;
      };
      cancelAnimationFrame = (i) => pending.delete(i);
      window.step = (n) => {
        for (let i = 0; i < n; i++) {
          now += 1000 / 30;
          const list = [...pending.values()];
          pending.clear();
          for (const f of list) f(now);
        }
        return meadow.state();
      };
    }, id);
    await page.goto(file ? root : new URL(phone ? '/en/play/' : '/play/', root).href);
    await page.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 18000 });
    const step = (n) => page.evaluate((n) => window.step(n), n);
    const shot = (label) => page.screenshot({ path: out + '/' + id + '-' + label + '.png' });
    const click = async (selector) => {
      const rect = await page.locator(selector).boundingBox();
      assert.ok(rect, selector);
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      if (phone) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const use = async () => {
      if (phone) await click('#talk');
      else await page.keyboard.press('e');
      return step(2);
    };
    const walk = async (key) => {
      if (phone) {
        const pad = await page.locator('#dirs [data-key="Key' + key.toUpperCase() + '"]').boundingBox();
        await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2);
        await page.mouse.down();
      } else await page.keyboard.down(key);
    };
    const start = await step(3);
    assert.equal(start.room, id);
    assert.equal(start.interaction, 'town');
    await shot('road');
    const entered = await use();
    assert.ok(entered.town && !entered.inside);
    const visit = { id, name: entered.town.name, stops: [] };
    visits.push(visit);
    await shot('arrival');
    await page.keyboard.down('j');
    await page.keyboard.press('k');
    await page.keyboard.down('Space');
    const jump = await step(6);
    assert.ok(jump.y < entered.y && jump.magic === 0 && jump.action !== 'slash');
    await page.keyboard.up('j');
    await page.keyboard.up('Space');
    await step(30);
    for (const name of ['market', 'cafe', 'local', 'field']) {
      const key = name === 'field' ? 'd' : 'a';
      await walk(key);
      const stop = await page.evaluate((name) => {
        let state = step(1);
        for (let n = 0; n < 160 && state.interaction !== name; n++) state = step(1);
        return state;
      }, name);
      if (phone) await page.mouse.up();
      else await page.keyboard.up(key);
      assert.equal(stop.interaction, name);
      assert.equal(stop.time, entered.time);
      assert.deepEqual(stop.foes, entered.foes);
      assert.equal(stop.hp, start.hp);
      const label = await page.locator('#talk').textContent();
      visit.stops.push({ name, label, x: stop.x });
      await step(6);
      await shot(name);
      const screen = await use();
      if (name === 'field') {
        assert.equal(screen.town, null);
        assert.equal(screen.room, id);
        assert.equal(screen.kills, start.kills);
        assert.equal(screen.interaction, 'town');
        await shot('returned');
        break;
      }
      assert.equal(screen.mode, name);
      if (!id) await shot(name + '-open');
      if (phone) await click(name === 'local' ? '#skip' : '#shop');
      else await page.keyboard.press('Escape');
      const back = await step(2);
      assert.equal(back.mode, 'play');
      assert.equal(back.x, stop.x);
    }
    await page.close();
  }
  assert.equal(new Set(visits.map((v) => v.name)).size, 6);
  assert.deepEqual(errors, []);
  console.log('Checked six towns and their return routes.', out);
} finally {
  await browser.close();
  await writeFile(out + '/checks.json', JSON.stringify({ visits, errors }, null, 2));
}
