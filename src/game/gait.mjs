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
  koboruto: [
    [88, 119, 1, 'M78 119L99 119L101 129L90 145L104 167L98 188H69L71 169L61 142Z', 79, 145],
    [113, 118, -1, 'M108 118L127 117L137 192H105L100 144Z', 116, 151],
    [76, 63, 0, 'M62 76L74 68L62 126L0 179V162L45 117Z'],
  ],
  heisi: [
    [52, 149, 1, 'M37 150L62 148L66 172L64 241L35 250Z', 53, 190],
    [82, 140, -1, 'M65 145L93 137L103 186L91 266H65V171Z', 85, 184],
  ],
  zonbi: [
    [38, 130, 1, 'M23 128L45 128L54 161L46 211L55 250H22Z', 42, 169],
    [54, 119, -1, 'M48 122L68 115L86 160L107 250H76L53 164Z', 70, 162],
  ],
  demonsan: [
    [66, 152, 1, 'M49 155L81 150L72 245H40L47 222L33 196Z', 63, 174],
    [132, 149, -1, 'M111 149L170 150L134 206L168 244H134L111 222Z', 138, 164],
  ],
  iwao: [
    [91, 154, 1, 'M63 157L106 154L106 258H80Z', 82, 197],
    [125, 154, -1, 'M106 156L146 154L178 289H97L103 236Z', 132, 198],
    [96, 90, 0, 'M0 132L91 85L100 99L37 170H0Z'],
  ],
  ape: [
    [96, 143, 1, 'M71 146L113 143L144 243L100 250L79 209Z', 94, 183],
    [151, 137, -1, 'M125 135L163 129L201 145L199 219H156L128 172Z', 165, 169],
    [69, 67, 0, 'M0 38L47 33L72 56L76 82L0 127Z'],
    [170, 59, 0, 'M167 50L213 26L271 0V92L219 95L167 74Z'],
  ],
  goki: [
    [74, 85, 1, 'M0 95L64 80L73 89L51 135L32 168H0Z'],
    [79, 92, -1, 'M73 88L86 99L84 151L69 179H37L38 154L67 132Z'],
    [185, 98, 1, 'M174 110L191 93L197 120L199 134L241 172L210 179L178 142Z'],
    [198, 96, -1, 'M191 81L209 75L250 123V156L221 152L203 127Z'],
  ],
};
function rig(image, kind) {
  // Boss-sized walkers use the larger cycle. Keep the rest close to
  // their screen footprint instead of storing full PNG-sized poses.
  const bossSize = kind === 'goki' || kind === 'hone';
  const cycle = bossSize ? 16 : 10;
  const scale = bossSize ? 0.7 : 0.5;
  const pieces = parts[kind].map(([x, y, side, outline, kx, ky]) => ({
    x,
    y,
    side,
    path: new Path2D(outline),
    kx,
    ky,
  }));
  const tile = (ratio) => {
    const el = document.createElement('canvas');
    el.width = Math.ceil((image.width + 48) * ratio);
    el.height = Math.ceil((image.height + 10) * ratio);
    const b = el.getContext('2d');
    b.scale(ratio, ratio);
    b.translate(24, 5);
    return b;
  };
  const body = tile(1);
  body.drawImage(image, 0, 0);
  body.globalCompositeOperation = 'destination-out';
  for (const part of pieces) body.fill(part.path);
  return Array.from({ length: cycle }, (_, frame) => {
    const b = tile(scale);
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
          b.rect(0, 0, image.width, ky + 3);
          b.clip();
          limb(path);
          b.restore();
          hinge(kx, ky, -0.54 * lift);
          b.beginPath();
          b.rect(0, ky - 4, image.width, image.height);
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
  if (!parts[kind]) return;
  if (!cycles.has(image)) cycles.set(image, rig(image, kind));
  const span = kind === 'hone' ? height * 0.39 : height * 0.47;
  const poses = cycles.get(image);
  return poses[Math.floor((distance * poses.length) / span) % poses.length];
}
