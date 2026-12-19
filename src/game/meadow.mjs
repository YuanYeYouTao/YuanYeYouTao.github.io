// Draw the cast between the terrain and the foreground grass.
import { pigment } from './pigment.mjs';
import { paintTree } from './trees.mjs';
const width = 854,
  height = 404;
const layer = (w, h = height) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
};
const randFor = (n) => () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
function rgb(r, g, b) {
  return 'rgb(' + [r | 0, g | 0, b | 0].join(',') + ')';
}
function put(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function farPlate(img) {
  const c = layer(1090, 530);
  c.imageSmoothingEnabled = true;
  c.filter = 'saturate(.78) contrast(1.37)';
  c.drawImage(img, 0, 0, 1090, 530);
  c.filter = 'none';
  const haze = c.createLinearGradient(0, 120, 0, 340);
  haze.addColorStop(0, '#32244800');
  haze.addColorStop(0.52, '#f7d6b02b');
  haze.addColorStop(0.85, '#c2be8b69');
  haze.addColorStop(1, '#edd59899');
  c.fillStyle = haze;
  c.fillRect(0, 120, 1090, 230);
  return c.canvas;
}
function ridge() {
  const c = layer(1370),
    r = randFor(478);
  for (let x = 0; x < 1370; x++) {
    const dent = 19 * Math.sin(x * 0.018) + 4 * Math.sin(x * 0.103) + 33 * Math.sin(x * 0.005) + r() * 4;
    const y = 247 + dent * 0.88;
    for (let j = 0; j < 135; j++) {
      const d = 0.2 + 0.74 * Math.max(0, (j - 3) / 129),
        n = (r() - 0.5) * 7;
      put(c, rgb(2 + 29 * d + n, 8 + 36 * d + n, 13 + 34 * d + n), x, y + j);
    }
    if (r() < 0.54) {
      const h = 3 + r() ** 3 * 17;
      for (let j = 0; j < h; j++) put(c, '#070f15', x - j * 0.24, y - h + j, 1 + j * 0.42);
    }
  }
  const shade = c.createLinearGradient(0, 218, 0, 345);
  shade.addColorStop(0, '#ccd1b700');
  shade.addColorStop(1, '#bec7a456');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = shade;
  c.fillRect(0, 218, 1370, 166);
  return c.canvas;
}
function wood() {
  const c = layer(1940),
    r = randFor(8382);
  for (let x = 0; x < 1940; x += 5) {
    const h = 20 + Math.max(0, Math.sin(x * 0.008)) * 22 + Math.sin(x * 0.027) * 4 + r() * 6;
    const y = 338 - h;
    put(c, '#141c16', x, y, 6, 132);
    if (r() < 0.94)
      paintTree(c, x, y + 14, 23 + (9 + 38 * r()) * (0.5 + Math.sin(x * 0.014) * 0.5), r() * 9999, 'fir');
  }
  for (const [x, h, k] of [
    [32, 145],
    [212, 55, 'fir'],
    [254, 78],
    [411, 26],
    [697, 99],
    [752, 116],
    [817, 80],
    [1030, 65],
    [1112, 101, 'fir'],
    [1444, 90],
    [1521, 56],
  ]) {
    paintTree(c, x, 333, h, x, k);
  }
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#10182476';
  c.fillRect(0, 0, 1940, 404);
  return c.canvas;
}
function stones(c, x, y, w, h, seed) {
  const r = randFor(seed);

  for (let j = 0; j < h; j++) {
    const line = Math.floor(j / 13),
      dy = j % 13;
    for (let i = 0; i < w; i++) {
      const pos = i + line * 11,
        dx = pos % 25;
      const crack = (dx === 0 || dy === 0) && r() < 0.7;
      const edge = dy === 1 || dx === 1;
      const k = crack
        ? 15
        : 20 +
          Math.cos(Math.floor(pos / 25) * 21 + line * 4) * 6 +
          (edge ? 11 * r() : 0) +
          r() * 16 -
          dy * 0.4 +
          5 * Math.sin((i + j) * 0.8) +
          4 * Math.cos(i * 0.35 + j * 0.52);
      put(c, rgb(k * 0.93, k * 0.96, k), x + i, y + j);
    }
  }
  for (let i = 0; i < w; i++) {
    const len = 2 + r() * 6 + 9 * Math.cos(i * 0.23) ** 12;
    for (let j = 0; j < len; j++)
      put(c, rgb(16 + r() * 9, 29 + r() * 26 - j, 5 + r() * 10), x + i, y + j - 1 - r() * 4);
    if (i % 16 === 3) {
      const reach = 11 + r() ** 2 * 48;
      for (let j = 0; j < reach; j++) {
        const origin = x + i + Math.sin(j * 0.19) * 1.5 + j * 0.08;
        put(c, '#12150b', origin, y + j);
        if (r() < 0.65) {
          const a = (j % 2 === 0 ? 1 : -1) * 2;
          put(c, '#0c130a', origin + a - 1, y + j + 1, 3, 3);
          put(c, rgb(10 + r() * 14, 24 + r() * 19, 8 + r() * 8), origin + a - 1, y + j, 3, 2);
          if (r() < 0.4) put(c, '#4e6525', origin + a - 1, y + j);
        }
      }
    }
  }
}
function wall() {
  const c = layer(2410);
  for (const [x, y, w, h] of [
    [120, 239, 45, 111],
    [165, 267, 51, 86],
    [210, 293, 64, 81],
    [925, 172, 40, 182],
    [965, 211, 25, 149],
    [990, 252, 37, 101],
    [1027, 282, 98, 80],
    [1668, 222, 71, 130],
    [1739, 260, 61, 88],
    [1800, 302, 50, 58],
  ]) {
    stones(c, x, y, w, h, x * 38);
  }
  return c.canvas;
}
// Individual blades grouped into small clumps with shared, dark root masses.
function grass(c, x0, x1, y, seed) {
  const r = randFor(seed),
    w = x1 - x0;
  const sod = layer(122, 132);
  for (let i = 0; i < 122; i++) {
    const clump = 1.3 * Math.sin(i * 0.37) + Math.cos(i * 1.7) + 1.3 * Math.sin(i * 0.088);
    const fringe = 14 + 2.1 * Math.sin(i * 0.33) + 2 * r() + clump;
    for (let j = 0; j < 110; j++) {
      const stratum = Math.max(0.05, 1 - (j - 23) * 0.019);
      let k =
        18 +
        7 * r() +
        4 * Math.sin(i * 0.31 + j * 0.06) +
        6 * Math.sin(i * 1.2 + j * 0.16 + r() * 0.8) +
        6 * Math.cos(j * 0.21 + r());
      k *= stratum;
      put(sod, rgb(k * 1.29, k * 0.72, k * 0.39), i, j + 19);
    }
    for (let j = -2; j < fringe + 2; j++) {
      const a = (1 - (j + 2) / (fringe + 4)) * (0.55 + 0.95 * r()) * (0.9 + clump * 0.08);
      put(sod, rgb(10 + 40 * a, 19 + 84 * a, 5 + 12 * a), i, j + 20);
    }
  }
  for (let i = 0; i < 550; i++) {
    const x = r() * 122,
      y = 18 + 12 * r() + 1.2 * Math.cos(x * 0.17);
    const len = 1 + Math.floor(5 * r());
    const skew = (r() - 0.5) * 0.95;
    const light = 0.52 + r() * 0.84 + Math.cos(x * 0.43) * 0.13;
    for (let j = 0; j < len; j++) {
      const b = (0.39 + (0.74 * j) / len) * light;
      put(sod, rgb(14 + 44 * b, 24 + 86 * b, 5 + 12 * b), x + j * skew, y - j, 1 + (j < len * 0.38));
    }
  }
  for (let x = x0; x < x1; x += 122) {
    const len = Math.min(122, x1 - x);
    c.drawImage(sod.canvas, 0, 0, len, 132, x, y - 17, len, 132);
  }
  for (let i = 0; i < w; i++) {
    const u = x0 + i;
    if (r() < 0.35) {
      const start = y + 17 + r() * 4,
        dep = r() ** 2 * 16;
      for (let j = 0; j < dep; j++) {
        let v = (1 - j / dep) * (0.37 + r() * 0.53);
        put(c, rgb(17 * v, 23 * v, 7 * v), u + Math.sin(j * 0.24) * 2, start + j);
      }
    }
    if (r() < 0.18) {
      const base = y + r() * 2;
      for (let j = 0; j < 5; j++) {
        const n = 1 + r() ** 3 * 7;
        for (let q = 0; q < n; q++)
          put(c, rgb(20 + 3 * q, 38 + 6 * q, 6 + 2 * q), u + r() * 3 + q * 0.2, base - q);
      }
    }
  }
}
function flowers(c, x, y, seed) {
  const r = randFor(seed);
  for (let i = 0; i < 12; i++) {
    const u = x + Math.floor(56 * r()),
      h = 3 + Math.floor(10 * r()),
      a = r() * 3 - 1.5;
    for (let j = 0; j < h; j++) put(c, j % 2 ? '#345419' : '#42671d', u + (j * a) / 5, y - j);
    const k = u + (h * a) / 5;
    put(c, '#0e260b', k - 2, y - h, 5, 3);
    put(c, '#acb68a', k - 2, y - h, 4, 2);
    put(c, '#f9f7df', k - 2, y - h - 1, 2);
    put(c, '#fffcf2', k + 1, y - h - 1, 2, 2);
    put(c, '#ffdf9a', k, y - h);
    if (i % 3) put(c, '#fffdf6', k, y - h - 2, 2, 1);
  }
}
function ledge(c, x, y, seed) {
  const r = randFor(seed);
  for (let j = 0; j < 71; j++) {
    for (let i = 0; i < 23; i++) {
      const x1 = i + j * 0.11 + Math.round(Math.sin(j * 0.13) * 2);
      const b =
        (26 + Math.cos(i * 0.92) * 15 + Math.cos(i * 0.49 - j * 0.1) * 8) *
        (r() + 0.39) *
        (1 - (0.95 * j) / 71);
      put(c, rgb(b * 1.54, b * 0.93, b * 0.68), x - x1, y + j, 1, 1);
    }
  }
}
function earth() {
  const c = layer(2900);
  const runs = [
    [0, 265, 333],
    [265, 393, 312],
    [393, 865, 333],
    [865, 1021, 319],
    [1021, 1287, 333],
    [1287, 1560, 310],
    [1560, 1791, 333],
    [1791, 1901, 312],
    [1901, 2454, 333],
    [2454, 2821, 319],
  ];
  for (const [x0, x1, y] of runs) {
    grass(c, x0, x1, y, 457 + x0);
    ledge(c, x1, y + 18, x1);
  }
  for (const [x, h, k] of [
    [51, 148],
    [110, 58, 'bush'],
    [333, 80, 'bush'],
    [691, 151],
    [756, 173, 'fir'],
    [764, 45, 'bush'],
    [960, 48, 'bush'],
    [1212, 134, 'fir'],
    [1324, 96],
    [1690, 172],
    [1971, 156, 'fir'],
    [1996, 82, 'bush'],
    [2620, 140],
  ]) {
    const y = runs.find(([a, b]) => a <= x && b > x)[2];
    paintTree(c, x, y + 2, h, x * 15, k);
  }
  for (const x of [188, 272, 416, 572, 805, 1009, 1310, 1344, 1593, 1852, 2140, 2290, 2460]) {
    const [a, b, y] = runs.find(([a, b]) => a <= x && b > x);
    if (x < b - 54) flowers(c, x, y + 2, x);
  }
  return c.canvas;
}
function foreground() {
  const c = layer(3370);
  for (const [x, h, k] of [
    [64, 91],
    [658, 53],
    [997, 118, 'fir'],
    [1364, 58],
    [1578, 91, 'fir'],
    [1799, 97],
    [2360, 61],
    [2510, 90],
  ]) {
    paintTree(c, x, 432, h * 1.36, x, k);
  }
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#01041297';
  c.fillRect(0, 0, 3370, height);
  return c.canvas;
}
export function createMeadow(canvas, img) {
  const c = canvas.getContext('2d', { alpha: false });
  const planes = [
    [farPlate(img), 0.086],
    [ridge(), 0.23],
    [wood(), 0.47],
    [wall(), 0.81],
    [earth(), 1],
    [foreground(), 1.27],
  ];
  const scene = planes.map(([layer, speed]) => [
    pigment(layer, speed < 0.5 ? 0.8 : 0.92, speed < 0.3 ? 8 : 10),
    speed,
    layer.width,
    layer.height,
  ]);
  return (cam, actors) => {
    for (const [plane, speed, w, h] of scene) {
      if (speed > 1) actors(c);
      c.drawImage(plane, -Math.round(cam * speed), 0, w, h);
    }
  };
}
