import { lightSky } from './almanac';
import './weather';

declare global {
  interface Window {
    currentSeason: () => string;
  }
}

const year = ['spring', 'summer', 'autumn', 'winter'];
const resolve = (key: string) => (key === 'auto' ? window.currentSeason() : key);
let selected = 'auto';
let requested = selected;
let request = 0;

function renderPicker(season: string) {
  const label = document.querySelector('[data-label]');
  if (!label) return;
  label.textContent = document.querySelector('[data-choice=' + season + ']')?.textContent?.trim() || season;
  const prompt = document.documentElement.lang === 'en' ? 'Choose a season, currently ' : '選擇季節，現在是';
  document.querySelector('[data-choose]')?.setAttribute('aria-label', prompt + label.textContent);
  for (const item of document.querySelectorAll<HTMLElement>('[data-choice]')) {
    item.setAttribute('aria-pressed', String(item.dataset.choice === selected));
  }
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
reduced.addEventListener('change', () => document.querySelector('.sky .previous')?.remove());
function dissolve(sky: HTMLElement, from: string) {
  sky.replaceChildren();
  if (reduced.matches) return;
  const layer = document.createElement('div');
  layer.className = 'previous';
  layer.style.backgroundImage = 'url(/art/' + from + '.webp)';
  sky.append(layer);
  layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 720, easing: 'ease-in-out' }).onfinish = () =>
    layer.remove();
}

// Decode first. A later gesture supersedes a slow request even if its image arrives last.
async function choose(key: string) {
  const id = ++request;
  requested = key;
  const root = document.documentElement;
  const season = resolve(key);
  const from = root.dataset.season!;
  const scene = document.querySelector<HTMLElement>('.land');
  const notice = document.querySelector<HTMLElement>('.hero .notice');
  if (notice) notice.textContent = '';
  if (scene && (season !== from || scene.hasAttribute('data-unlit'))) {
    const image = new Image();
    const group = document.querySelector('.weather');
    group?.setAttribute('aria-busy', 'true');
    image.src = '/art/' + season + '.webp';
    try {
      await image.decode();
    } catch {
      if (id !== request) return;
      requested = selected;
      group?.removeAttribute('aria-busy');
      if (notice)
        notice.textContent =
          root.lang === 'en' ? 'Couldn’t load the scene. Try again.' : '風景未能載入，請再選一次。';
      return;
    }
    if (id !== request) return;
    if (season !== resolve(key)) return void choose(key);
    if (!scene.hasAttribute('data-unlit')) dissolve(scene.querySelector('.sky')!, from);
    const first = scene.hasAttribute('data-unlit');
    scene.removeAttribute('data-unlit');
    if (first) scene.dispatchEvent(new Event('lake-ready', { bubbles: true }));
  }
  document.querySelector('.weather')?.removeAttribute('aria-busy');
  selected = key;
  root.dataset.season = season;
  renderPicker(season);
  if (from !== season) window.dispatchEvent(new CustomEvent('seasonchange', { detail: season }));
}
function step(delta: number) {
  void choose(year[(year.indexOf(resolve(requested)) + delta + year.length) % year.length]);
}

document.addEventListener('astro:before-swap', (event) => {
  ++request;
  event.newDocument.documentElement.dataset.season = document.documentElement.dataset.season;
  lightSky(event.newDocument.documentElement, new Date());
});
function enterScene() {
  renderPicker(resolve(selected));
  void choose(requested);
  bindSwipe();
}
enterScene();
document.addEventListener('astro:after-swap', enterScene);

let timer: number;
function tick() {
  clearTimeout(timer);
  if (document.hidden) return;
  const now = new Date();
  lightSky(document.documentElement, now);
  if (requested === 'auto' && window.currentSeason() !== document.documentElement.dataset.season)
    void choose('auto');
  timer = window.setTimeout(tick, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
}
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow', tick);
tick();

function showSeasons(open: boolean, restore = false) {
  const list = document.getElementById('seasons');
  if (!list) return;
  list.hidden = !open;
  const trigger = document.querySelector<HTMLButtonElement>('[data-choose]')!;
  trigger.setAttribute('aria-expanded', String(open));
  if (open) {
    document.querySelector('.hero .notice')!.textContent = '';
    list.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
  }
  if (restore) trigger.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest('button');
  const choice = button?.dataset.choice;
  if (button?.matches('[data-choose]')) {
    showSeasons(button.getAttribute('aria-expanded') !== 'true');
    return;
  }
  showSeasons(false, !!choice);
  if (choice) void choose(choice);
  else if (button?.matches('[data-prev-season],[data-next-season]'))
    step(button.hasAttribute('data-next-season') ? 1 : -1);
});
document.addEventListener('focusin', (e) => {
  if (!(e.target as Element).closest('.weather')) showSeasons(false);
});
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const target = e.target as HTMLElement;
  const open = document.querySelector<HTMLElement>('#seasons:not([hidden])');
  if (open) {
    if (e.key === 'Escape') {
      showSeasons(false, true);
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const options = [...open.querySelectorAll<HTMLElement>('button')];
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? options.length - 1
            : (options.indexOf(target) + options.length + delta) % options.length;
      options[next].focus({ preventScroll: true });
    }
    return;
  }
  const hero = document.querySelector('.hero');
  if (!hero || hero.getBoundingClientRect().bottom < innerHeight / 2) return;
  if (!target.closest('.weather,.restore,[data-lantern]') && target !== document.body) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  }
});

function bindSwipe() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  let start: Touch | undefined;
  hero.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 && !(e.target as Element).closest('button,a') ? e.touches[0] : undefined;
    },
    { passive: true }
  );
  hero.addEventListener(
    'touchend',
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = undefined;
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6)) {
        showSeasons(false);
        step(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}
