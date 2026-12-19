// Browser acceptance run against "npm run preview" or a deployed Pages URL.
import { chromium, webkit } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const useWebKit = process.argv.includes('--webkit');
const site = process.argv.slice(2).find((arg) => arg !== '--webkit') ?? 'http://127.0.0.1:4321';
const out = '.astro/meadow-check/' + (useWebKit ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const browser = useWebKit ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const results = [];

// Playwright's tap releases immediately. Keep one contact down while the other attacks and pauses.
async function twoThumbs(p) {
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const point = async (selector, id) => {
    const { x, y, width, height } = await p.locator(selector).boundingBox();
    return { id, x: x + width / 2, y: y + height / 2 };
  };
  const left = await point('[data-key=KeyA]', 1);
  const right = await point('[data-key=KeyD]', 1);
  const sword = await point('[data-key=KeyJ]', 2);
  const pause = await point('#pause', 2);
  const position = () => p.evaluate(() => meadow.state().x);
  const start = await position();
  await touch('touchStart', left);
  await p.waitForFunction((x) => meadow.state().x < x, start, { timeout: 1000 });
  await touch('touchMove', right);
  await p.waitForFunction((x) => meadow.state().x > x, start, { timeout: 1000 });
  await touch('touchStart', right, sword);
  await p.waitForFunction(() => meadow.state().action === 'slash', null, { timeout: 1000 });
  await touch('touchEnd', sword);
  await p.waitForFunction(() => meadow.state().action === 'run', null, { timeout: 1000 });
  await touch('touchStart', right, pause);
  await touch('touchEnd', pause);
  await p.locator('#again').waitFor({ timeout: 1000 });
  assert.equal(await p.evaluate(() => meadow.state().mode), 'pause');
  const stopped = await position();
  await touch('touchEnd', right);
  await p.locator('#again').tap();
  await p.waitForFunction(
    () => {
      const { mode, action } = meadow.state();
      return mode === 'play' && action === 'idle';
    },
    null,
    { timeout: 1000 }
  );
  assert.equal(await position(), stopped);
}

try {
  for (const compact of [false, true]) {
    const id = compact ? 'touch' : 'desktop';
    const p = await browser.newPage({
      viewport: compact ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      hasTouch: compact,
    });
    const errors = [],
      packs = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (request) => {
      if (request.url().endsWith('.pack')) packs.push(request.url().split('/').pop());
    });
    // Old saves must not resume this campaign, unlock equipment, or be overwritten on first start.
    const legacy = JSON.stringify({
      room: compact ? 29 : 8,
      cleared: compact ? 30 : 9,
      pending: !compact,
      page: compact ? null : 'reply',
      choices: { 8: 1 },
      gear: [3, 4, 5],
      memories: [0, 2, 3],
      complete: compact,
      finished: compact,
    });
    await p.addInitScript((oldSave) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('meadow:voyage:1', oldSave);
        sessionStorage.setItem('seeded', '1');
      }
      const raf = window.requestAnimationFrame;
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      const play = AudioBufferSourceNode.prototype.start;
      const stats = (window.stats = { frames: 0, hud: 0, tracks: 0 });
      window.requestAnimationFrame = (f) =>
        raf((time) => {
          if (window.meadow) stats.frames++;
          f(time);
        });
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        if (this.canvas.id === 'rail') stats.hud++;
        return draw.apply(this, args);
      };
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && this.buffer.duration > 100) stats.tracks++;
        return play.apply(this, args);
      };
    }, legacy);
    // Hold the score request until the first playable frame. On mobile also exercise the fallback.
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await p.route('**/meadow-aac*.pack', async (route) => {
      await gate;
      if (compact) await route.abort();
      else await route.continue();
    });
    await p.goto(new URL(compact ? '/en/play/' : '/play/', site).href, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.meadow);
    const press = (id) => (compact ? p.locator(id).tap() : p.locator(id).click());
    const current = () => p.evaluate(() => meadow.state());
    assert.equal((await current()).mode, 'title');
    await p.screenshot({ path: out + '/' + id + '-title.png' });
    await press('#again');
    await p.waitForFunction(() => meadow.state().mode === 'talk');
    assert.equal((await current()).room, 0);
    assert.ok((await p.locator('#speech').innerText()).trim());
    await p.screenshot({ path: out + '/' + id + '-opening.png' });
    await press('#skip');
    await p.waitForFunction(() => meadow.state().mode === 'play' && stats.frames > 6, null, { polling: 50 });
    const start = await current();
    assert.equal(start.room, 0);
    assert.equal(start.total, 12);
    const stored = await p.evaluate(() => ({
      previous: localStorage.getItem('meadow:voyage:1'),
      campaign: JSON.parse(localStorage.getItem('yuki:star-sea:2')),
    }));
    assert.equal(stored.previous, legacy);
    assert.deepEqual(stored.campaign.seen, [0]);
    assert.equal(stored.campaign.cleared, 0);
    assert.deepEqual(stored.campaign.gear, [null, null, null]);
    assert.deepEqual(stored.campaign.memories, []);
    // A redraw uses the frame and several skill icons. Count idle repaints, not draw calls per panel.
    const idle = await p.evaluate(() => ({ ...stats }));
    assert.ok(idle.hud > 0);
    await p.waitForFunction((n) => stats.frames >= n + 4, idle.frames, { polling: 25 });
    assert.equal(await p.evaluate(() => stats.hud), idle.hud);
    if (compact) await p.locator('[data-key=KeyJ]').tap();
    else await p.keyboard.press('j');
    await p.waitForFunction(() => meadow.state().action === 'slash');
    release();
    await p.waitForFunction(() => stats.tracks === 1);
    await p.locator('#pause').click();
    await p.locator('#again').waitFor();
    await p.waitForTimeout(100);
    const paused = await p.evaluate(() => stats.frames);
    await p.waitForTimeout(250);
    assert.equal(await p.evaluate(() => stats.frames), paused);
    assert.equal(await p.evaluate(() => meadow.state().mode), 'pause');
    await p.locator('#again').click();
    await p.waitForFunction((n) => stats.frames > n + 3, paused, { polling: 50 });
    await p.keyboard.press('r');
    assert.equal((await current()).kills, 0);
    assert.equal((await current()).mode, 'play');
    await p.screenshot({ path: out + '/' + id + '.png' });
    if (compact) {
      await p.setViewportSize({ width: 844, height: 390 });
      await p.screenshot({ path: out + '/landscape.png' });
      if (!useWebKit) await twoThumbs(p);
    }
    assert.deepEqual(errors, []);
    assert.equal(packs.filter((name) => name.startsWith('meadow-visuals')).length, 1);
    assert.equal(packs.filter((name) => name.startsWith('meadow-aac')).length, 1);
    assert.equal(packs.filter((name) => name.startsWith('meadow-ogg')).length, Number(compact));
    const measured = await p.evaluate(() => ({ ...stats }));
    const firstLoad = packs.slice();
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.meadow);
    const resumed = await current();
    assert.equal(resumed.mode, 'play');
    assert.equal(resumed.room, 0);
    assert.equal(await p.evaluate(() => localStorage.getItem('meadow:voyage:1')), legacy);
    if (compact) {
      await p.goto(new URL('/', site).href);
      assert.equal(
        await p.locator('[data-voyage]').count(),
        0,
        'A completed legacy save changed the new homepage'
      );
    }
    assert.deepEqual(errors, []);
    results.push({ id, packs: firstLoad, stats: measured, seen: stored.campaign.seen, resumed: resumed.mode });
    await p.close();
  }
  await writeFile(out + '/results.json', JSON.stringify(results, null, 2));
  console.log(results);
} finally {
  await browser.close();
}
