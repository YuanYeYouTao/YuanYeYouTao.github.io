// Drive the live controls through every room without writing game or save state.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const site = process.argv.slice(2).find((arg) => !arg.startsWith('--')) || 'http://127.0.0.1:4321';
const mobile = process.argv.includes('--mobile');
const out = '.astro/journey/' + (mobile ? 'mobile' : 'desktop');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
// Zero-based map positions in the shooting script. Quiet maps have neither kind of scene.
const scenes = [0, 2, 4, 5, 7, 9, 10, 12, 14, 15, 17, 19, 22, 24, 25, 29];
const sides = [1, 6, 8, 11, 13, 16, 21, 23, 26, 27];
const trace = [],
  story = [],
  interactions = {},
  messages = [],
  restores = [],
  errors = [];

try {
  const context = await browser.newContext({
    hasTouch: mobile,
    isMobile: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 760 },
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => {
    const frames = new Map();
    let id = 0,
      now = 0;
    const real = performance.now.bind(performance);
    performance.now = () => (window.meadow ? now : real());
    window.requestAnimationFrame = (f) => {
      frames.set(++id, f);
      return id;
    };
    window.cancelAnimationFrame = (i) => frames.delete(i);
    window.advance = (n) => {
      while (n-- > 0) {
        now += 1000 / 60;
        const q = [...frames.values()];
        frames.clear();
        for (const f of q) f(now);
      }
      return window.meadow.state();
    };
    const held = new Set();
    window.walk = (count) => {
      const key = (code, down) => {
        if (held.has(code) === down) return;
        if (down) held.add(code);
        else held.delete(code);
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
      };
      const tap = (code) => {
        key(code, true);
        key(code, false);
      };
      let s = meadow.state();
      const room = s.room;
      for (let n = 0; n < count && s.room === room && s.mode === 'play'; ++n) {
        const live = s.foes.filter((f) => f.hp > 0);
        const near = live.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
        const rush = ['escape', 'fire'].includes(s.goal);
        const enemy = s.goal === 'hunt' ? s.foes.at(-1) : near;
        const target = rush ? (s.lantern ?? s.width) : (enemy?.x ?? s.width);
        const dx = target - s.x,
          dist = Math.abs(dx);
        const danger = live.some(
          (f) => f.state === 'tell' && f.delay - f.age < 0.12 && Math.abs(f.x - s.x) < 150
        );
        const storm = s.sp === 100 && near && Math.abs(near.x - s.x) < 175;
        if (s.platform && !rush && enemy?.y > s.y + 60 && dist < 110) tap('KeyS');
        key('KeyA', dx < -28);
        key('KeyD', dx > 36);
        key(
          'KeyJ',
          !!enemy &&
            !storm &&
            (!rush ? dist < 102 : s.lantern !== undefined && dist < 47 && Math.abs(near.x - s.x) < 96)
        );
        if (storm) tap('KeyI');
        else if (near && !s.magic && Math.abs(near.x - s.x) < 290) tap('KeyK');
        else if (!s.dodge && (rush ? dist > 175 : danger)) tap('KeyL');
        if (((rush && dist > 190) || (!s.memory && Math.abs(s.x - s.shard) < 88)) && s.floor) tap('Space');
        const hadReward = s.door;
        s = advance(5);
        // Leave time to reload before walking through the first cleared gate.
        if (room === 0 && !hadReward && s.door) break;
      }
      if (s.room !== room || s.mode !== 'play') for (const code of held) key(code, false);
      return s;
    };
  });
  const load = async () => {
    await page.waitForFunction(() => !!window.meadow, null, { polling: 25, timeout: 25000 });
    return page.evaluate(() => advance(2));
  };
  const capture = (name) => page.screenshot({ path: out + '/' + name + '.png', animations: 'disabled' });
  const step = (n) => page.evaluate((n) => advance(n), n);
  const click = async (selector) => {
    const button = page.locator(selector);
    assert.ok(await button.isVisible(), selector + ' is not visible');
    // Under the manually stepped clock, Playwright's normal actionability wait
    // for two stable animation frames would never finish.
    const point = await button.evaluate((el) => {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      const rect = el.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    if (mobile) await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
  };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('yuki:star-sea:2')));
  const screen = () =>
    page.evaluate(() => {
      const visible = (id) => !!document.getElementById(id).getClientRects().length;

      return {
        text: document.getElementById('speech').textContent.trim(),
        speaker: document.querySelector('#veil h1').textContent.trim(),
        status: document.getElementById('status').textContent.trim(),
        portrait: visible('keepsake'),
        photo: visible('souvenir'),
        order: [...document.querySelectorAll('#answers [data-order]')].map((el) => el.textContent),
        selected: document.querySelector('#answers [aria-pressed=true]')?.dataset.order,
      };
    });
  const read = async (kind, id) => {
    const mode = kind === 'ending' ? 'ending' : 'talk';
    const label = kind + '-' + id;
    const entry = { kind, id, lines: [] };
    story.push(entry);
    const pages = new Set();
    assert.equal(state.mode, mode, label);
    if (kind !== 'ending') {
      assert.ok(await page.locator('#skip').isVisible());
      const dock = await page.locator('#folio').boundingBox();
      const view = await page.locator('#game').boundingBox();
      assert.ok(dock.y > view.y + view.height * 0.53, label + ' should leave the action visible');
    }
    if (id % 5 === 4 || id === 0 || kind === 'ending') await capture(label);
    while (state.mode === mode) {
      assert.equal(state.room, id);
      const line = await screen();
      if (kind === 'ending' && line.photo) {
        entry.photo = line;
        break;
      }
      assert.ok(line.text && !/undefined|\[object Object\]/.test(line.text), label + ' blank dialogue');
      const signature = JSON.stringify([line.status, line.speaker, line.text]);
      assert.ok(!pages.has(signature), label + ' stopped at ' + line.text);
      pages.add(signature);
      entry.lines.push(line);
      if (kind === 'ending' && (await page.locator('#veil[data-cue="lever"]').count())) {
        assert.match(await page.locator('#again').innerText(), /拉下|Pull/);
        await capture('lever');
      }
      if (id === 0 && entry.lines.length === 2) await capture('yuki-talk');
      if (kind === 'scene' && (id === 0 || id === 29) && entry.lines.length === 1) {
        await click('#chart');
        assert.equal(await page.locator('#collection button').count(), id + 1);
        await click('#chart');
        assert.equal((await screen()).text, line.text);
      }
      assert.doesNotMatch(line.text, /阿禾|\bRen\b|覆写|阿雪|overwrit|\{.*\}/i);
      if (line.order.length) {
        assert.equal(id, 12);
        assert.equal(line.order.length, 3);
        const idChosen = mobile ? 2 : 1;
        await click('[data-order="' + idChosen + '"]');
        const answer = await screen();
        interactions.order = { id: idChosen, text: answer.order[idChosen] };
        assert.equal(answer.selected, String(idChosen));
        await capture('order');
      }
      if (kind === 'ending' && interactions.order && line.text.includes(interactions.order.text))
        messages.push(line.text);
      if (line.order.length || (entry.lines.length === 2 && (kind === 'ending' || [0, 7, 24].includes(id)))) {
        const after = await screen();
        await page.reload();
        state = await load();
        assert.equal(state.mode, mode, label + ' resumed in the wrong mode');
        assert.equal(state.room, id);
        assert.deepEqual(await screen(), after, label + ' resumed at the wrong line');
        if (interactions.order) assert.equal((await saved()).order, interactions.order.id);
        restores.push(label);
      }
      await click('#again');
      state = await step(2);
    }
    assert.ok(entry.lines.length > 1, label + ' ended prematurely');
    if (mode === 'talk') {
      assert.equal(state.mode, 'play', label);
      assert.equal(state.room, id);
      if (kind === 'scene') assert.ok((await saved()).seen.includes(id), label + ' not marked as read');
    } else assert.ok(entry.photo, 'No ending image');
  };
  await page.goto(new URL(mobile ? '/en/play/' : '/play/', site).href, { timeout: 35000 });
  let state = await load();
  assert.equal(state.mode, 'title');
  await capture('title');
  await click('#again');
  state = await step(2);
  assert.equal(state.room, 0);
  await read('scene', 0);
  // Check both impulses separately. A held key must not spend the second
  // jump. No third impulse is available until the feet touch a surface.
  const start = state.y;
  await capture('friends');
  for (const key of ['q', 'u']) {
    const current = page.locator(key === 'q' ? '#skill-name' : '#ultimate-name');
    const before = await current.textContent();
    await page.keyboard.press(key);
    await step(1);
    assert.notEqual(await current.textContent(), before);
  }
  for (const key of ['q', 'q', 'q', 'u']) await page.keyboard.press(key);
  await page.keyboard.down('Space');
  const apex = await step(21);
  assert.ok(apex.y < start - 98 && apex.airJump);
  await page.keyboard.up('Space');
  await page.keyboard.down('Space');
  const twice = await step(18);
  assert.ok(twice.y < apex.y - 66 && !twice.airJump);
  await page.keyboard.up('Space');
  await page.keyboard.press('Space');
  assert.ok((await step(6)).y >= twice.y);
  await page.keyboard.press('s');
  assert.ok((await step(19)).floor);
  assert.ok((await step(1)).airJump);
  await page.keyboard.press('r');
  state = await step(2);
  const first = state.ledges[0];
  await page.keyboard.down('d');
  for (let i = 0; i < 100 && state.x < first.x - 110; i++) state = await step(1);
  await page.keyboard.down('Space');
  await step(19);
  await page.keyboard.up('Space');
  await page.keyboard.down('Space');
  state = await step(11);
  await page.keyboard.up('Space');
  for (let i = 0; i < 30 && state.x < first.x + first.w / 2; i++) state = await step(1);
  await page.keyboard.up('d');
  state = await step(24);
  for (let n = 0; n < 10 && !state.floor; n++) state = await step(1);
  await capture('upper-route');
  assert.equal(state.y, first.y);
  assert.ok(state.floor && state.airJump && state.pickups > 0);
  await page.keyboard.press('s');
  assert.ok((await step(14)).y > first.y);
  await page.keyboard.press('r');
  state = await step(2);
  for (let id = 0; id < 30; id++) {
    assert.equal(state.room, id);
    // The prologue already ran once. Restarts and backtracking must not play it again.
    if (id !== 0 && scenes.includes(id)) await read('scene', id);
    assert.equal(state.mode, 'play');
    if (id === 2 || id === 17) await capture('spells-' + id);
    if (id % 5 === 0 || ['escort', 'fire'].includes(state.goal)) await capture('region-' + id);
    assert.ok(state.foes.every((f) => Number.isFinite(f.x) && Number.isFinite(f.y)));
    if (sides.includes(id)) {
      assert.ok(await page.locator('#talk').isVisible(), 'No side character for room ' + id);
      // The desktop route reads every line. On touch, walk past one optional scene.
      if (mobile && id === 27) story.push({ id, kind: 'bypass' });
      else {
        if (mobile) await click('#talk');
        else await page.keyboard.press('e');
        state = await step(2);
        await read('side', id);
      }
    }
    let past;
    for (let i = 0; i < 48 && state.mode === 'play' && state.room === id; i++) {
      past = state;
      state = await page.evaluate(() => walk(36));
      if (state.mode === 'loading') {
        await page.waitForFunction(() => meadow.state().mode !== 'loading', null, {
          polling: 25,
          timeout: 25000,
        });
        state = await step(2);
      }
      if (id % 5 === 4 && i === 1) await capture('boss-' + id);
      if (state.room === id && state.mode === 'play' && state.x > state.width - 480)
        await capture('gate-' + id);
      if (id === 0 && state.room === id && state.door && !past.door) {
        const relics = (await saved()).relics;
        await page.reload();
        state = await load();
        assert.equal(state.mode, 'play');
        assert.equal(state.foes.length, 0);
        assert.deepEqual((await saved()).relics, relics);
        restores.push('door-0');
      }
    }
    trace.push(past);
    console.log(id, past.goal, state.mode, past.kills, past.hp, Math.round(past.time));
    if (id !== 29 && state.room !== id + 1) await capture('stopped-' + id);
    assert.deepEqual(errors, []);
    if (id !== 29) assert.equal(state.room, id + 1);
    if (id === 0) {
      // Both sides of the transition are playable, without a victory modal.
      await page.keyboard.down('a');
      state = await step(32);
      await page.keyboard.up('a');
      assert.equal(state.room, 0);
      assert.ok(state.x > state.width - 320);
      await page.keyboard.down('d');
      state = await step(46);
      await page.keyboard.up('d');
      assert.equal(state.room, 1);
      await page.reload();
      state = await load();
      assert.equal(state.room, 1);
      assert.equal(state.mode, 'play');
      assert.deepEqual((await saved()).seen, [0]);
      await click('#pause');
      const recap = await page.locator('#recap').innerText();
      assert.ok(/列车|火车|train|车站|夜车/i.test(recap) && !/司命|零号|Zero/.test(recap));
      await capture('recap');
      await click('#ledger');
      assert.ok((await page.locator('#collection').innerText()).includes(recap));
      await click('#ledger');
      await click('#bag');
      await capture('gear');
      await click('[data-slot="3"]');
      await click('[data-art="1"]');
      await capture('spell');
      await click('#equip');
      await click('[data-art="0"]');
      await click('#equip');
      await click('#bag');
      await click('#again');
    }
  }
  assert.equal(state.mode, 'ending');
  assert.deepEqual(errors, []);
  await read('ending', 29);
  const roomsOf = (kind) => story.filter((entry) => entry.kind === kind).map((entry) => entry.id);
  assert.deepEqual(roomsOf('scene'), scenes);
  assert.deepEqual(roomsOf('side'), mobile ? sides.slice(0, -1) : sides);
  assert.deepEqual(roomsOf('bypass'), mobile ? [27] : []);
  assert.ok(story.some((entry) => entry.lines?.some((l) => l.portrait)));
  assert.ok(messages.length, 'Missing the order placed on the bridge');
  assert.deepEqual(restores, ['scene-0', 'door-0', 'scene-7', 'scene-12', 'scene-24', 'ending-29']);
  const finished = await saved();
  assert.ok(finished.complete);
  assert.ok(finished.havens.length > 0 && finished.havens.length <= 10);
  assert.equal(finished.havens.length, new Set(finished.havens).size);
  assert.equal(finished.order, interactions.order.id);
  assert.deepEqual(finished.seen, scenes);
  assert.equal(finished.relics.length, new Set(finished.relics).size);
  await page.locator('#souvenir').evaluate((el) => el.decode());
  await capture('photo');
  await click('#ledger');
  await page
    .locator('#collection summary')
    .first()
    .evaluate((el) => el.click());
  await capture('ledger');
  await click('#ledger');
  assert.equal(await page.locator('#souvenir').isVisible(), true);
  const home = await page.context().newPage();
  await home.goto(new URL('/', site).href, { timeout: 25000 });
  await home.locator('[data-voyage]').waitFor({ state: 'attached' });
  await home.close();
  await click('#again');
  state = await step(2);
  assert.equal(state.room, 0);
  assert.equal(state.mode, 'talk');
  assert.equal((await screen()).text, story[0].lines[0].text);
  const restarted = await saved();
  for (const field of ['gear', 'relics', 'memories', 'finds'])
    assert.deepEqual(restarted[field], finished[field], field + ' lost on replay');
  assert.deepEqual(errors, []);
} catch (error) {
  errors.push(error.message);
  const page = browser.contexts()[0]?.pages()[0];
  if (page) await page.screenshot({ path: out + '/failure.png' }).catch(() => {});
  throw error;
} finally {
  await writeFile(
    out + '/journey.json',
    JSON.stringify({ errors, trace, story, interactions, messages, restores }, null, 2)
  );
  await browser.close();
}
