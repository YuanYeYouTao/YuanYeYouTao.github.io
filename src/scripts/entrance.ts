let arrived = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
setupEntrance();
document.addEventListener('astro:after-swap', setupEntrance);
function setupEntrance() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  const ctrl = new AbortController();
  const signal = ctrl.signal;
  const nav = hero.querySelector<HTMLElement>('.destinations')!;
  const resume = nav.querySelector<HTMLAnchorElement>('[data-start]')!;
  try {
    const voyage = JSON.parse(localStorage.getItem('yuki:star-sea:2') || 'null');
    if (voyage?.complete) hero.dataset.voyage = "sea";
    const last = localStorage.getItem(
      document.documentElement.lang === 'en' ? 'last-reading:en' : 'last-reading'
    );
    if (last && JSON.parse(resume.dataset.paths!).includes(last)) resume.href = last;
    const saved = localStorage.getItem('bookmark:' + resume.pathname);
    if (saved) {
      resume.hash = saved;
      resume.hidden = false;
    }
  } catch {}
  const menu = [...nav.querySelectorAll<HTMLAnchorElement>('a:not([hidden])')];
  let index = 0;
  function choose(i: number, focus = false) {
    index = (i + menu.length) % menu.length;
    for (const [k, a] of menu.entries()) a.classList.toggle('lit', index === k);
    const item = menu[index];
    nav.style.setProperty('--row', item.offsetTop + item.offsetHeight / 2 + 'px');
    nav.style.setProperty('--col', item.offsetLeft + item.offsetWidth / 2 + 'px');
    if (focus) item.focus({ preventScroll: true });
  }
  const ro = new ResizeObserver(() => choose(index));
  ro.observe(nav);
  menu.forEach((a, i) => {
    a.onpointerenter = (e) => {
      if (e.pointerType !== 'touch' && !nav.querySelector(':focus-visible')) choose(i);
    };
    a.onfocus = () => choose(i);
  });
  nav.onpointerleave = () =>
    choose(
      Math.max(
        0,
        menu.findIndex((a) => a.matches(':focus-visible'))
      )
    );
  nav.addEventListener('focusout', (e) => {
    if (!nav.contains(e.relatedTarget as Node)) choose(0);
  });
  choose(0);
  if (!arrived && !location.hash && scrollY === 0) hero.classList.add('entering');
  arrived = true;
  const lamp = hero.querySelector<HTMLButtonElement>('[data-lantern]')!;
  const lampLabel = lamp.getAttribute('aria-label')!;
  if (hero.classList.contains('entering') && !reduced.matches) {
    const start = () => lightPath(hero, lamp, signal);
    for (const type of ['pointerdown', 'keydown', 'scroll']) {
      window.addEventListener(type, () => hero.removeEventListener('lake-ready', start), {
        once: true,
        signal,
      });
    }
    if (lamp.closest('[data-unlit]')) hero.addEventListener('lake-ready', start, { signal, once: true });
    else start();
  }
  const view = hero.querySelector<HTMLButtonElement>('[data-view]')!;
  const restore = hero.querySelector<HTMLButtonElement>('.restore')!;
  const overlays = [
    document.querySelector<HTMLElement>('.site-head')!,
    ...hero.querySelectorAll<HTMLElement>('.intro,.controls'),
  ];
  let quiet = false,
    opener = lamp;
  const showLake = (on: boolean) => {
    quiet = on;
    if (on) {
      hero.classList.remove('entering');
      hero.dataset.quiet = 'true';
    } else delete hero.dataset.quiet;
    for (const layer of overlays) layer.inert = on;
    lamp.setAttribute('aria-pressed', String(on));
    lamp.setAttribute('aria-label', on ? lamp.dataset.restore! : lampLabel);
    restore.hidden = !on;
    if (!on) opener.focus({ preventScroll: true });
    else restore.focus({ preventScroll: true });
  };
  hero.onclick = (ev) => {
    const el = ev.target as Element;
    if (quiet) showLake(false);
    else if (view.contains(el) || lamp.contains(el)) {
      opener = view.contains(el) ? view : lamp;
      showLake(true);
    }
  };
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (quiet) {
        if (e.key === 'Escape') showLake(false);
        return;
      }
      if (!nav.contains(e.target as Node)) return;
      const row = getComputedStyle(nav).display === 'flex';
      const prev = row ? 'ArrowLeft' : 'ArrowUp',
        next = row ? 'ArrowRight' : 'ArrowDown';
      if (e.key === next || e.key === prev) {
        e.preventDefault();
        choose(menu.indexOf(e.target as HTMLAnchorElement) + (e.key === next ? 1 : -1), true);
      }
    },
    { signal }
  );
  window.addEventListener(
    'scroll',
    () => {
      if (quiet && scrollY > 60) showLake(false);
    },
    { signal, passive: true }
  );
  document.addEventListener(
    'astro:before-swap',
    () => {
      ro.disconnect();
      ctrl.abort();
    },
    { once: true }
  );
}

function lightPath(hero: HTMLElement, lamp: HTMLElement, signal: AbortSignal) {
  if (
    reduced.matches ||
    !hero.classList.contains('entering') ||
    scrollY > 0 ||
    hero.querySelector('.destinations :is(:focus,:hover)')
  )
    return;
  const mark = hero.querySelector<HTMLElement>('.pointer')!;
  const frame = hero.getBoundingClientRect();
  const start = lamp.getBoundingClientRect();
  const end = mark.getBoundingClientRect();
  const sx = start.x + start.width / 2 - frame.x,
    sy = start.y + start.height / 2 - frame.y;
  const ex = end.x + end.width / 2 - frame.x,
    ey = end.y + end.height / 2 - frame.y - 6;
  const compact = frame.height > frame.width;
  const sparks: HTMLElement[] = [];
  const travel: Keyframe[] = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const x = sx + (ex - sx) * k;
    const y =
      sy +
      (ey - sy) * k +
      Math.sin(k * Math.PI) * (compact ? 30 : frame.height * 0.122) -
      Math.sin(2 * k * Math.PI) * 11;
    travel.push({
      offset: k,
      opacity: Math.min(1, k * 8, (1 - k) * 10),
      transform: `translate(${x - 4}px,${y - 4}px) scale(${0.48 + 0.27 * Math.sin(k * Math.PI)})`,
    });
  }
  hero.classList.add('in-flight');
  function stop() {
    hero.classList.remove('in-flight');
    for (const mote of sparks) mote.remove();
    sparks.length = 0;
  }
  for (let i = 0; i < 4; i++) {
    const mote = document.createElement('i');
    mote.setAttribute('aria-hidden', 'true');
    mote.className = 'mote';
    if (i > 0) mote.style.filter = 'opacity(' + (0.58 - i * 0.13) + ')';
    hero.append(mote);
    sparks.push(mote);
    const journey = mote.animate(
      travel.map((f) => ({ ...f, transform: f.transform + ' scale(' + (1 - i * 0.2) + ')' })),
      {
        duration: 1040,
        delay: 95 + i * 26,
        easing: 'cubic-bezier(.3,.12,.3,1)',
      }
    );
    if (i === 0) journey.onfinish = () => hero.classList.remove('in-flight');
    if (i === 3) journey.onfinish = stop;
  }
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'resize'])
    window.addEventListener(ev, stop, { once: true, signal });
  hero.querySelector('.destinations')?.addEventListener('pointerover', stop, { once: true, signal });
  reduced.addEventListener('change', stop, { once: true, signal });
  signal.addEventListener('abort', stop, { once: true });
}
