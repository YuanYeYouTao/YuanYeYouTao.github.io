import { sky } from './sky';
import { water } from './water';
// A separate, low-resolution layer for drifting petals, fireflies, leaves and snow.
class Weather extends HTMLElement {
  stop?: () => void;

  connectedCallback() {
    const canvas = this.querySelector('canvas')!;
    const ctx = canvas.getContext('2d')!;
    const hero = this.closest<HTMLElement>('.hero')!;
    const land = hero.querySelector<HTMLElement>('.land')!;
    const postcard = document.querySelector<HTMLDialogElement>('#postcard')!;
    const controls = new AbortController();
    const lake = water(ctx, hero, controls.signal);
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
    const start = performance.now();
    const resize = new ResizeObserver(() => {
      width = canvas.width = Math.ceil(canvas.clientWidth / 2);
      height = canvas.height = Math.ceil(canvas.clientHeight / 2);
      lake.resize(land.getBoundingClientRect(), canvas.getBoundingClientRect());
      update();
    });
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 40) return;
      last = now;
      const t = now / 1000,
        season = document.documentElement.dataset.season;
      const lights = season === 'summer',
        snow = season === 'winter';
      ctx.clearRect(0, 0, width, height);
      sky(ctx, (now - start) / 1000, false);
      lake.draw(t);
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
      const paused = !visible || document.hidden || postcard.open;
      hero.toggleAttribute('data-asleep', paused || reduced.matches);
      if (paused) return;
      if (reduced.matches) {
        ctx.clearRect(0, 0, width, height);
        sky(ctx, 0, true);
      } else frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { rootMargin: '-1px 0px' }
    ); // At #journal the canvas often just touches the viewport.
    const calendar = new MutationObserver(update);
    calendar.observe(document.documentElement, { attributes: true, attributeFilter: ['data-occasion'] });
    calendar.observe(postcard, { attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', update);
    observer.observe(canvas);
    // Both illustration and canvas are sized by the hero. Observe the parent
    // so resetting the canvas resolution cannot trigger a resize of its own.
    resize.observe(hero);
    reduced.addEventListener('change', update);
    this.stop = () => {
      cancelAnimationFrame(frame);
      controls.abort();
      calendar.disconnect();
      document.removeEventListener('visibilitychange', update);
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
