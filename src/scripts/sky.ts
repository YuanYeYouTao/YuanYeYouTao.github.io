// The sky uses the weather canvas's half-resolution grid. Positions stay clear
// of the menu, even on phones where the horizon falls well below the title.
type Sky = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
function star(ctx: Sky, x: number, y: number, color: string, radius = 1) {
  const a = Math.round(x),
    b = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(a - radius, b, radius * 2 + 1, 1);
  ctx.fillRect(a, b - radius, 1, radius * 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(a, b, 1, 1);
}

function fallingStar(ctx: Sky, age: number, seed: number) {
  if (age < 0 || age > 1.4) return;
  const { width: w, height: h } = ctx.canvas;
  const portrait = h > w;
  const x = w * (0.34 + 0.51 * seed);
  const y = portrait ? h * (0.38 + 0.09 * seed) : h * (0.036 + 0.11 * seed);
  const span = Math.min(w * 0.32, h * 0.43, 190);
  const fade = Math.min(1, age * 6, (1.4 - age) * 2.5);
  for (let i = 0; i < span * 0.6; i++) {
    const travel = age * span - i;
    if (travel < 0) break;
    ctx.globalAlpha = fade * (1 - i / (span * 0.6)) ** 2;
    ctx.fillStyle = i < 6 ? '#fffce7' : '#a7dcff';
    ctx.fillRect(Math.round(x - travel), Math.round(y + travel * 0.38), 1, 1);
  }
  ctx.globalAlpha = fade;
  star(ctx, x - age * span, y + age * span * 0.38, '#bfe6ff');
}

function constellation(ctx: Sky, t: number) {
  const { width: w, height: h } = ctx.canvas;
  const portrait = h > w;
  const x = Math.round(w * (portrait ? 0.31 : 0.45)),
    y = Math.round(h * (portrait ? 0.47 : 0.145));
  const s = Math.min(w * 0.09, h * 0.087, 45);
  const points = [
    [-0.78, -0.55],
    [-0.51, -0.12],
    [-0.04, 0.08],
    [0.32, -0.32],
    [0.89, -0.56],
    [-0.04, 0.08],
    [0.08, 0.52],
    [-0.03, 1.03],
  ];
  ctx.strokeStyle = '#a1ecff80';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  for (const [u, v] of points) ctx.lineTo(x + u * s, y + v * s);
  ctx.stroke();
  for (const [i, [u, v]] of points.entries()) {
    ctx.globalAlpha = 0.78 + 0.2 * Math.sin(1.7 * t + i);
    const a = x + u * s,
      b = y + v * s;
    const glow = ctx.createRadialGradient(a, b, 0, a, b, i === 2 ? 12 : 6);
    glow.addColorStop(0, '#8fffffee');
    glow.addColorStop(1, '#0066ff00');
    ctx.fillStyle = glow;
    ctx.fillRect(a - 12, b - 12, 24, 24);
    star(ctx, a, b, '#8cecff', i === 2 ? 3 : i % 2 ? 1 : 2);
  }
}

function bloom(ctx: Sky, t: number, cx: number, cy: number, tint: string) {
  if (t > 2.7) return;
  const { width: w, height: h } = ctx.canvas;
  const r = Math.min(h * 0.105, w * 0.105, 48);
  const x = cx * w,
    y = cy * h;
  const age = t - 0.65;
  if (age < 0) {
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = (10 - i) * 0.085;
      ctx.fillStyle = '#ffe4a6';
      ctx.fillRect(Math.round(x - i * 0.25), Math.round(y + age * age * r * 4 + i), 1, 1);
    }
    return;
  }
  for (let i = 0; i < 42; i++) {
    const a = (tau * i) / 42;
    const velocity = i % 2 === 0 ? 1 : 0.59;
    for (let j = 0; j < 4; j++) {
      const u = Math.max(0, age - j * 0.054);
      const distance = r * (1 - Math.exp(-2.7 * u)) * velocity;
      const px = x + Math.cos(a) * distance;
      const py = y + Math.sin(a) * distance + r * u * u * 0.21;
      ctx.globalAlpha = (1 - j * 0.21) * Math.min(1, 2.05 - age) * (0.88 + 0.12 * Math.sin(11 * t + i));
      ctx.fillStyle = i % 3 === 0 ? '#fff0bf' : tint;
      if (j === 0 && i % 4 === 0) star(ctx, px, py, tint);
      else ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }
}

const firstTrail = 9 + Math.random() * 24;
export function sky(ctx: Sky, t: number, still: boolean) {
  const root = document.documentElement;
  const night = Number(root.style.getPropertyValue('--night'));
  const occasion = root.dataset.occasion;
  ctx.save();
  if (occasion === 'yuki') constellation(ctx, t);
  if (occasion === 'new-year') {
    const portrait = ctx.canvas.height > ctx.canvas.width;
    const clock = still ? 1.58 : t % 9.5;
    bloom(ctx, clock, portrait ? 0.23 : 0.433, portrait ? 0.465 : 0.173, '#ffbe76');
    bloom(ctx, (clock + 8.71) % 9.5, portrait ? 0.62 : 0.593, portrait ? 0.405 : 0.122, '#9feaff');
    bloom(ctx, (clock + 5.05) % 9.5, portrait ? 0.41 : 0.343, portrait ? 0.45 : 0.155, '#ffa4c7');
  }
  if (occasion === 'shower') {
    for (let i = 0; i < 6; i++)
      fallingStar(ctx, still ? 0.24 + i * 0.33 : (t + i * 1.33) % 6.8, (i * 0.618 + 0.21) % 1);
  } else if (!still && night > 0.35 && t > firstTrail) {
    const pass = t - firstTrail;
    fallingStar(ctx, pass % 64, (0.6 + Math.floor(pass / 64) * 0.618) % 1);
  }
  ctx.restore();
}
