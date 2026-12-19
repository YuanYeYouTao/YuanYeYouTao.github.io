import { market } from './shop.mjs';
import { townInfo } from './wayside.mjs';
import { cafe } from './cafe.mjs';
import train from './star-sea/night-train.webp?url';
import { bossCue } from './critters.mjs';
import { armory } from './armory.mjs';
// Keep the game loop asleep while the player reads, equips or retraces a route.
const $ = (id) => document.getElementById(id);
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function button(text, click) {
  const el = node('button', text);
  el.type = 'button';
  el.onclick = click;
  return el;
}
const number = (r) => String(r.zone + 1).padStart(2, '0') + '–' + (r.stage + 1);
export function preloadCover() {
  $('souvenir').src = train;
}
export function logbook(en, book, actions) {
  const { data, read, story } = book;
  const still = $('still');
  const veil = $('veil');
  const answers = $('answers');
  const orders = en
    ? ['grilled rice ball', 'egg sandwich', 'red bean bun']
    : ['烤饭团', '鸡蛋三明治', '红豆面包'];
  function wording(text) {
    if (!data.havens.length && text.includes('{saved}'))
      return en
        ? 'Diana set an empty sugar jar by the east window. Just in case.'
        : 'Diana 往东边的窗台上放了个空糖罐。万一路上还有谁来呢。';
    return text.replaceAll('{order}', orders[data.order]).replaceAll('{saved}', data.havens.length);
  }
  let reading = false;
  function cover() {
    still.style.backgroundImage = 'url("' + train + '")';
    still.hidden = false;
  }
  function breakfast() {
    for (const [id, name] of orders.entries()) {
      const choice = button(name, () => {
        data.order = id;
        book.save();
        for (const item of answers.children) item.setAttribute('aria-pressed', String(item === choice));
      });
      choice.dataset.order = id;
      choice.setAttribute('aria-pressed', String(id === data.order));
      answers.append(choice);
    }
  }
  const tabs = ['bag', 'chart', 'ledger', 'cafe'];
  const list = $('collection');
  let room, activeTab, again, timeout;
  const title = $('veil').querySelector('h1');
  const labels = tabs.map((id) => $(id).textContent);
  const count = () => data.memories.length + ' / 30';
  function recap() {
    if (data.finished) return wording(story.recap.at(-1));
    const last = story.rooms.findLast(
      (r) => r.zone === room.zone && r.id <= room.id && data.seen.includes(r.id)
    );
    return wording(last?.main?.recap ?? story.recap[room.zone]);
  }
  function tab(id) {
    activeTab = id;
    $('veil').toggleAttribute('data-reading', !id && reading);
    list.hidden = !id;
    $('scene-text').hidden = !!id;
    tabs.forEach((t, i) => {
      $(t).textContent = t === id ? (en ? '‹ Return' : '‹ 返回') : labels[i];
      $(t).setAttribute('aria-pressed', String(id === t));
    });
    list.replaceChildren();
    if (!id) return;
    const heading = (text) => list.append(node('h2', text));
    if (id === 'market') {
      market(list, room, book, actions, en);
    } else if (id === 'cafe') {
      cafe(list, room, book, actions, en);
    } else if (id === 'bag') {
      armory(list, room, book, actions, en);
    } else if (id === 'chart') {
      heading(en ? 'Revisit a room · restarts combat' : '选择关卡重新出发');
      for (let i = 0; i < 30 && i <= (data.unlocked ?? data.room); i++) {
        const r = read(i);
        if (!r.stage) list.append(node('h3', r.area));
        const link = button('', () => actions.go(i));
        link.append(
          node('strong', number(r) + '  ' + r.title),
          node(
            'span',
            (i === room.id ? '◀  ' : '') + (data.memories.includes(i) ? '✦' : '◇') + (r.boss ? '  ♛' : '')
          )
        );
        list.append(link);
      }
    } else {
      heading(en ? 'Previously' : '前情');
      list.append(node('p', recap()));
      if (data.unlocked >= 20 || data.havens.length)
        list.append(node('p', (en ? 'Towns sheltered · ' : '带上车的城镇 · ') + data.havens.length + '/10'));
      heading((en ? 'Travel notes　' : '沿途见闻　') + count());
      list.append(
        node(
          'p',
          en
            ? 'Every five gold notes add 4 max HP. Open a stop to reread its dialogue.'
            : '每收集五份金色见闻，生命上限增加 4。点开地名可重读对话。'
        )
      );
      function script(block, scene, end) {
        if (!scene) return;
        block.append(node('h3', scene.title));
        const cut = scene === end ? data.page.line + 1 : scene.lines.length;
        for (const sentence of scene.lines.slice(0, cut)) {
          const line = node('p', '');
          if (sentence.speaker) line.append(node('strong', sentence.speaker), '　');
          line.append(wording(sentence.text));
          block.append(line);
        }
      }
      for (const r of story.rooms.slice(0, (data.unlocked ?? data.room) + 1)) {
        if (!r.stage) list.append(node('h3', r.area));
        const found = data.memories.includes(r.id);
        const entry = node('article', '');
        entry.append(
          node('strong', number(r) + '　' + r.title),
          node('span', found ? '✦ ' + wording(r.note) : '◇')
        );
        if (!r.main && !r.side && !(r.local && data.visited?.includes(r.id))) {
          list.append(entry);
          continue;
        }
        const page = node('details', ''),
          head = node('summary', '');
        head.append(entry);
        page.append(head);
        const current = data.page && r === room ? r[data.page.scene] : null;
        script(page, r.main, current);
        script(page, r.side, current);
        if (r.local && data.visited?.includes(r.id)) script(page, r.local);
        list.append(page);
      }
      if (data.complete) {
        const page = node('details', '');
        page.append(node('summary', story.finale.title));
        script(page, story.finale);
        list.append(page);
      }
    }
    list.scrollTop = 0;
  }
  for (const id of tabs) $(id).onclick = () => tab(id === activeTab ? null : id);

  function announce(text, delay = 2100) {
    clearTimeout(timeout);
    const el = $('message');
    el.textContent = text;
    el.classList.remove('quiet');
    timeout = setTimeout(() => el.classList.add('quiet'), delay);
  }
  function begin(r) {
    room = r;
    $('number').textContent = number(r);
    $('boss-health').hidden = !r.boss;
    if (!data.pending) announce(r.title + '　·　' + wording(r.intro), 3800);
    else $('message').classList.add('quiet');
  }
  let last = '',
    hp = -1;
  function track(quest, boss, cave, town) {
    const line = town
      ? town.name + (en ? ' · Safe' : ' · 安全区')
      : cave
        ? cave.opened
          ? en
            ? 'Find the upper exit'
            : '寻找上层出口'
          : en
            ? 'Search the vault'
            : '探索藏宝室'
        : bossCue(boss, en) || quest.objective();
    if (line !== last) {
      $('goal').textContent = last = line;
    }
    const mark = quest.memory ? '✦' : '◇';
    if ($('mark').textContent !== mark) $('mark').textContent = mark;
    if (boss && boss.hp / boss.maxHp !== hp) {
      hp = boss.hp / boss.maxHp;
      $('boss-health').style.transform = 'scaleX(' + hp + ')';
    }
  }

  function loading(busy) {
    $('folio').inert = busy;
    $('loading').hidden = !busy;
  }
  function failed(id) {
    tab(null);
    $('veil').removeAttribute('data-reading');
    $('keepsake').hidden = true;
    title.textContent = en ? 'Connection lost' : '连接中断';
    $('speech').textContent = en ? 'Your checkpoint is safe.' : '已保留本关进度。';
    $('again').hidden = false;
    $('again').textContent = en ? 'Retry' : '重新加载';
    again = () => actions.go(id);
  }
  function face(index) {
    const el = $('keepsake');
    el.hidden = false;
    el.getContext('2d').drawImage(
      actions.art.faces,
      (index % 4) * 128,
      Math.floor(index / 4) * 128,
      128,
      128,
      0,
      0,
      128,
      128
    );
  }

  function primary(label, callback) {
    $('again').hidden = false;
    $('again').textContent = label;
    again = callback;
  }
  function photo() {
    veil.dataset.cue = '';
    answers.replaceChildren();
    reading = false;
    tab(null);
    cover();
    veil.dataset.mode = 'credits';
    $('keepsake').hidden = true;
    title.textContent = story.finale.title;
    $('status').textContent = story.title + '　✦ ' + count();
    $('speech').textContent = '';
    const picture = $('souvenir');
    picture.src = train;
    picture.hidden = false;
    $('reward').textContent = (en ? 'Towns sheltered · ' : '带上车的城镇 · ') + data.havens.length + ' / 10';
    primary(en ? 'Replay with gear' : '保留装备再出发', actions.replay);
  }
  function finishScene() {
    const main = data.page.scene === 'main';
    book.closeScene();
    actions.resume();
    if (main) announce(room.title + '　·　' + wording(room.intro), 4000);
  }
  function speak() {
    const { scene, line } = data.page;
    const ending = scene === 'ending';
    const script = ending ? story.finale : room[scene];
    const sentence = script.lines[line];
    answers.replaceChildren();
    $('reward').textContent = '';
    $('scene-text').scrollTop = 0;
    $('status').textContent = line + 1 + ' / ' + script.lines.length;
    title.textContent = sentence.speaker || (ending ? script.title : room.title);
    $('keepsake').hidden = true;
    if (sentence.face >= 0 && !(ending && sentence.who === 'C')) face(sentence.face);
    if (!ending) actions.stage(sentence);
    $('speech').textContent = wording(sentence.text);
    veil.dataset.cue = sentence.cue ?? '';
    if (sentence.cue === 'order') breakfast();
    if (['phone', 'trip', 'bell'].includes(sentence.cue)) actions.cue(sentence.cue);
    if (sentence.cue === 'console') $('status').textContent = 'YUKI   /   4096';
    if (sentence.cue === 'trip') $('status').textContent = '00:00:00';
    const more = line + 1 < script.lines.length;
    primary(
      sentence.cue === 'lever'
        ? en
          ? 'Pull the lever'
          : '拉下总闸'
        : more
          ? en
            ? 'Next  ›'
            : '继续  ›'
          : ending
            ? en
              ? 'Arrive'
              : '到站了'
            : en
              ? 'Onward'
              : '出发',
      () => {
        if (more) {
          book.bookmark(scene, line + 1);
          speak();
        } else if (ending) {
          book.conclude();
          photo();
        } else finishScene();
      }
    );
  }
  function show(mode) {
    const play = mode === 'play';
    $('journey').hidden = !play;
    answers.replaceChildren();
    const service = mode === 'market' || mode === 'cafe';
    $('shop').hidden = !service;
    for (const id of tabs) $(id).hidden = service || mode === 'local';
    reading = mode === 'local' || mode === 'talk' || (mode === 'ending' && !data.finished);
    veil.dataset.mode = mode;
    veil.dataset.cue = '';
    if (play) return;
    $('keepsake').hidden = true;
    $('souvenir').hidden = true;
    $('scene-text').scrollTop = 0;
    still.hidden = true;
    tab(null);
    $('bookmarks').hidden = mode === 'title' || mode === 'loading';
    $('skip').hidden = mode !== 'talk' && mode !== 'local';
    $('saving').hidden = book.local;
    $('status').textContent = number(room) + '　·　' + room.area;
    $('reward').textContent = '';
    $('speech').textContent = '';
    if (service) {
      tab(mode);
      return;
    }
    if (mode === 'local') {
      const host = townInfo(room.zone, en);
      const lines = room.local.lines;
      const visits = (data.visited ??= []);
      if (!visits.includes(room.id)) {
        visits.push(room.id);
        book.save();
      }
      function chat(i) {
        const item = lines[i];
        face(item.face);
        title.textContent = item.speaker;
        $('status').textContent = host.name + ' · ' + (i + 1) + ' / ' + lines.length;
        $('speech').textContent = wording(item.text);
        const more = i + 1 < lines.length;
        primary(
          more ? (en ? 'Next ›' : '继续 ›') : en ? 'Back to town' : '回到镇上',
          more ? () => chat(i + 1) : actions.resume
        );
      }
      chat(0);
      return;
    }
    if (mode === 'title') {
      cover();
      title.textContent = story.title;
      $('status').textContent = en ? '星 海 刻 痕' : 'Scars of the Star Sea';
      $('speech').textContent = story.hook;
      primary(en ? 'Begin' : '开始旅程', actions.start);
    } else if (mode === 'loading') {
      title.textContent = room.title;
      $('again').hidden = true;
    } else if (mode === 'pause') {
      title.textContent = room.title;
      const summary = node('span', recap());
      summary.id = 'recap';
      $('speech').append(
        summary,
        node(
          'strong',
          (en ? 'Now · ' : '眼下 · ') +
            (data.pending ? (en ? 'Walk right to leave' : '向右走进下一区') : wording(room.intro))
        )
      );
      $('reward').textContent = en
        ? 'Hold J to chain hits. W aims up, S dives. Cast with 1–4 or pick with Q and cast with K. U picks an ultimate, I casts it. E or tap to interact. Enter town at each chapter start to rest, buy potions (H/B) and upgrade gear.'
        : '按住 J 连斩，W 上挑，空中按 S 下劈。1–4 直接施法，也可用 Q 切换、K 施放。U 切换奥义，I 施放。按 E 或点提示交互。每章起点可进镇休息、买药和强化装备。H 回血，B 回能。';
      primary(en ? 'Resume' : '继续', actions.resume);
    } else if (mode === 'lost') {
      title.textContent = en ? 'Yuki fell' : 'Yuki 倒下了';
      $('speech').textContent =
        room.goal === 'escape'
          ? en
            ? 'Jump or dash through flames. Only the gear reward is timed.'
            : '跳起或闪过火柱。倒数只影响装备奖励，超时仍可前进。'
          : en
            ? 'Dodge the red tell. Ice can interrupt a heavy swing.'
            : '看到红色预警时闪避。冰枪能打断重击。';
      primary(en ? 'Try again' : '再试一次', () => actions.go(room.id));
    } else if (reading) speak();
    else photo();
  }
  $('shop').onclick = actions.resume;
  $('skip').onclick = () => {
    if (veil.dataset.mode === 'local') return actions.resume();
    if (activeTab) tab(null);
    else finishScene();
  };
  $('again').onclick = () => {
    actions.audio();
    again();
  };
  function forward() {
    if (!veil.hidden && !$('shop').hidden) return actions.resume();
    if (!activeTab && !veil.hidden && !$('folio').inert && !$('again').hidden) $('again').click();
  }
  function back() {
    if (activeTab) tab(null);
  }
  addEventListener('keydown', (e) => {
    if (e.repeat || e.defaultPrevented || e.target.closest?.('button,a,input')) return;
    if (e.code === 'Enter') {
      e.preventDefault();
      forward();
    }
  });
  $('scene-text').addEventListener('click', (e) => {
    if (reading && !e.target.closest('button')) forward();
  });
  return { track, show, announce, begin, loading, failed, forward, back };
}
