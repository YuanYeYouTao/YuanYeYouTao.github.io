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
    await p.addInitScript(() => {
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
    });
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
    await p.waitForFunction(() => window.meadow?.state().total === 12 && stats.frames > 6, null, {
      polling: 50,
    });
    assert.equal(await p.evaluate(() => stats.hud), 1);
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
    assert.equal(await p.evaluate(() => meadow.state().kills), 0);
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
    results.push({ id, packs, stats: await p.evaluate(() => stats) });
    await p.close();
  }
  await writeFile(out + '/results.json', JSON.stringify(results, null, 2));
  console.log(results);
} finally {
  await browser.close();
}
