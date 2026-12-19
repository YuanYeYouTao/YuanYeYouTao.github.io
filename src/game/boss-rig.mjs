// Pivots in the trimmed source cels. Cut only the moving pieces and keep
// one copy of the rest, even when the world is scaled to a narrow phone.
const joints = {
  witchweb: [
    [64, 71, 'M64 57L64 83H25L9 134H0V50Z'],
    [158, 71, 'M158 57L158 83H197L213 134H222V50Z'],
    [71, 99, 'M66 81L69 100L36 136L27 189H3V145L18 118Z'],
    [151, 99, 'M156 81L153 100L186 136L195 189H219V145L204 118Z'],
    [88, 137, 'M70 133L100 135L110 220H76Z'],
    [136, 137, 'M150 133L122 135L112 220H146Z'],
  ],
  banshee: [
    [40, 56, 'M36 53L48 65L44 104L37 131H0V48Z'],
    [95, 56, 'M99 53L90 65L101 104L117 132H135V40Z'],
  ],
  dullahan: [
    [112, 57, 'M114 41L129 43L135 6L118 0H185V149H118L120 92L102 70Z'],
    [34, 49, 'M0 12L31 33L53 43L42 73L62 101L0 117Z'],
    [43, 128, 'M28 126L54 130L49 194L53 223H0V191Z'],
    [96, 121, 'M82 126L107 115L121 147L159 209L148 218H99L90 161Z'],
  ],
  iceape: [
    [52, 72, 'M0 205V43L37 28L60 61L72 101L64 119L58 136L52 168L51 178L43 197Z'],
    [177, 72, 'M228 205V43L191 28L168 61L156 101L164 119L170 136L176 168L177 178L185 197Z'],
    [83, 144, 'M68 140L104 147L98 223H32L63 179Z'],
    [145, 144, 'M160 140L124 147L130 223H196L165 179Z'],
  ],
  cerberus: [
    [48, 59, 'M0 8L49 5L54 57L35 82L0 89Z'],
    [114, 59, 'M158 8L110 5L108 57L129 82L158 89Z'],
    [137, 114, 'M145 90L163 95L162 51H211V146L150 149Z'],
    [55, 112, 'M42 102L69 118L54 180H0V147Z'],
    [108, 112, 'M118 102L92 118L108 180H162V147Z'],
  ],
};
const rigs = new WeakMap();
function rig(image, kind) {
  // Atlas packing preserves each cel's dimensions.
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const body = canvas.getContext('2d');
  body.drawImage(image, 0, 0);
  body.globalCompositeOperation = 'destination-out';
  const parts = joints[kind].map(([x, y, outline]) => {
    const path = new Path2D(outline);
    body.fill(path);
    return { x, y, path };
  });
  return { canvas, parts };
}

function joint(kind, i, wind, swing, pace, t) {
  const side = i % 2 ? 1 : -1;
  const pound = Math.sin(Math.PI * swing);
  if (kind === 'witchweb') return side * (0.1 * Math.sin(i * 1.9 + pace * 2.8) + wind * 0.31 - pound * 0.29);
  if (kind === 'banshee') return side * (0.15 * Math.sin(t * 4) - 0.55 * wind + 0.25 * pound);
  if (kind === 'cerberus') {
    if (i < 2) return side * (0.08 * Math.sin(t * 6 + i) + 0.31 * wind - 0.17 * pound);
    if (i === 2) return 0.17 * Math.sin(t * 6);
  }
  if (i >= 2) return side * (0.14 * pace + 0.12 * pound);
  if (kind === 'iceape') return side * (0.12 * pace - wind * 1.1 + 0.21 * pound);
  return i === 0 ? 0.1 * pace - 0.84 * wind + 1.31 * pound : -0.18 * pace + 0.26 * wind;
}

export function articulated(c, m, image, wind, swing) {
  if (!rigs.has(image)) rigs.set(image, rig(image, m.kind));
  const { canvas, parts } = rigs.get(image);
  const pace = m.state === 'hunt' ? Math.sin(m.walked * 0.12) : Math.sin(m.clock * 3) * 0.23;
  // The axe is on the right of the source frame; lead with it in combat.
  if (m.kind === 'dullahan') c.scale(-1, 1);
  const k = m.h / image.height;
  c.scale(k, k);
  c.translate(-image.width / 2, -image.height);
  for (let i = 0; i < parts.length; i++) {
    const { x, y, path } = parts[i];
    c.save();
    c.translate(x, y);
    c.rotate(joint(m.kind, i, wind, swing, pace, m.clock));
    c.translate(-x, -y);
    c.clip(path);
    c.drawImage(image, 0, 0);
    c.restore();
  }
  c.drawImage(canvas, 0, 0);
}
