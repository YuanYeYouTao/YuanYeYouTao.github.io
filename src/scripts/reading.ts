import { readRibbons, ribbonKey } from './ribbons';

// Reading targets use the same inset as native fragment navigation.
function atLine(elements: HTMLElement[], y: number) {
  let lo = 0,
    hi = elements.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (elements[mid].getBoundingClientRect().top <= y) lo = mid + 1;
    else hi = mid;
  }
  return elements[lo - 1];
}

function remember(path: string, id?: string) {
  const last = path.startsWith('/en/') ? 'last-reading:en' : 'last-reading';
  try {
    if (id) {
      localStorage.setItem('bookmark:' + path, id);
      localStorage.setItem(last, path);
    } else {
      localStorage.removeItem('bookmark:' + path);
      if (localStorage.getItem(last) === path) localStorage.removeItem(last);
    }
  } catch {
    // Reading and sharing still work with storage disabled.
  }
}

// A first visit via the client router may load this module after the page-load event.
mountReader();
document.addEventListener('astro:after-swap', mountReader);
function mountReader() {
  const story = document.getElementById('story');
  if (!story) return;
  const controller = new AbortController();
  const { signal } = controller;
  const path = location.pathname;
  const en = document.documentElement.lang === 'en';
  const contents = en ? 'Contents' : '文章目錄';
  const failure = en ? 'Could not copy' : '複製失敗';
  const expand = en ? 'Enlarge diagram' : '放大圖表';
  const copyText = en ? 'Copy' : '複製';
  const bar = story.querySelector('progress')!;
  const prose = story.querySelector<HTMLElement>('.prose')!;
  const strip = story.querySelector<HTMLElement>('.toc')!;
  const menu = strip.querySelector<HTMLButtonElement>('.toggle')!;
  const label = menu.querySelector('span')!;
  const list = strip.querySelector<HTMLElement>('#chapters');
  const links = [...strip.querySelectorAll<HTMLAnchorElement>('#chapters a')];
  const sections = [...prose.querySelectorAll<HTMLElement>('h2[id]')];
  const blocks = [...prose.querySelectorAll<HTMLElement>(':scope > [id]')];
  let selected: HTMLAnchorElement | undefined;
  let current: HTMLElement | undefined;
  let line = 0;
  let saved: string | null | undefined;

  const status = strip.querySelector<HTMLElement>('[role=status]')!;
  let timer: number;
  function announce(message: string) {
    clearTimeout(timer);
    status.textContent = message;
    timer = window.setTimeout(() => {
      copy.removeAttribute('data-copied');
      status.textContent = '';
    }, 2000);
  }

  const pin = strip.querySelector<HTMLButtonElement>('[data-ribbon]')!;
  const addTitle = pin.title;
  const removeTitle = en ? 'Remove bookmark' : '移除書籤';
  const drawer = strip.querySelector<HTMLDetailsElement>('.ribbons')!;
  const rows = drawer.querySelector('nav')!;
  const template = drawer.querySelector('template')!;
  const marks = new Map<HTMLElement, HTMLElement>();
  const localKey = ribbonKey(path);

  function indicate() {
    const marked = marks.has(current || blocks[0]);
    pin.setAttribute('aria-pressed', String(marked));
    pin.title = marked ? removeTitle : addTitle;
  }

  function alignMarks() {
    // Out-of-flow ribbons avoid clipping inside horizontally scrolling figures and tables.
    if (!marks.size) return;
    const top = prose.getBoundingClientRect().top;
    const points = Array.from(
      marks,
      ([block, mark]) => [mark, block.getBoundingClientRect().top - top] as const
    );
    for (const [mark, y] of points) mark.style.top = y + 'px';
  }

  function renderMarks() {
    for (const mark of marks.values()) mark.remove();
    marks.clear();
    rows.replaceChildren();
    const ids = new Set(readRibbons(path));
    for (const block of blocks) {
      if (!ids.has(block.id)) continue;
      const mark = document.createElement('i');
      mark.className = 'margin-ribbon';
      mark.setAttribute('aria-hidden', 'true');
      prose.append(mark);
      marks.set(block, mark);

      const row = template.content.cloneNode(true) as DocumentFragment;
      const link = row.querySelector('a')!;
      const remove = row.querySelector('button')!;
      const text =
        block.querySelector('figcaption')?.lastChild?.textContent ||
        block.textContent ||
        block.querySelector('img')?.alt ||
        '';
      const snippet = text.trim().replace(/\s+/g, ' ').slice(0, 140);
      link.href = '#' + block.id;
      link.textContent = snippet;
      remove.setAttribute('aria-label', removeTitle + ' · ' + snippet.slice(0, 36));
      remove.onclick = () => {
        const index = Array.from(marks.keys()).indexOf(block);
        changeMark(block);
        const buttons = rows.querySelectorAll('button');
        (buttons[index] || buttons[index - 1] || pin).focus({ preventScroll: true });
      };
      rows.append(row);
    }
    drawer.hidden = !marks.size;
    menu.hidden = !list && !marks.size;
    if (menu.hidden) toggle(false);
    drawer.querySelector('small')!.textContent = String(marks.size);
    alignMarks();
    indicate();
    revealSection();
  }

  function changeMark(block: HTMLElement) {
    const ids = new Set(readRibbons(path));
    const adding = !ids.delete(block.id);
    if (adding) ids.add(block.id);
    const ordered = blocks.filter((el) => ids.has(el.id)).map((el) => el.id);
    try {
      if (ordered.length) localStorage.setItem(localKey, JSON.stringify(ordered));
      else localStorage.removeItem(localKey);
    } catch {
      announce(en ? 'Could not save on this device' : '無法在此裝置儲存書籤');
      return;
    }
    if (adding) drawer.open = true;
    renderMarks();
    if (adding) announce(en ? 'Bookmarked on this device' : '已加入此裝置的書籤');
    else announce(en ? 'Bookmark removed' : '已移除書籤');
  }

  // The last passages cannot always scroll up to the reading line. A tap picks one
  // for saving or sharing until the reader scrolls again, without moving auto-resume.
  prose.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target.closest('a, button') || !getSelection()?.isCollapsed) return;
    const block = blocks.find((el) => el.contains(target));
    if (!block) return;
    current?.removeAttribute('data-picked');
    current = block;
    current.setAttribute('data-picked', '');
    indicate();
  });
  pin.hidden = !blocks.length;
  pin.onclick = () => changeMark(current || blocks[0]);
  rows.onclick = (event) => {
    if ((event.target as Element).closest('a')) toggle(false);
  };
  drawer.ontoggle = revealSection;
  window.addEventListener(
    'storage',
    (event) => {
      if (event.key === localKey || event.key === null) renderMarks();
    },
    { signal }
  );
  const observer = new ResizeObserver(alignMarks);
  observer.observe(prose);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });

  function revealSection() {
    if (!selected || !list?.clientHeight) return;
    const row = selected.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (row.top < frame.top || row.bottom > frame.bottom) {
      list.scrollTop += row.top - frame.top - (frame.height - row.height) / 2;
    }
  }

  const sizeMenu = strip.querySelector<HTMLButtonElement>('[data-size-menu]')!;
  const sizes = strip.querySelector<HTMLElement>('#type-size')!;
  const options = sizes.querySelectorAll<HTMLButtonElement>('button');
  function showSizes(open: boolean) {
    sizes.hidden = !open;
    sizeMenu.setAttribute('aria-expanded', String(open));
    if (open) {
      toggle(false);
      strip.toggleAttribute('data-above', strip.getBoundingClientRect().top > innerHeight / 2);
    }
  }
  function setSize(size: string) {
    prose.dataset.textSize = size;
    for (const button of options)
      button.setAttribute('aria-pressed', String(size === button.dataset.fontSize));
  }
  try {
    setSize(localStorage.getItem('reading-size') || 'normal');
  } catch {}
  sizeMenu.hidden = false;
  sizeMenu.onclick = () => showSizes(sizes.hidden);
  for (const button of options)
    button.onclick = () => {
      // Preserve the line of the passage at the top while the article reflows.
      const anchor = atLine(blocks, line);
      const before = anchor?.getBoundingClientRect().top;
      const size = button.dataset.fontSize!;
      setSize(size);
      if (anchor && before !== undefined) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
      try {
        localStorage.setItem('reading-size', size);
      } catch {}
      layout();
    };

  function toggle(open: boolean) {
    menu.setAttribute('aria-expanded', String(open));
    if (open) {
      showSizes(false);
      status.textContent = '';
      strip.toggleAttribute('data-above', strip.getBoundingClientRect().top > innerHeight / 2);
      revealSection();
    }
  }
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  list?.addEventListener('click', () => toggle(false));
  function closeOutside(event: Event) {
    const target = event.target as Node;
    if (!strip.contains(target)) toggle(false);
    if (!sizes.hidden && !sizeMenu.contains(target) && !sizes.contains(target)) showSizes(false);
  }
  document.addEventListener('pointerdown', closeOutside, { signal });
  document.addEventListener('focusin', closeOutside, { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !sizes.hidden) {
        showSizes(false);
        sizeMenu.focus({ preventScroll: true });
      }
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        toggle(false);
        menu.focus({ preventScroll: true });
      }
    },
    { signal }
  );

  function progress() {
    const bottom = prose.getBoundingClientRect().bottom;
    const end = bottom <= innerHeight + 1;
    const section = end ? sections.at(-1) : atLine(sections, line);
    const link = section && links[sections.indexOf(section)];
    const block = atLine(blocks, line);
    bar.value = end ? 1 : scrollY / Math.max(1, bottom + scrollY - innerHeight);
    if (selected !== link) {
      selected?.removeAttribute('aria-current');
      selected = link;
      selected?.setAttribute('aria-current', 'location');
      if (list) label.textContent = selected?.textContent || contents;
      revealSection();
    }
    const bookmark = end ? null : block?.id;
    if (bookmark !== undefined && saved !== bookmark) remember(path, bookmark ?? undefined);
    current?.removeAttribute('data-picked');
    if (current !== block) {
      current = block;
      indicate();
    }
    saved = bookmark;
  }

  function layout() {
    line = parseFloat(getComputedStyle(prose).scrollMarginTop) + 1;
    progress();
    revealSection();
  }

  const copy = strip.querySelector<HTMLButtonElement>('[data-copy-link]')!;
  copy.addEventListener('click', async () => {
    toggle(false);
    const link = new URL(path, location.origin);
    link.hash = current?.id ?? '';
    try {
      await navigator.clipboard.writeText(link.href);
      copy.setAttribute('data-copied', '');
      announce(en ? 'Link copied' : '已複製閱讀連結');
    } catch {
      announce(failure);
    }
  });

  for (const caption of prose.querySelectorAll('.diagram figcaption')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.textContent = expand;
    button.onclick = () => {
      const expanded = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(expanded));
      button.textContent = expanded ? (en ? 'Fit diagram · swipe to pan' : '縮回全圖 · 可左右滑動') : expand;
    };
    caption.prepend(button);
  }

  for (const pre of prose.querySelectorAll('pre')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.textContent = copyText;
    button.setAttribute('aria-label', en ? 'Copy code' : '複製程式碼');
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(pre.innerText);
        button.textContent = en ? 'Copied' : '已複製';
      } catch {
        button.textContent = failure;
      }
      setTimeout(() => (button.textContent = copyText), 1500);
    };
    const wrapper = document.createElement('div');
    wrapper.className = 'code-wrap';
    pre.replaceWith(wrapper);
    wrapper.append(pre, button);
  }

  window.addEventListener('scroll', progress, { passive: true, signal });
  window.addEventListener('resize', layout, { signal });
  document.addEventListener(
    'astro:before-swap',
    (event) => {
      // Parallel translations have matching blocks but language-specific permanent fragments.
      if (current && event.sourceElement?.closest('[data-language]')) {
        const next = event.newDocument.querySelectorAll('.prose > [id]');
        const target = next[blocks.indexOf(current)];
        if (target && next.length === blocks.length) event.to.hash = target.id;
      }
      clearTimeout(timer);
      controller.abort();
    },
    { once: true }
  );
  renderMarks();
  function showRibbons() {
    if (location.hash === '#ribbons' && marks.size) {
      drawer.open = true;
      toggle(true);
    }
  }
  window.addEventListener('hashchange', showRibbons, { signal });
  // Run after the router restores the reading position.
  const initial = requestAnimationFrame(() => {
    layout();
    showRibbons();
  });
  signal.addEventListener('abort', () => cancelAnimationFrame(initial), { once: true });
}
