export {};

declare global {
  interface Window {
    currentSeason: () => string;
  }
}

const year = ['spring', 'summer', 'autumn', 'winter'];
let selected = 'auto';
const getSeason = () => (selected === 'auto' ? window.currentSeason() : selected);

function apply() {
  const season = getSeason();
  document.documentElement.dataset.season = season;
  window.dispatchEvent(new CustomEvent('seasonchange', { detail: season }));
  const label = document.querySelector('[data-label]');
  if (!label) return;
  label.textContent = season;
  for (const item of document.querySelectorAll<HTMLElement>('[data-choice]')) {
    item.setAttribute('aria-pressed', String(item.dataset.choice === selected));
  }
}

document.addEventListener('astro:before-swap', (event) => {
  event.newDocument.documentElement.dataset.season = getSeason();
});
document.addEventListener('astro:page-load', apply);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && document.documentElement.dataset.season !== getSeason()) apply();
});

function watchDate() {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  window.setTimeout(() => {
    apply();
    watchDate();
  }, tomorrow.valueOf() - now.valueOf());
}
watchDate();

function showSeasons(open: boolean) {
  const list = document.getElementById('seasons');
  if (!list) return;
  list.hidden = !open;
  document.querySelector('[data-choose]')?.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => {
  const target = e.target as Element;
  const button = target.closest('button');
  showSeasons(!!button?.matches('[data-choose][aria-expanded=false]'));
  if (button?.matches('[data-prev-season],[data-next-season],[data-choice]')) {
    const offset = button.hasAttribute('data-next-season') ? 1 : -1;
    selected =
      button.dataset.choice ?? year[(year.indexOf(getSeason()) + offset + year.length) % year.length];
    apply();
  }
  const preview = document.querySelector('dialog');
  if (button?.hasAttribute('data-view')) preview?.showModal();
  if (preview?.contains(target)) preview.close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.querySelector('#seasons:not([hidden])')) {
    showSeasons(false);
    document.querySelector<HTMLButtonElement>('[data-choose]')?.focus();
  }
});

// A separate, low-resolution layer for drifting petals, fireflies, leaves and snow.
class Weather extends HTMLElement {
  stop?: () => void;

  connectedCallback() {
    const canvas = this.querySelector('canvas')!;
    const ctx = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0,
      height = 0,
      frame = 0,
      last = 0,
      visible = false;
    const particles = Array.from({ length: 65 }, () => ({
      phase: Math.random() * 6.28,
      x: Math.random(),
      y: Math.random(),
      speed: 0.4 + Math.random() * 0.8,
    }));
    const resize = new ResizeObserver(() => {
      width = canvas.width = Math.ceil(canvas.clientWidth / 2);
      height = canvas.height = Math.ceil(canvas.clientHeight / 2);
    });
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 40) return;
      last = now;
      const t = now / 1000,
        season = getSeason();
      const lights = season === 'summer',
        snow = season === 'winter';
      ctx.clearRect(0, 0, width, height);
      const n = Math.min(particles.length, Math.ceil(width / (snow ? 11 : 19)));
      for (let i = 0; i < n; i++) {
        const { x, y, phase, speed } = particles[i];
        const a = t * speed + phase;
        const left = Math.floor((x * width + width + Math.sin(0.6 * a) * 7 + (lights ? 0 : a * 4)) % width);
        const top = Math.floor(
          lights ? height * (0.5 + y * 0.48) + Math.sin(a) * 6 : (height * y + a * (snow ? 11 : 16)) % height
        );
        ctx.globalAlpha = lights ? 0.42 + 0.39 * Math.sin(a) : 0.34 + 0.2 * Math.cos(a);
        if (lights) {
          ctx.fillStyle = '#ffee7538';
          ctx.fillRect(left - 2, top - 2, 5, 5);
        }
        ctx.fillStyle = lights ? '#fff786' : snow ? '#fcffff' : season === 'spring' ? '#ffd2ef' : '#ffb34b';
        ctx.fillRect(left, top, snow || lights ? 1 : 2, speed > 1 ? 2 : 1);
        if (!snow && !lights) ctx.fillRect(left + Math.round(Math.cos(a * 2)), top + 1, 2, 1);
      }
    };
    function update() {
      cancelAnimationFrame(frame);
      if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, width, height);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(canvas);
    resize.observe(canvas);
    reduced.addEventListener('change', update);
    this.stop = () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener('change', update);
    };
  }
  disconnectedCallback() {
    this.stop?.();
  }
}
customElements.define('valley-weather', Weather);
