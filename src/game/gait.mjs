// Local joint pivots on the HI-TIME cels. Pose the limbs once, then reuse
// the same small gait cycle at both skeleton sizes. The strike has its own cel.
const parts = {
  hone: [
    // shoulder and sword
    [68, 48, 0, 'M55 49L70 51L64 114L52 151L15 240H0V155L41 86Z'],
    // The offset at the hip moves the knee. The shin swings independently.
    [79, 116, 1, 'M65 125L76 124L82 143L79 184L70 260H32L54 166Z', 67, 176],
    [104, 113, -1, 'M97 123H119L144 178L164 260H93L105 190L111 169Z', 121, 172],
  ],
  goki: [
    [74, 85, 1, 'M0 95L64 80L73 89L51 135L32 168H0Z'],
    [79, 92, -1, 'M73 88L86 99L84 151L69 179H37L38 154L67 132Z'],
    [185, 98, 1, 'M174 110L191 93L197 120L199 134L241 172L210 179L178 142Z'],
    [198, 96, -1, 'M191 81L209 75L250 123V156L221 152L203 127Z'],
  ],
};
const cycle = 16;
function rig(image, kind) {
  const pieces = parts[kind].map(([x, y, side, outline, kx, ky]) => ({
    x,
    y,
    side,
    path: new Path2D(outline),
    kx,
    ky,
  }));
  const tile = () => {
    const el = document.createElement('canvas');
    el.width = image.width + 48;
    el.height = image.height + 10;
    const b = el.getContext('2d');
    b.translate(24, 5);
    return b;
  };
  const body = tile();
  body.drawImage(image, 0, 0);
  body.globalCompositeOperation = 'destination-out';
  for (const part of pieces) body.fill(part.path);
  return Array.from({ length: cycle }, (_, frame) => {
    const b = tile();
    const angle = (2 * Math.PI * frame) / cycle;
    function limb(path) {
      b.save();
      b.clip(path);
      b.drawImage(image, 0, 0);
      b.restore();
    }
    const hinge = (x, y, a) => {
      b.translate(x, y);
      b.rotate(a);
      b.translate(-x, -y);
    };
    for (const { x, y, side, path, kx, ky } of pieces) {
      b.save();
      const phase = angle + (side === 1 ? 0 : Math.PI);
      if (kind === 'goki') {
        hinge(x, y, 0.19 * Math.sin(phase));
      } else if (!side) {
        hinge(x, y, 0.074 * (1 + Math.sin(angle)));
      } else {
        const lift = Math.max(0, Math.sin(phase));
        hinge(x, y, 0.11 * Math.cos(phase) + 0.26 * lift);
        if (lift > 0) {
          b.save();
          b.beginPath();
          b.rect(0, 0, 169, ky + 3);
          b.clip();
          limb(path);
          b.restore();
          hinge(kx, ky, -0.54 * lift);
          b.beginPath();
          b.rect(0, ky - 4, 169, 96);
          b.clip();
        }
        limb(path);
        b.restore();
        continue;
      }
      limb(path);
      b.restore();
    }
    b.drawImage(body.canvas, -24, -5);
    return b.canvas;
  });
}
const cycles = new WeakMap();
export function step(image, kind, distance, height) {
  if (!cycles.has(image)) cycles.set(image, rig(image, kind));
  const span = kind === 'hone' ? height * 0.39 : height * 0.47;
  return cycles.get(image)[Math.floor((distance * cycle) / span) % cycle];
}
