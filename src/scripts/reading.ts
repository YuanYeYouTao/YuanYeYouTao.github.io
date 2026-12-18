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
  const menu = strip.querySelector<HTMLButtonElement>('.toggle');
  const label = menu?.querySelector('span');
  const list = strip.querySelector<HTMLElement>('#contents');
  const links = [...strip.querySelectorAll<HTMLAnchorElement>('#contents a')];
  const sections = [...prose.querySelectorAll<HTMLElement>('h2[id]')];
  const blocks = [...prose.querySelectorAll<HTMLElement>(':scope > [id]')];
  let selected: HTMLAnchorElement | undefined;
  let current: HTMLElement | undefined;
  let line = 0;
  let saved: string | null | undefined;

  function revealSection() {
    if (!selected || !list?.clientHeight) return;
    const row = selected.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (row.top < frame.top || row.bottom > frame.bottom) {
      list.scrollTop += row.top - frame.top - (frame.height - row.height) / 2;
    }
  }

  function toggle(open: boolean) {
    menu?.setAttribute('aria-expanded', String(open));
    if (open) {
      strip.toggleAttribute('data-above', strip.getBoundingClientRect().top > innerHeight / 2);
      revealSection();
    }
  }
  menu?.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  list?.addEventListener('click', () => toggle(false));
  function closeOutside(event: Event) {
    if (!strip.contains(event.target as Node)) toggle(false);
  }
  document.addEventListener('pointerdown', closeOutside, { signal });
  document.addEventListener('focusin', closeOutside, { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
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
      if (label) label.textContent = selected?.textContent || contents;
      revealSection();
    }
    const bookmark = end ? null : block?.id;
    if (bookmark !== undefined && saved !== bookmark) remember(path, bookmark ?? undefined);
    current = block;
    saved = bookmark;
  }

  function layout() {
    line = parseFloat(getComputedStyle(prose).scrollMarginTop) + 1;
    progress();
    revealSection();
  }

  const status = strip.querySelector<HTMLElement>('[role=status]')!;
  let timer: number;
  const copy = strip.querySelector<HTMLButtonElement>('[data-copy-link]')!;
  copy.addEventListener('click', async () => {
    toggle(false);
    const link = new URL(path, location.origin);
    link.hash = current?.id ?? '';
    try {
      await navigator.clipboard.writeText(link.href);
      copy.setAttribute('data-copied', '');
      status.textContent = en ? 'Link copied' : '已複製閱讀連結';
    } catch {
      status.textContent = failure;
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      copy.removeAttribute('data-copied');
      status.textContent = '';
    }, 1800);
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
  // Run after the router restores the reading position.
  const initial = requestAnimationFrame(layout);
  signal.addEventListener('abort', () => cancelAnimationFrame(initial), { once: true });
}
