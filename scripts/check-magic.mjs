// Play from the capital checkpoint. Only keyboard and pointer events drive combat.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const root = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? 'http://127.0.0.1:4321';
const file = root.startsWith('file:');
const safari = process.argv.includes('--webkit');
const out = '.astro/magic/' + (file ? 'offline-' : '') + (safari ? 'webkit' : 'chrome');
await mkdir(out, { recursive: true });
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [],
  shots = {};
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem(
      'yuki:star-sea:2',
      JSON.stringify({ room: 14, cleared: 14, seen: [14], memories: [], gear: [null, null, 2] })
    );
    const frames = new Map();
    let now = 0,
      id = 0;
    const real = performance.now.bind(performance);
    performance.now = () => (window.meadow ? now : real());
    window.requestAnimationFrame = (f) => {
      frames.set(++id, f);
      return id;
    };
    window.cancelAnimationFrame = (i) => frames.delete(i);
    window.step = (n) => {
      while (n-- > 0) {
        now += 1000 / 60;
        const callbacks = [...frames.values()];
        frames.clear();
        for (const f of callbacks) f(now);
      }
      return meadow.state();
    };
  });
  await page.goto(file ? root : new URL('/play/', root).href);
  await page.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 20000 });
  const { keyboard } = page;
  const tap = (key) => keyboard.press(key);
  const step = (n) => page.evaluate((n) => window.step(n), n);
  async function until(predicate) {
    for (let n = 0; n < 120; n++) {
      const s = await step(1);
      if (predicate(s)) return s;
    }
    assert.fail('Timed out waiting for ' + predicate);
  }
  async function shot(name) {
    const { action, skill, ultimate, casting, sp, x, y, cooldowns, foes } = await step(0);
    shots[name] = {
      action,
      skill,
      ultimate,
      casting,
      sp,
      x,
      y,
      cooldowns,
      foes: foes.map(({ hp, mark, role }) => ({ hp, mark, role })),
    };
    await page.screenshot({ path: out + '/' + name + '.png' });
  }
  async function approach(distance) {
    await keyboard.down('d');
    await until((s) => s.foes.some((m) => m.hp && Math.abs(m.x - s.x) <= distance));
    await keyboard.up('d');
  }
  const start = await step(3);
  assert.equal(start.mode, 'play');
  await shot('rail');
  // Cast away from the patrol. A quiet screen should repaint the bar only
  // when this slot actually changes on the way down to zero.
  await keyboard.down('a');
  await tap('1');
  await keyboard.up('a');
  shots.repaint = await page.evaluate(() => {
    const c = document.querySelector('#rail').getContext('2d');
    const capture = () => new Uint32Array(c.getImageData(866, 18, 108, 116).data.buffer);
    const draw = c.drawImage;
    const counts = { frames: 360, paints: 0, unchanged: 0, full: 0 };
    let previous = capture(),
      dirty = false;
    c.drawImage = function (...args) {
      dirty = true;
      if (args.length === 3 || args[3] >= 854) counts.full++;
      return draw.apply(this, args);
    };
    for (let i = 0; i < counts.frames; i++) {
      step(1);
      if (!dirty) continue;
      const current = capture();
      counts.paints++;
      if (current.every((n, j) => previous[j] === n)) counts.unchanged++;
      previous = current;
      dirty = false;
    }
    c.drawImage = draw;
    return counts;
  });
  assert.ok(shots.repaint.paints > 0);
  assert.equal(shots.repaint.unchanged, 0);
  assert.ok(shots.repaint.full < shots.repaint.paints, 'cooldown should not repaint the full HUD');
  await tap('r');
  await step(3);
  await approach(205);
  await keyboard.down('Space');
  await tap('k');
  const launch = await step(9);
  await keyboard.up('Space');
  assert.ok(!launch.floor && launch.magic > 0);
  await shot('lance');
  const frozen = await until((s) => s.foes[0].mark === 0);
  await shot('frozen');
  await tap('q');
  assert.equal((await step(1)).magic, 0);
  await tap('3');
  const burst = await until((s) => s.foes[0].mark === 2);
  assert.ok(burst.cooldowns[0] > 0 && burst.cooldowns[2] > 0);
  assert.ok(burst.sp >= frozen.sp + 9 + 8);
  assert.ok(frozen.foes[0].hp - burst.foes[0].hp > Math.round((burst.power + 18) * 1.25));
  assert.equal(burst.foes.filter((m) => m.mark === 2).length, 3);
  await step(7);
  await shot('chain');
  await step(10);
  const bar = await page.locator('#rail').boundingBox();
  const galeX = bar.x + (bar.width * 637) / 854;
  await page.mouse.move(galeX, bar.y + bar.height / 2);
  const hover = await page
    .locator('#rail')
    .evaluate((el) => ({ cursor: getComputedStyle(el).cursor, hint: el.title }));
  assert.equal(hover.cursor, 'pointer');
  assert.match(hover.hint, /8 SP/);
  await page.mouse.click(galeX, bar.y + bar.height / 2);
  await page.mouse.move(0, 0);
  await until((s) => s.cooldowns[3] > 0);
  await step(8);
  await shot('gale');
  await tap('2');
  const fan = await until((s) => s.cooldowns[1] > 0);
  assert.ok(fan.cooldowns.every((t) => t > 0));
  await step(7);
  await shot('fan');
  await tap('2');
  const cooldown = await step(23);
  assert.ok(cooldown.cooldowns[1] < fan.cooldowns[1]);
  await until((s) => s.sp === 100);
  await approach(145);
  const ready = await step(1);
  await tap('i');
  assert.equal((await step(4)).sp, 0);
  await step(28);
  await shot('snow');
  assert.equal(shots.snow.casting, 4);
  assert.ok(shots.snow.foes.some((m, i) => m.hp < ready.foes[i].hp));
  await tap('r');
  await step(3);
  await approach(100);
  await tap('3');
  const marked = await until((s) => s.foes[0].mark === 2);
  await keyboard.down('d');
  await keyboard.down('j');
  const cut = await until((s) => s.foes[0].mark === undefined && s.foes[0].hp < marked.foes[0].hp);
  assert.ok(cut.sp >= marked.sp + 9 + 8);
  await shot('sword');
  await until((s) => s.sp === 100);
  await keyboard.up('d');
  await keyboard.up('j');
  await tap('u');
  await tap('i');
  await until((s) => s.action === 'storm');
  await step(24);
  await shot('sun');
  assert.equal(shots.sun.casting, 5);
  assert.equal(shots.sun.sp, 0);
  await step(17);
  await shot('impact');
  assert.ok(shots.impact.foes.some((m, i) => m.hp < shots.sun.foes[i].hp));
  assert.deepEqual(errors, []);
  console.log('Magic and sword combinations passed.', out);
} finally {
  await browser.close();
  await writeFile(out + '/checks.json', JSON.stringify({ errors, shots }, null, 2));
}
