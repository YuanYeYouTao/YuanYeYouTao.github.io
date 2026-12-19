// The shore belongs to the illustration, not the viewport. Keep the half-size
// canvas and its touch targets in the same coordinates as the cropped artwork.
export function water(ctx: CanvasRenderingContext2D, hero: HTMLElement, signal: AbortSignal) {
  const { canvas } = ctx;
  let ox = 0,
    oy = 0,
    w = 0,
    h = 0;
  let press: PointerEvent | undefined;
  const drops: { x: number; y: number; sx: number; sy: number; at: number }[] = [];
  const left = () => ox + w * 0.46;
  const right = (y: number) => ox + w * (y < oy + 0.784 * h ? 0.7 : 0.648);
  const onLake = (x: number, y: number) =>
    x > left() && x < right(y) && y > oy + 0.707 * h && y < oy + 0.82 * h;
  function resize(land: DOMRect, view: DOMRect) {
    ox = (land.x - view.x) / 2;
    oy = (land.y - view.y) / 2;
    w = land.width / 2;
    h = land.height / 2;
    drops.length = 0;
  }

  function down(e: PointerEvent) {
    press =
      e.isPrimary && !e.button && !(e.target as Element).closest('a,button,.intro,.controls') ? e : undefined;
  }
  function up(e: PointerEvent) {
    if (!press || press.pointerId !== e.pointerId || hero.matches('[data-quiet],[data-asleep]')) return;
    if (Math.hypot(e.pageX - press.pageX, e.pageY - press.pageY) > 8) return;
    const box = canvas.getBoundingClientRect();
    const sx = (e.clientX - box.left) / 2,
      sy = (e.clientY - box.top) / 2;
    const t = performance.now() / 1000;
    if (onLake(sx, sy)) {
      drops.push({ x: sx, y: sy, sx, sy, at: t });
    } else if (sy < oy + 0.35 * h && sy < canvas.height * (canvas.height > canvas.width ? 0.55 : 0.35)) {
      const start = Math.max(0, ox + 0.49 * w),
        end = ox + 0.68 * w;
      const x = start + (end - start) * (0.2 + (0.6 * sx) / canvas.width);
      const y = Math.min(canvas.height - 4, oy + 0.758 * h);
      if (onLake(x, y)) drops.push({ x, y, sx, sy, at: t + 1 });
    }
  }
  hero.addEventListener('pointerdown', down, { signal });
  hero.addEventListener('pointerup', up, { signal });

  function pixel(x: number, y: number, width: number, color: string, alpha: number) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, 1);
  }
  function draw(t: number) {
    for (let i = 0; i < 21; i++) {
      const a = 1.8 * t + i * 5.4;
      const y = oy + h * (0.718 + ((i * 41) % 97) / 1050);
      const x = ox + 0.47 * w + (right(y) - ox - 0.48 * w) * ((i * 0.618) % 1);
      const wave = (0.5 + 0.5 * Math.sin(a)) ** 3;
      pixel(x + Math.cos(a) * 2, y, 1 + Math.round(4 * wave), i % 2 ? '#ffdb8e' : '#9bebff', 0.55 * wave);
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const { x, y, sx, sy, at } = drops[i];
      const age = t - at;
      if (age > 1.25) {
        drops.splice(i, 1);
        continue;
      }
      if (age < 0) {
        // Drift across the sky first, then accelerate into the lake.
        for (let j = 70; j >= 0; j--) {
          const u = 1 + age - j * 0.003;
          if (u < 0) continue;
          const px = x + (sx - x) * (1 - u) ** 3;
          const py = sy + (y - sy) * u * u;
          pixel(px, py, 2, j < 12 ? '#fff7c8' : '#ffbe60', 1 - j / 71);
          if (j % 11 === 0) pixel(px + Math.sin(j) * 4, py - 2, 1, '#fff3bc', 0.86);
          if (!j) {
            const glow = ctx.createRadialGradient(px, py, 0, px, py, 12);
            glow.addColorStop(0, '#ffab33');
            glow.addColorStop(1, '#ffb64400');
            ctx.fillStyle = glow;
            ctx.fillRect(px - 12, py - 12, 24, 24);
            for (let k = -5; k <= 5; k++) {
              const r = Math.round(4 * Math.exp(-Math.abs(k)));
              pixel(px - r, py + k, r * 2 + 1, Math.abs(k) < 2 ? '#fffef1' : '#ffdf79', 1);
            }
          }
        }
        continue;
      }
      const size = Math.min(40, 0.032 * w);
      for (let j = 0; j < 2; j++) {
        const a = age - j * 0.18;
        if (a <= 0 || a >= 1.07) continue;
        const r = size * Math.sqrt(a);
        for (let k = 0; k < 6.28; k += 1 / r) {
          const px = x + r * Math.cos(k),
            py = y + 0.23 * r * Math.sin(k);
          if (onLake(px, py)) pixel(px, py, 1, j ? '#fff3bb' : '#acdeff', (1 - a / 1.07) ** 1.4);
        }
      }
      for (let k = -3; k <= 3; k++) {
        const a = age * (2 + Math.abs(k) * 0.35);
        const px = x + k * a * size * 0.22;
        if (a < 1 && px < right(y)) pixel(px, y - 2 * size * a * (1 - a), 2, '#ffe59c', 1 - a * 0.6);
      }
    }
  }
  return { resize, draw };
}
