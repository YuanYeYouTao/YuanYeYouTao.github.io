import { ledges } from './ledges.mjs';
import { nightTrain } from './railway.mjs';
// Only the current room has scenery. The meadow keeps its original illustrated
// plates. For the other shores we bake the skyline, middle distance and path
// once on entry. Combat scrolls them and paints a few moving motes above them.
const { sin, cos, PI, round, floor, abs, min, max } = Math;
const random = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function layer(w, h) {
  const tile = document.createElement('canvas');
  tile.width = Math.ceil(w);
  tile.height = h;
  return tile.getContext('2d');
}
function rect(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(w), round(h));
}
function wash(c, y, height, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + height);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  rect(c, g, 0, y, c.canvas.width, height);
}
function pool(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, g, x - r, y - r, 2 * r, 2 * r);
}

// Each interval is cut in a clearing. Reorder the intervals, never the
// terrain independently of its collision line.
const meadowCuts = [0, 190, 430, 616, 877, 1084, 1455, 1850, 2110, 2350];
const meadowPaths = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8],
  [6, 4, 7, 1, 5, 3, 8, 2, 1, 6, 5, 4, 2, 7, 8],
  [5, 1, 3, 8, 6, 7, 2, 4, 3, 1, 5, 6, 8, 7, 2],
  [3, 6, 2, 5, 4, 1, 7, 8, 6, 5, 2, 3, 1, 4, 8],
  [1, 6, 3, 4, 2, 7, 8, 2, 5, 1, 6, 4, 3, 5, 8],
];
function meadow(planes, room, props, atlas) {
  const { stage, width } = room;
  const runs = [
    [265, 336],
    [393, 315],
    [865, 336],
    [1021, 322],
    [1287, 336],
    [1560, 313],
    [1791, 336],
    [1901, 315],
    [2454, 336],
  ];
  const heights = new Uint16Array(width + 1);
  const paths = meadowPaths[stage];
  let next = 0,
    index = 0;
  const [earth, , w, h] = planes[4];
  const path = stage ? layer(width + 8, h) : null;
  while (next <= width) {
    const i = paths[index++ % paths.length];
    const start = meadowCuts[i],
      count = meadowCuts[i + 1] - start;
    if (path)
      path.drawImage(
        earth,
        (start * earth.width) / w,
        0,
        (count * earth.width) / w,
        earth.height,
        next,
        0,
        count,
        h
      );
    for (let j = 0; j < count && next + j <= width; j++)
      heights[next + j] = runs.find(([end]) => start + j < end)[1];
    next += count;
  }
  const mill = stage === 1 || stage === 3 ? millhouse(props) : null;
  const screens = planes.map(([img, speed, pw, ph], i) => {
    if (i === 0) {
      const sky = layer(pw, ph);
      sky.drawImage(img, 0, 0, pw, ph);
      wash(sky, 0, 302, ...meadowSky[stage]);
      tornSky(sky, stage, atlas);
      return [sky.canvas, speed, pw, ph];
    }
    if (i === 4 && path) return [path.canvas, 1, path.canvas.width, h];
    // Let the existing plate cover the longer rooms without stretching its art.
    return [img, min(speed, (pw - 854) / (width - 854)), pw, ph];
  });
  const ground = (x) => heights[min(width, max(0, floor(x)))];
  const upper = upperPath(room, ground, props);
  const skyline = (c, left, clock) => {
    for (let i = 0; i < 4; i++) {
      const [img, speed, pw, ph] = screens[i];
      c.drawImage(img, -Math.round(left * speed), 0, pw, ph);
      if (mill && i === 1) {
        mill(c, [0, 458, 241, 511, 444][stage] - left * 0.26, 178, clock, 0.8);
        mill(c, 924 - left * 0.33, 214, clock + 4, 0.55);
      }
    }
  };
  const paint = (c, left, clock, actors, backdrop) => {
    skyline(c, left, clock);
    const [road, scroll, rw, rh] = screens[4];
    c.drawImage(road, -round(left * scroll), 0, rw, rh);
    if (stage) rect(c, meadowTint[stage], 0, 0, c.canvas.width, 404);
    backdrop(c, left);
    upper.paint(c, left);
    actors(left);
    // Leave the party visible. The first clump lives entirely before x=160.
    const [img, speed, pw, ph] = screens[5];
    const crop = (img.width * 160) / pw;
    c.drawImage(img, crop, 0, img.width - crop, img.height, 160 - round(left * speed), 0, pw - 160, ph);
    if (stage) weather(c, left, clock, weatherByStage[0][stage], stage);
  };
  return { ground, paint, skyline, ledges: upper.route };
}
const meadowSky = [
  ['#0d193d83', '#9396a766', '#bcc8c38e'],
  ['#6f3c9980', '#ff937463', '#fff5a943'],
  ['#0a142de6', '#263757b8', '#0f253635'],
  ['#230d25cb', '#b948367d', '#ff881958'],
  ['#180a3bb5', '#99375599', '#ff8f37a6'],
];
const meadowTint = [null, '#59213911', '#03122c51', '#4c271413', '#31071e36'];

const skies = [
  null,
  ['#160b32', '#442965', '#ae6e99', '#ffce8c', '#523860'],
  ['#1c1947', '#7e3753', '#f77855', '#ffdc8a', '#865974'],
  ['#061433', '#114271', '#3587aa', '#aed5e3', '#57618c'],
  ['#090717', '#1d1124', '#491c34', '#e05729', '#541832'],
  ['#080e33', '#28286f', '#7556ac', '#f09592', '#32194d'],
];
const rock = [null, '#211938', '#2e253a', '#243252', '#29151e', '#16263f'];
const edge = [null, '#65968a', '#6f9eaa', '#cef3fd', '#bf7248', '#71b9ca'];

function weather(c, left, t, kind, seed) {
  const w = c.canvas.width;
  const snow = kind === 'snow',
    rain = kind === 'rain',
    drift = kind === 'petals';
  if (kind === 'fireflies' || kind === 'mist') return;
  const count = snow ? 93 : rain ? 88 : 30;
  c.save();
  c.fillStyle = snow || rain ? '#eefaff' : drift ? '#ffce83' : '#ffa345';
  for (let i = 0; i < count; i++) {
    const k = seed + i * 39.77;
    const speed = 0.8 + 0.4 * sin(k);
    const x =
      ((k * 53 + (rain ? -90 : snow ? 32 : 17) * t - left * speed + 100000 + sin(k + t) * 11) % (w + 20)) -
      10;
    const y = (k * 97 + (rain ? 455 : snow ? 72 : drift ? 36 : -41) * speed * t + 100000) % 376;
    c.globalAlpha = (rain ? 0.32 : 0.63) + 0.18 * sin(k * 6 + t * 2);
    c.fillRect(round(x), round(y), i % 3 || rain ? 1 : 2, rain ? 8 : 2);
  }
  c.restore();
}

export function region(planes, room, scenery, props, art) {
  const { zone, stage, width, id } = room;
  if (zone === 0) return meadow(planes, room, props, art.landmarks);
  const r = random(id * 62107);
  const groundLine = new Uint16Array(width + 1);
  let y = 330;
  for (let i = 0; i <= width;) {
    const end = i + 162 + floor(r() * 232);
    groundLine.fill(y, i, end);
    y = max(297, min(336, y + round((r() - 0.5) * 40)));
    i = end;
  }
  const ground = (x) => groundLine[min(width, max(0, floor(x)))];
  const span = (speed) => Math.ceil(854 + (width - 854) * speed) + 12;
  const sky = layer(span(0.06), 404);
  wash(sky, 0, 404, ...skies[zone]);
  const f = fragments(planes, room, r);
  Object.assign(f, diary(scenery.handoff), {
    tower: scenery.tower,
    ship: scenery.ship,
    props,
    atlas: art.landmarks,
  });
  horizon(sky, r, room, scenery, f);
  const land = layer(span(0.28), 346);
  const near = layer(span(0.61), 344);
  const animate = [null, treewalk, viaduct, alpine, undercroft, crossingSea][zone](land, near, r, room, f);
  patina(sky, land, near, r, zone, stage);
  const road = layer(width + 12, 124);
  road.translate(0, -280);
  terrain(road, r, width, ground, zone, f);
  const upper = upperPath(room, ground, props, f);
  const skyline = (c, left, t) => {
    c.drawImage(sky.canvas, -round(left * 0.06), 0);
    if (zone === 5) nightTrain(c, room, t, left);
    c.drawImage(land.canvas, -round(left * 0.28), 0);
    if (animate) animate(c, round(left * 0.28), t);
    else if (zone !== 3) shimmer(c, left, t, zone);
  };
  const paint = (c, left, t, actors, backdrop) => {
    skyline(c, left, t);
    c.drawImage(near.canvas, -round(left * 0.61), 0);
    backdrop(c, left);
    c.drawImage(road.canvas, -left, 280);
    upper.paint(c, left);
    actors(left);
    weather(c, left, t, weatherByStage[zone][stage], id);
  };
  return { ground, paint, skyline, ledges: upper.route };
}

// Pixel primitives shared by the six locations. A narrow palette and chipped
// edges keep architecture legible when the game is scaled to a phone.
function line(c, color, x, y, u, v, w = 1) {
  const n = Math.ceil(max(1, abs(u - x), abs(v - y)));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) c.fillRect(round(x + ((u - x) * i) / n), round(y + ((v - y) * i) / n), w, w);
}
function shape(c, color, ...xy) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(round(xy[i]), round(xy[i + 1]));
  c.closePath();
  c.fill();
}
function disc(c, color, x, y, r) {
  for (let i = -r; i <= r; i++) {
    const w = round(Math.sqrt(r * r - i * i));
    rect(c, color, x - w, y + i, 2 * w + 1);
  }
}
function twinkle(c, color, x, y, s) {
  rect(c, color, x, y - s, 1, 2 * s + 1);
  rect(c, color, x - s, y, 2 * s + 1);
}
function stars(c, r, w, count, limit) {
  for (let i = 0; i < count; i++) {
    const x = w * r(),
      y = limit * r();
    if (i % 67 === 0) {
      pool(c, x, y, 8, '#8ab8ff93');
      twinkle(c, '#b4dfffaa', x, y, 2);
    }
    rect(c, i % 3 ? '#bde9f586' : '#fff6decb', x, y, i % 17 ? 1 : 2);
  }
}
function water(c, r, y, end, tint) {
  const w = c.canvas.width;
  for (let i = y; i < end; i++) {
    const k = (i - y) / (end - y),
      j = round((r() - 0.5) * (6 + k * 44) + 4 * sin(i * 0.25));
    c.drawImage(c.canvas, 0, y - 1 - round((i - y) * 1.23), w, 1, j, i, w, 1);
  }
  wash(c, y, end - y, tint + '60', tint + 'bf', tint + 'ee');
  for (let j = 0; j < 1900; j++) {
    const u = r() * w;
    rect(c, j % 2 ? '#aee3ff48' : '#050b3639', u, y + r() * (end - y), 1 + r() ** 3 * 26);
  }
  rect(c, '#ffe8c174', 0, y, w);
}

function creeper(c, r, x, y, h, ink, light) {
  let u = x;
  for (let i = 0; i < h; i++) {
    const w = sin(i * 0.27) * 1.6;
    u += r() * 0.6 - 0.3;
    rect(c, ink, u + w, y + i, 1, 2);
    if (r() < 0.42) {
      const a = u + w + (r() > 0.5 ? 1 : -3);
      rect(c, ink, a, y + i, 3, 3);
      rect(c, light, a, y + i, 2);
    }
  }
}
function arch(c, r, x, y, radius, base, color, light) {
  const w = radius * 2;
  for (let i = 0; i < w; i++) {
    const outer = y - Math.sqrt(radius ** 2 - (i - radius) ** 2);
    rect(c, color, x + i, base, 1, outer - base + 2);
    rect(c, light, x + i, outer, 1, 3 + r() * 2);
    if (i % 11 === 0) line(c, '#02021883', x + i, outer, x + radius + (i - radius) * 1.1, outer - 6);
  }
  rect(c, color, x - 10, y, 10, 360 - y);
  rect(c, color, x + w, y, 10, 360 - y);
  for (const u of [x - 14, x + w - 2]) {
    rect(c, color, u, y - 7, 16, 7);
    rect(c, light, u, y - 8, 16, 2);
    rect(c, light, u + 2, y, 2, 60);
  }
  rect(c, color, x + radius - 5, y - radius - 7, 10, 11);
  rect(c, light, x + radius - 4, y - radius - 7, 2, 11);
}
function pathStone(c, r, x, y, zone) {
  const [shade, base, light] = [
    null,
    ['#0c191f', '#1a3136', '#60745f'],
    ['#0a1327', '#1a2e3b', '#578593'],
    ['#162142', '#263b59', '#718fb8'],
    ['#1d101c', '#341722', '#99503a'],
    ['#0b152b', '#192943', '#54778a'],
  ][zone];
  const width = 21 + floor(r() * 29);
  rect(c, shade, x, y, width, 11);
  rect(c, base, x + 1, y + 1, width - 2, 9);
  rect(c, light, x + 2, y + 1, width - 3);
  rect(c, light, x + 1, y + 1, 1, 6);
  rect(c, '#0e0e1d64', x + 2, y + 6, width - 3, 3);
  for (let i = 0; i < width; i++) {
    rect(c, i % 3 ? '#130e1c59' : '#fff5da1a', x + r() * (width - 3) + 1, y + r() * 7 + 1, 2, 2);
  }
  return width;
}
function terrain(c, r, width, ground, zone, f) {
  const end = width + 12;
  rect(c, rock[zone], 0, 339, end, 66);
  if (zone !== 2) {
    c.save();
    c.beginPath();
    c.moveTo(0, 404);
    for (let x = 0; x < end; x++) c.lineTo(x, ground(x));
    c.lineTo(end, 404);
    c.closePath();
    c.clip();
    rect(c, rock[zone], 0, 280, end, 124);
    if (zone === 5) boardwalk(c, r, end, ground);
    else if (zone === 4) crust(c, r, end, ground);
    else escarpment(c, r, end, ground, zone);
    c.restore();
  }

  for (let x = 0; x < end;) {
    const y = ground(x);
    let right = x + 1;
    while (right < end && ground(right) === y) right++;
    if (zone === 2) {
      c.save();
      c.beginPath();
      c.rect(x, y, right - x, 405 - y);
      c.clip();
      for (let i = 0; i < 10; i++) {
        for (let u = x - r() * 24; u < right;) u += pathStone(c, r, u, y + i * 11, zone);
      }
      c.restore();
    }
    for (let u = x; u < right; u++) {
      const d = zone === 5 ? 3 : round(3 + r() * 3 + sin(u * 0.27));
      if (zone !== 5) rect(c, '#0405178c', u, y, 1, 9 + d);
      rect(c, edge[zone], u, y - 1, 1, d);
      rect(c, '#ffffff3c', u, y - 1);
      rect(c, '#0e182469', u, y + d - 2, 1, 2);
      if (zone === 3) {
        const t = floor(2 * sin(u * 0.14) + r() * 2 + 1);
        rect(c, '#d5f5ff', u, y - t, 1, 4 + t);
        rect(c, '#94bddd', u, y + d, 1, 2 + r() * 2);
        if (r() < 0.08) rect(c, '#90cbe5c8', u, y + 4, 1, r() * 22);
      }
      if (zone === 1) {
        const h = 2 + 8 * r();
        rect(c, '#183f42', u, y - 3, 1, d + 4 + r() * 5);
        rect(c, r() > 0.5 ? '#427d70' : '#345755', u, y - h, 1, h);
        rect(c, '#a2bc77', u, y - h);
        if (r() < 0.09) creeper(c, r, u, y + 7, r() * 39, '#10262a', '#406451');
      }
    }
    x = right;
  }
  if (zone === 2) {
    for (let x = 0; x < end; x += 121) {
      const y = ground(x);
      rect(c, rock[zone], x - 7, y + 12, 14, 83);
      rect(c, edge[zone], x - 7, y + 11, 14, 2);
      rect(c, edge[zone], x - 6, y + 11, 2, 63);
      if (r() < 0.5) creeper(c, r, x + 3, y + 8, r() * 38, '#0b181e', '#426058');
    }
  }
  strata(c, zone, f, end, ground, r);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  wash(c, 308, 96, '#03040700', '#030209aa', '#010105');
  c.restore();
}
function motes(c, r, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const u = x + r() * 80 - 40,
      v = y - r() ** 2 * 25;
    pool(c, u, v, 7, color + '45');
    rect(c, color, u, v, i % 2 ? 1 : 2);
  }
}
function cable(c, r, x, y, u, v, dip, f) {
  const w = u - x;
  for (let i = 0; i < w; i++) {
    const f = i / w;
    const b = y + (v - y) * f + 4 * f * (1 - f) * dip;
    rect(c, '#101d36', x + i, b, 1, 2);
    rect(c, '#233149', x + i, b - 6);
  }
  const phase = 0.35 + r() * 0.32;
  return (c, left, t) => {
    const car = 0.5 + 0.45 * sin(phase * 10 + t * 0.18);
    const cx = round(x + w * car - left),
      cy = round(y + (v - y) * car + 4 * car * (1 - car) * dip);
    if (cx < -40 || cx > c.canvas.width + 40) return;
    rect(c, '#101e32', cx - 1, cy - 5, 3, 25);
    rect(c, '#14172d', cx - 16, cy + 14, 32, 28);
    c.drawImage(f.wood, cx - 15, cy + 15, 31, 25);
    rect(c, '#cbd9e0', cx - 18, cy + 11, 36, 3);
    for (let j = 0; j < 3; j++) {
      c.drawImage(f.window, cx - 14 + j * 9, cy + 17, 9, 13);
      rect(c, '#dd9d4887', cx - 12 + j * 9, cy + 18, 5, 11);
    }
    c.drawImage(f.props, 294, 214, 84, 21, cx - 16, cy + 31, 32, 10);
    pool(c, cx, cy + 19, 35, '#ffa2474f');
  };
}
function alpine(c, near, r, { stage }, f) {
  const sky = c.canvas.width;
  treeline(c, f, r, 351, 198);
  wash(c, 210, 136, '#799bd700', '#4e80a068');
  const gate = [648, 296, 664, 537, 664][stage];
  if (stage === 4) {
    landmark(c, f.atlas, 3, gate, 289, 304);
    // Red warning light on the wheel below the frozen feeder pipes.
    pool(c, gate, 206, 85, '#ff321184');
    pool(c, gate - 1, 206, 37, '#ff3d1969');
  } else if (stage !== 2) {
    landmark(c, f.atlas, 3, gate, 325, 220, 0.9);
    landmark(c, f.atlas, 3, gate + 532, 315, 146, 0.7, true);
  }
  const cars = [];
  const cableway = stage !== 2 && stage !== 4;
  let px = -100,
    py = 96;
  for (let x = 261 + r() * 216; cableway && x < sky + 500; x += 440 + r() * 97) {
    const y = 68 + r() * 84;
    c.save();
    c.globalAlpha = 0.72;
    for (let z = y + 6; z < 329; z += 49) {
      const width = round(32 + (z - y) * 0.12);
      c.drawImage(f.props, 104, 162, 80, 64, round(x - width / 2), round(z), width, 51);
    }
    c.drawImage(f.props, 98, 146, 92, 17, round(x) - 29, round(y) - 4, 58, 13);
    c.restore();
    cars.push(cable(c, r, px, py, x, y, 43, f));
    px = x;
    py = y;
  }
  const width = near.canvas.width;
  for (let x = 0; x < width; x += 16 + r() * 18) {
    const h = 39 + r() ** 2 * 46;
    canopy(near, f.fir, x, 336, h * 0.6, h, r() < 0.5);
  }
  for (let x = stage * 33; x < width; x += 218 + r() * 127) {
    const h = 124 + r() * 96;
    // At the far end of the climb, leave a clear view of the valve.
    if (stage === 4 && abs(x - (width - sky + gate)) < 160) continue;
    canopy(near, f.fir, x, 340, h * 0.61, h);
    canopy(near, f.fir, x + 44, 340, h * 0.43, h * 0.72, true);
    if (r() < 0.48) building(near, r, x + 126, 318, 0.73, true, f);
  }
  if (stage === 2) {
    layerRock(near, f, random(923));
    for (let i = 0; i < width; i += 156 + round(r() * 117)) {
      for (let j = 0; j < 5; j++) {
        crystal(near, r, i + r() * 61, 288, 8 + r() * 13, 63 + 110 * r(), r() * 57 - 28);
      }
      pool(near, i + 31, 207, 90, '#72ecff6c');
    }
    near.save();
    near.globalCompositeOperation = 'source-atop';
    near.globalAlpha = 0.52;
    for (let i = 0; i < width; i += f.cliff.width) {
      near.drawImage(f.cliff, i, 0, f.cliff.width, near.canvas.height);
    }
    near.globalAlpha = 1;
    wash(near, 0, 340, '#07102df2', '#387eb167', '#1c438cad');
    near.restore();
  } else if (stage < 4) landmark(near, f.atlas, 3, width - 420, 336, 257, 0.98, true);
  wash(near, 211, 139, '#02051c00', '#030a1c48', '#060b15e0');
  if (!cableway) return;
  return (c, left, t) => {
    for (const paint of cars) paint(c, left, t);
  };
}

function crystal(c, r, x, y, w, h, k) {
  shape(
    c,
    '#132343',
    x - w,
    y,
    x + k - w * 0.68,
    y - h * 0.82,
    x + k,
    y - h,
    x + k + w * 0.74,
    y - h * 0.92,
    x + w,
    y
  );
  shape(c, '#167c8c', x - w, y, x + k - w * 0.68, y - h * 0.82, x + k, y - h, x + w * 0.29, y);
  shape(
    c,
    '#54cdc1',
    x + k - w * 0.68,
    y - h * 0.82,
    x + k,
    y - h,
    x + k + w * 0.74,
    y - h * 0.92,
    x + k * 0.8,
    y - h * 0.71
  );
  line(c, '#8cfff7', x - w, y, x + k - w * 0.68, y - h * 0.82);
  line(c, '#a4fffa', x + k - w * 0.68, y - h * 0.82, x + k, y - h);
  line(c, '#35d3ce', x + k + w * 0.74, y - h * 0.92, x + w, y);
  for (let j = 0; j < h; j += 2) rect(c, '#d7fff934', x + (j * k) / h - r() * w * 0.62, y - j, 2);
}
function escarpment(c, r, w, ground, zone) {
  const ice = zone === 3;
  const palette = ice
    ? ['#141e32', '#223657', '#435476', '#709bb8', '#82c6ec']
    : ['#0d151b', '#132026', '#19242b', '#263332', '#324134'];
  for (let u = -15; u < w;) {
    const width = 6 + floor(r() ** 1.7 * 29),
      base = ground(u);
    const bias = 4 + r() * 7;
    for (let v = 0; v < width; v++) {
      const y = base + floor(r() * 4 + (v / width) * 5);
      const k = min(4, floor((1 - v / width) * 3 + r() * 0.8));
      for (let i = 0; i < 96; i += 18) {
        const dx = round(sin(i * 0.021 + u * 0.13) * bias);
        rect(c, palette[k], u + v + dx, y + i, 1, 23);
        if (k > 0) rect(c, palette[k - 1], u + v + dx, y + i + r() * 11, 1, 6 + r() * 8);
      }
    }
    u += width;
  }
}
function boardwalk(c, r, end, ground) {
  // A gallery of wooden supports under the pier. The pale seam along the
  // boards is deliberately uninterrupted, even at a change of elevation.
  for (let x = 0; x < end; x += 54) {
    const h = ground(x);
    rect(c, '#332c46', x, h, 9, 97);
    rect(c, '#735063', x, h, 2, 96);
    line(c, '#34253f', x, h + 9, x + 46, h + 56, 6);
    line(c, '#855067', x, h + 10, x + 46, h + 57);
    line(c, '#291f39', x + 56, h + 4, x + 10, h + 50, 7);
    line(c, '#835b6c', x + 56, h + 4, x + 10, h + 50);
  }
  for (let x = 0; x < end; x++) {
    const y = ground(x);
    const k = x % 38;
    rect(c, k < 2 ? '#292135' : '#47374c', x, y, 1, 16);
    if (k > 1) rect(c, '#6a4b61', x, y + 4, 1, 8);
    if (k === 6 || k === 32) rect(c, '#251e39', x, y + 6, 2, 2);
    rect(c, '#161932', x, y + 16, 1, 2);
    if (r() < 0.41) rect(c, '#c5857677', x, y + 6 + r() * 7, 5);
  }
}
function crust(c, r, end, ground) {
  for (let x = -44; x < end; x += 17 + floor(r() * 23)) {
    const y = ground(x);
    shape(c, '#2b131c', x, y + 4, x + 16, y - 2, x + 52, y + 13, x + 26, y + 74, x - 12, y + 54);
    shape(c, '#4e2122', x, y + 7, x + 31, y + 4, x + 43, y + 13, x + 22, y + 24, x, y + 16);
    shape(c, '#3e1822', x, y + 14, x + 24, y + 26, x + 23, y + 66, x + 9, y + 51);
    if (r() < 0.48) {
      line(c, '#ff6834', x + 10, y + 17, x + 25, y + 22);
      line(c, '#ff5422', x + 25, y + 22, x + 22, y + 37);
      pool(c, x + 23, y + 24, 20, '#ff3b1847');
    }
  }
}
// The iron bands, sails, timber and brass windows use the same material as
// the quay. Draw the rotor separately; only that cel rotates at runtime.
function millhouse(props) {
  const house = layer(84, 167);
  house.imageSmoothingEnabled = false;
  for (let i = 0; i < 4; i++) {
    const w = 34 + 6 * i;
    house.drawImage(props, 309, 55, 26, 44, 42 - w / 2, 26 + i * 34, w, 37);
  }
  house.drawImage(props, 132, 7, 24, 17, 10, -7, 64, 44);
  house.drawImage(props, 220, 141, 36, 19, 8, 68, 68, 23);
  for (const v of [48, 104]) house.drawImage(props, 139, 23, 12, 17, 36, v, 11, 18);
  house.globalCompositeOperation = 'source-atop';
  wash(house, 2, 160, '#56274258', '#28183483', '#151027a7');
  const blades = layer(162, 162);
  blades.translate(81, 81);
  for (let i = 0; i < 4; i++) {
    blades.drawImage(props, 205, 173, 21, 23, 0, -76, 15, 55);
    blades.drawImage(props, 232, 203, 11, 29, -2, -79, 4, 80);
    for (let j = 0; j < 6; j++) rect(blades, '#4d301da6', 0, -75 + j * 9, 16, 1);
    blades.rotate(PI / 2);
  }
  blades.drawImage(props, 322, 215, 25, 21, -9, -8, 18, 16);
  return (c, x, y, t, s) => {
    c.save();
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 0.91;
    c.translate(round(x), round(y));
    c.scale(s, s);
    c.drawImage(house.canvas, -42, -28);
    c.rotate(0.58 + t * 0.37);
    c.drawImage(blades.canvas, -81, -81);
    c.restore();
  };
}
// The weather follows the crossing: the same structures change silhouette
// from dawn through mist, ashfall or the eclipse over the Star Sea.
const weatherByStage = [
  ['', 'petals', 'rain', 'petals', 'petals'],
  ['fireflies', 'petals', 'rain', 'fireflies', 'fireflies'],
  ['mist', 'mist', 'mist', 'mist', 'mist'],
  ['snow', 'snow', 'mist', 'snow', 'snow'],
  ['embers', 'embers', 'mist', 'embers', 'embers'],
  ['mist', 'mist', 'mist', 'mist', 'mist'],
];
const atmosphere = [
  null,
  [null, ['#cd623f', '#ffc05f'], ['#183273', '#00a5a0'], ['#391040', '#ed542f'], ['#210535', '#a51a39']],
  [null, ['#122b58', '#318b8d'], ['#1b2460', '#864686'], ['#114057', '#72bbca'], ['#180d38', '#117b8f']],
  [null, ['#5b2c65', '#f88c78'], ['#213b59', '#c8e8f9'], ['#1b3350', '#178596'], ['#381738', '#92486b']],
  [null, ['#29082b', '#ba1b35'], ['#062442', '#235a71'], ['#3c1145', '#9550bf'], ['#370920', '#d24515']],
  [null, ['#061d3a', '#206899'], ['#181653', '#26af9b'], ['#140e38', '#793755'], ['#090728', '#794244']],
];
// Sunlight is confined to the opening between the overhang and the
// valley. A cold summit, lit cavern and setting sun have different heights.
const skylight = [
  null,
  ['#64538c', '#c5b9da', '#ffefd4', '#716380', '#281e34'],
  ['#7ebfd2', '#cceefa', '#97c8ce', '#557999', '#212b51'],
  ['#b5b6e0', '#edf8ff', '#bcdaf4', '#596880', '#111832'],
  ['#37253a', '#a57890', '#f0bd97', '#693653', '#1e152b'],
  ['#443c87', '#9cc6ef', '#f0e5cf', '#5c728d', '#14172b'],
];
function patina(sky, land, near, r, zone, stage) {
  const grain = layer(128, 128),
    bits = grain.createImageData(128, 128);
  for (let i = 0; i < bits.data.length; i += 4) {
    bits.data[i] = bits.data[i + 1] = bits.data[i + 2] = r() > 0.31 ? 0 : 255;
    bits.data[i + 3] = r() ** 2 * 21;
  }
  grain.putImageData(bits, 0, 0);
  const colors = atmosphere[zone][stage];
  for (const c of [sky, land, near]) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    if (colors) {
      const [a, b] = colors;
      c.globalAlpha = c === sky ? 0.36 : c === land ? 0.23 : 0.08;
      wash(c, 0, 341, a, b, a);
    }
    c.globalAlpha = 1;
    if (c === sky) {
      c.globalCompositeOperation = 'multiply';
      wash(c, 0, 340, ...skylight[zone]);
    } else if (c === near) {
      wash(c, 0, 345, '#0407162b', '#0808170b', '#02040c29', '#01041166');
    } else wash(c, 148, 205, '#0b051200', '#0b06152e', '#06061082');
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = c === near ? 0.4 : 0.6;
    rect(c, c.createPattern(grain.canvas, 'repeat'), 0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  }
}
function shimmer(c, left, t, zone) {
  const w = c.canvas.width;
  c.save();
  if (zone === 1) {
    for (let i = 0; i < 26; i++) {
      const x = round(((i * 113 + sin(i + t) * 20 + 10000 - left * 0.61) % (w + 30)) - 10);
      const y = round(255 + 42 * cos(i * 0.87 + t * 0.62));
      c.globalAlpha = 0.58 + 0.42 * sin(i * 13 + t * 2.8);
      rect(c, '#9eff514a', x - 2, y - 2, 6, 6);
      rect(c, '#f3fdb4', x, y, 2, 2);
    }
  } else if (zone === 2 || zone === 5) {
    // Air rising over the drowned city. Beyond the last gate the same
    // pinpricks of light hang motionless in the dark.
    for (let i = 0; i < 44; i++) {
      const x = (i * 413 + 10000 - left * 0.28 + (zone === 2 ? 5 * sin(t + i) : 0)) % (w + 8);
      const y = (i * 61 + 10000 - (zone === 2 ? t * (11 + (i % 5)) : 0)) % 304;
      c.globalAlpha = (0.45 + 0.43 * sin(t * 1.7 + i)) ** 2;
      rect(c, zone === 5 && i % 3 ? '#ffdf9e' : '#bcfcff', x, y, 2, 2);
    }
  } else {
    const shine = '#ff9450';
    for (let i = 0; i < 62; i++) {
      const x = round((i * 481 + sin(i + t) * 7 + 10000 - left * 0.28) % (w + 16));
      const y = 289 + ((i * 29) % 27);
      c.globalAlpha = (0.5 + 0.46 * sin(t * 3 + i * 0.87)) ** 3;
      rect(c, shine, x, y, 3 + (i % 9));
      if (i % 11 === 0) twinkle(c, shine, x + 3, y, 3);
    }
  }
  c.restore();
}
// The meadow plate includes the crags and wildflowers *below* the visible
// skyline. Reuse its painted minerals and the individual trees cut from the
// grass plane instead of downloading new texture sheets for every shore.
const rockPalettes = [
  null,
  ['#020608', '#041316', '#092423', '#15422e', '#347044', '#678949', '#c7b672'],
  ['#06091d', '#0a1a2c', '#152a42', '#285365', '#497782', '#89b0a6', '#c5efcb'],
  ['#060d23', '#0f233f', '#21436b', '#4e7493', '#9fbcd1', '#d8e6ed', '#ffffff'],
  ['#080617', '#17091a', '#30142a', '#5a2535', '#9d422f', '#e18b5d', '#ffdd99'],
  ['#05061b', '#0f1630', '#1a2647', '#2c4474', '#436590', '#679cc3', '#a5dfed'],
];
function ramp(colors) {
  const c = layer(1, 256);
  wash(c, 0, 256, ...colors);
  return c.getImageData(0, 0, 1, 256).data;
}
function etch(c, palette, r, gain, step, blend) {
  const { width: w, height: h } = c.canvas;
  const img = c.getImageData(0, 0, w, h),
    p = img.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const luminance = (p[i] * 0.24 + p[i + 1] * 0.64 + p[i + 2] * 0.12) * gain;
    const d = min(255, max(0, round(luminance / step + r() - 0.5) * step)) * 4;
    p[i] = palette[d] * blend + (1 - blend) * p[i];
    p[i + 1] = palette[d + 1] * blend + (1 - blend) * p[i + 1];
    p[i + 2] = palette[d + 2] * blend + (1 - blend) * p[i + 2];
  }
  c.putImageData(img, 0, 0);
  return c.canvas;
}
function fragments(planes, { zone }, r) {
  const tone = ramp(rockPalettes[zone]);
  function cut(index, x, y, w, h, gain, blend = 1) {
    const [plate, , naturalWidth, naturalHeight] = planes[index];
    const tile = layer(w, h);
    tile.drawImage(
      plate,
      (x * plate.width) / naturalWidth,
      (y * plate.height) / naturalHeight,
      (w * plate.width) / naturalWidth,
      (h * plate.height) / naturalHeight,
      0,
      0,
      w,
      h
    );
    return etch(tile, tone, r, gain, 4, blend);
  }
  const trees = cut(2, 0, 161, 1940, 176, zone === 3 ? 2.78 : 1.97, 0.9);
  const oak = cut(4, 1592, 129, 175, 173, 1.72, 0.84);
  const bush = cut(4, 912, 233, 86, 84, 1.74, 0.9);
  const fir = cut(4, 1171, 188, 81, 139, zone === 3 ? 3.1 : 2.18, 0.88);
  const ruin = cut(3, 910, 155, 225, 177, 4.2, 0.73);
  const cliff = cut(0, 0, 438, 1090, 92, zone === 3 ? 4.8 : 3.65, 0.92);
  const turf = cut(0, 0, 403, 1090, 126, zone === 3 ? 2.39 : 1.9, 0.95);
  return { trees, oak, bush, fir, ruin, cliff, turf };
}
function canopy(c, img, x, y, w, h, mirror = false) {
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(round(x), round(y));
  if (mirror) c.scale(-1, 1);
  c.drawImage(img, -floor(w / 2), -h, w, h);
  c.restore();
}
function oldGrowth(c, s, x, y, h, r) {
  const tree = r() < 0.4 ? s.fir : s.oak;
  canopy(c, tree, x, y, round((h * tree.width) / tree.height), round(h), r() < 0.5);
}
function treeline(c, s, r, y, h) {
  for (let x = 0; x < c.canvas.width; x += 1396) {
    canopy(c, s.trees, x + 719, y, 1440, h, x > 0);
  }
}
function strata(c, zone, s, width, ground, r) {
  const icy = zone === 3;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalCompositeOperation = 'source-atop';
  for (let x = 0; x < width;) {
    const y = ground(x);
    let end = x + 1;
    while (end < width && ground(end) === y) end++;
    const count = end - x;
    const clip = round((1090 - count) * r());
    c.globalAlpha = zone === 2 ? 0.47 : zone === 5 ? 0.38 : 0.86;
    const y0 = zone === 2 || zone === 5 ? 9 : 0;
    if (zone === 1 || icy) c.drawImage(s.turf, clip, 0, count, 126, x, y - 24, count, 126);
    else c.drawImage(s.cliff, clip, 0, count, 92, x, y + y0, count, 92);
    if (icy) {
      c.globalAlpha = 0.61;
      for (let j = x; j < end; j++) {
        const depth = round(5 + sin(j * 0.14) * 2 + r() * 3);
        rect(c, '#bde2eb', j, y, 1, depth);
      }
    }
    x = end;
  }
  c.restore();
}
// Frame coordinates are in the 1672 x 941 diary illustration, independent of
// the compressed version's size. The hinge, table edge, lamp and old banner
// recur in the world outside the window.
function extract(source, x, y, w, h, scale = 1, outline) {
  const c = layer(round(w * scale), round(h * scale));
  c.imageSmoothingQuality = 'high';
  c.save();
  if (outline) {
    c.scale(scale, scale);
    c.clip(new Path2D(outline));
    c.scale(1 / scale, 1 / scale);
  }
  c.drawImage(
    source,
    (x * source.width) / 1672,
    (y * source.height) / 941,
    (w * source.width) / 1672,
    (h * source.height) / 941,
    0,
    0,
    c.canvas.width,
    c.canvas.height
  );
  c.restore();
  return c.canvas;
}
function diary(source) {
  return {
    stone: extract(source, 1076, 284, 138, 80, 0.85),
    wood: extract(source, 918, 833, 220, 88, 0.58),
    sash: extract(source, 409, 800, 38, 141, 0.78),
    post: extract(source, 1040, 0, 24, 370, 0.75),
    lamp: extract(
      source,
      32,
      249,
      253,
      379,
      0.41,
      'M91 77 Q78 7 124 5 Q169 9 168 74 L237 148 L218 162 V286 L225 321 L247 327 V353 Q98 382 10 350 V328 L32 322 V292 L40 282 V160 L10 150 Z M108 66 Q131 63 152 66 Q157 23 126 22 Q103 22 108 66'
    ),
    banner: extract(
      source,
      1134,
      0,
      129,
      279,
      0.47,
      'M0 0 H129 V144 L124 177 L117 230 L106 182 L85 183 L78 233 L64 279 L51 225 L32 177 L8 215 L0 155Z'
    ),
    ivy: extract(
      source,
      1282,
      0,
      97,
      339,
      0.41,
      'M11 0 H94 L97 29 L63 80 L85 93 L51 126 L70 157 L58 205 L74 235 L40 252 L40 306 L15 338 L0 303 L0 190 L20 139 L0 97 L24 75Z'
    ),
    window: extract(source, 997, 82, 36, 333, 0.55),
  };
}
// The six story plates share a 2 x 3 atlas. Draw them into the same
// parallax layers as the terrain, before the fog, shadows and grain.
function landmark(c, atlas, id, x, y, h, opacity = 1, flip = false) {
  const w = round((h * 256) / 172);
  c.save();
  c.translate(round(x), round(y));
  if (flip) c.scale(-1, 1);
  c.imageSmoothingEnabled = false;
  c.globalAlpha = opacity;
  c.drawImage(atlas, (id % 2) * 256, floor(id / 2) * 172, 256, 172, -round(w / 2), -h, w, h);
  c.restore();
}

function tornSky(c, stage, atlas) {
  const r = random(981 + stage);
  if (stage < 4) {
    const h = [156, 135, 227, 126][stage];
    landmark(c, atlas, 0, [609, 792, 548, 709][stage], 256, h, stage === 2 ? 0.9 : 0.66);
    wash(c, 133, 136, '#adc6e100', stage === 2 ? '#1124457d' : '#acb7cc4f', '#5163797f');
  }
  if (stage === 3) {
    pool(c, 327, 85, 98, '#ff5827b5');
    disc(c, '#ffaf6f', 327, 85, 29);
    disc(c, '#321325', 326, 83, 28);
  }
  if (stage < 2) return;

  // Branches split from the edge of the tear. At the cliff the weaver
  // has managed to suture only the very tip.
  const length = [71, 119, 199][stage - 2];
  const spread = [3, 8, 44][stage - 2];
  let x = [306, 788, 628][stage - 2],
    drift = 0;
  const stitches = [];
  for (let y = 0; y < length; y++) {
    if (y % 13 === 0) drift = r() * 2.5 - 2.15;
    x += drift + r() * 1.8 - 0.9;
    const k = (1 - y / length) ** 0.81;
    const d = (spread * (0.85 + 0.27 * sin(y / 15) + 0.19 * cos(y / 7)) + r() * 3) * k;
    rect(c, '#fff9e5b9', x - d - 1, y, 2 * d + 3);
    rect(c, '#401f43', x - d, y, 2 * d + 1);
    rect(c, '#070719', x - d * 0.88, y, 1 + d * 1.7);
    if (stage === 4 && r() < 0.32) rect(c, '#b7dfff', x + (r() - 0.5) * d, y);
    if (y % 29 === 7) {
      const side = r() < 0.5 ? 1 : -1;
      let u = x + side * d,
        v = y;
      for (let j = 0; j < 6; j++) {
        const a = u + side * (r() * 14 + 3),
          b = v + r() * 29 - 11;
        line(c, '#d7dff498', u, v + 1, a, b + 1);
        line(c, '#120b24ad', u, v, a, b);
        u = a;
        v = b;
      }
    }
    if (stage === 4 && y > 72 && y % 13 === 0) stitches.push([x - d - 4, y, x + d + 4]);
  }
  for (const [a, y, b] of stitches) {
    line(c, '#e3f9ffc7', a, y, b, y - 9);
    line(c, '#d1e4f3ae', a, y, b + 3, y + 4);
    pool(c, a, y, 10, '#afffff9d');
    twinkle(c, '#ffffffcc', a, y, 1);
  }
}

function drownedCity(c, stage, f) {
  const w = c.canvas.width;
  const r = random(5211 + stage);
  wash(c, 0, 354, '#297b90', '#134359', '#08182f', '#030615');
  for (let x = 0; x < w + 147; x += 132 + round(r() * 98)) {
    landmark(c, f.atlas, r() < 0.37 ? 0 : 2, x, 267, 112 + round(r() * 114), 0.38, r() < 0.5);
  }
  wash(c, 31, 275, '#0b4e6d00', '#11698375', '#041126d4');
  // The ripples form broken fans of light with a common direction.
  const shafts = c.createLinearGradient(0, 0, 0, 255);
  shafts.addColorStop(0, '#a8fff53a');
  shafts.addColorStop(1, '#7ae4f100');
  for (let x = 0; x < w + 200; x += 69 + 170 * r()) {
    for (let i = 0; i < 14; i++) {
      const a = x + r() * 77,
        b = a - 111 - r() * 65;
      shape(c, shafts, a, 0, a + r() * 15, 0, b + 21, 261, b, 261);
    }
  }
  for (let i = 0; i < 840; i++) {
    const x = r() * w,
      y = 62 * r() ** 2;
    rect(c, '#a5e3ec31', x, y + 3 * sin(x / 24), r() * (21 - y / 4));
    rect(c, '#d4ffff42', x, r() * 252);
  }
}

function starSea(c, stage, f) {
  const w = c.canvas.width;
  const r = random(366 + stage);
  wash(c, 0, 380, '#020314', '#060d2a', '#100d2a', '#020317');
  const arc = (x) => 163 + 61 * sin(x / 214 + stage * 1.4);
  const lights = ['#7fc9ff', '#ffcc7d'].map((color) => {
    const lamp = layer(19, 19);
    pool(lamp, 9, 9, 9, color + '66');
    disc(lamp, color, 9, 9, 1);
    rect(lamp, '#fffcec', 9, 9);
    return lamp.canvas;
  });
  for (let i = 0; i < w; i += 77) pool(c, i, arc(i), 141, '#2e59b345');
  for (let i = 0; i < 3914; i++) {
    const x = round(w * r());
    const y = round(i % 5 ? arc(x) + (r() + r() + r() - 1.5) * 79 : r() * 338);
    const warm = r() < (stage === 4 ? 0.67 : 0.25);
    if (i % 26) rect(c, warm ? '#ffcc857b' : '#94d6ff8b', x, y);
    else c.drawImage(lights[Number(warm)], x - 9, y - 9);
  }
  const x = [513, 349, 496, 579, 403][stage];
  const h = [200, 117, 158, 121, 235][stage];
  const y = stage === 4 ? 119 : 103;
  pool(c, x, y, h * 0.8, '#658bdd71');
  landmark(c, f.atlas, 5, x, y + h / 2, h, stage === 1 || stage === 3 ? 0.65 : 1);
}

function horizon(c, r, { zone, stage }, scenery, f) {
  const w = c.canvas.width;
  // Move the focal point from one bank to the other as the route turns.
  c.save();
  c.imageSmoothingQuality = 'high';
  if (stage === 1 || stage === 3) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  if (zone === 5) {
    starSea(c, stage, f);
  } else if (zone === 2) {
    drownedCity(c, stage, f);
  } else if (zone === 4) {
    c.drawImage(scenery.winter, 0, -96, w, 428);
    layerRock(c, f, r);

    wash(c, 0, 393, '#060413dd', '#32152990', '#ef591552', '#0b0023de');
  } else {
    const forest = stage === 2 ? scenery.summer : scenery.autumn;
    const source = zone === 1 ? forest : scenery.winter;
    const u = [0.16, 0.07, 0.22, 0, 0.13][stage],
      shift = [0.17, 0.13, 0.22, 0.06, 0.19][stage];
    c.drawImage(
      source,
      u * source.width,
      shift * source.height,
      (1 - u) * source.width,
      (1 - shift) * source.height,
      0,
      0,
      w,
      366
    );
    if (zone === 1) {
      landmark(c, f.atlas, 0, [451, 642, 512, 362, 574][stage], 253, 203, 0.58);
      wash(c, 0, 358, '#2b0b5587', '#5b1d6542', '#db734742', '#3a1948b0');
    }
    if (zone === 3) wash(c, 0, 351, '#05153300', '#689ac318', '#a6dbe134', '#17345230');
  }
  c.restore();
  if (zone === 3 || zone === 5) stars(c, r, w, 142, 106);
}
function building(c, r, x, y, scale, snow, f) {
  c.save();
  c.translate(round(x), round(y));
  c.scale(scale, scale);
  const h = 32 + r() * 12,
    w = 32 + r() * 22;
  const roof = c.createPattern(f.wood, 'repeat');
  const frame = c.createPattern(f.sash, 'repeat');
  const wall = c.createPattern(f.stone, 'repeat');
  rect(c, wall, -w * 0.46, -h, w * 0.88, h);
  shape(c, wall, -w * 0.45, -h + 1, -6, -h - 18, w * 0.42, -h + 1);
  rect(c, '#220d2347', -w * 0.46, -h, w * 0.88, h);
  rect(c, frame, -w * 0.46, -h, 4, h);
  rect(c, frame, 3, -h + 4, 4, h);
  rect(c, frame, w * 0.41, -h, 3, h);
  rect(c, frame, -w * 0.53, -h, w, 5);
  rect(c, frame, -w * 0.53, -4, w, 4);
  rect(c, wall, 11, -h - 20, 8, 21);
  shape(
    c,
    roof,
    -w * 0.74,
    7 - h,
    -5,
    -h - 25,
    w * 0.65,
    -h + 5,
    w * 0.42,
    5 - h,
    -5,
    -h - 16,
    -w * 0.44,
    5 - h
  );
  line(c, snow ? '#ddeaef' : '#ad784c', -w * 0.7, -h + 4, -6, -h - 26, 3);
  line(c, snow ? '#9ab1d0' : '#906447', -6, -h - 26, w * 0.66, -h + 4, 2);
  rect(c, roof, -11, -h * 0.64, 11, h * 0.61);
  c.drawImage(f.window, 9, -h * 0.68, 7, 13);
  rect(c, '#ffcf69', 10, 1 - h * 0.68, 4, 10);
  pool(c, 12, 4 - h * 0.68, 19, '#ff962e8a');
  c.drawImage(f.lamp, -18, -h * 0.52, 6, 9);
  c.drawImage(f.ivy, w * 0.2, -h, 11, 34);
  c.restore();
}
function suspension(c, x, y, u, v, f, r) {
  const w = u - x,
    fall = 22 + r() * 24;
  for (let i = 0; i < w; i++) {
    const p = i / w;
    const b = y + (v - y) * p + sin(PI * p) * fall + r() * 0.75;
    rect(c, '#28172b', x + i, b, 1, 4);
    rect(c, '#673b34', x + i, b - 1, 1, 2);
    rect(c, '#180f23', x + i, b - 10);
    if (i % 12 === 0) rect(c, '#201328', x + i, b - 13, 1, 16);
    if (i % 3) rect(c, '#bc805378', x + i, b - 2, 1, 1);
    if (r() < 0.077) creeper(c, r, x + i, b + 2, r() * 31, '#100c1e', '#433248');
    if (i % 109 === 58) {
      rect(c, '#28172b', x + i, b, 1, 10);
      c.drawImage(f.lamp, round(x + i) - 4, round(b) + 7, 8, 13);
      pool(c, x + i, b + 15, 16, '#ffad3582');
    }
  }
}
function treewalk(c, near, r, { stage }, f) {
  const w = c.canvas.width;
  treeline(c, f, r, 344, 192);
  for (let i = 0; i < w; i += 75 + r() * 180) oldGrowth(c, f, i, 329, 123 + r() * 90, r);
  wash(c, 151, 181, '#68243800', '#68365241', '#36182461');
  const width = near.canvas.width;
  let px = -160,
    py = 203;
  for (let x = 33, i = 0; x < width + 160; x += 237 + r() * 195, i++) {
    const h = 149 + round(r() * 61);
    const trunk = 18 + r() * 19;
    const sign = i % 2 ? 1 : -1;
    suspension(near, px, py, x, h, f, r);
    px = x;
    py = h;
    const trunkWidth = round(28 + r() * 21);
    for (let j = 0; j <= 322; j++) {
      const drift = sin(j * 0.021 + x) * 7 + sin(j * 0.041) * 3;
      const w = trunkWidth + round(cos(j * 0.029) * 3 + max(0, j - 290) * 0.51);
      near.drawImage(f.post, 0, j % f.post.height, f.post.width, 1, round(x - w * 0.5 + drift), j, w, 1);
      rect(near, '#120d15a7', x - w * 0.5 + drift, j, w);
    }
    for (let k = 0; k < 3; k++) {
      const u = x + (k - 1) * 34;
      canopy(near, f.oak, u, 154 + r() * 45, 159 + r() * 45, 219, r() < 0.5);
    }
    for (let k = -1; k < 2; k += 2) {
      for (let j = 0; j < 7; j++) {
        const u = x + r() * 117 * k,
          v = r() * 105;
        canopy(near, f.oak, u, v + 41, 149, 151, k < 0);
        if (j % 2) creeper(near, r, u + 10, v + 21, 62 * r() + 16, '#171426', '#443542');
      }
    }
    const center = x + sign * (trunk + 21);
    if (i % 3 !== 1 || stage === 4) building(near, r, center, h, 0.86 + r() * 0.18, false, f);
    const len = trunk + 54;
    near.drawImage(f.wood, round(x - len), h, round(2 * len), 7);
    line(near, '#2e1925', center, h + 4, x, h + 46, 4);
    line(near, '#9b6943', center, h + 4, x, h + 46, 1);
    for (const u of [x + len - 6, x - len + 2]) {
      rect(near, '#271423', u, h - 13, 3, 35);
      near.drawImage(f.lamp, round(u) - 4, h + 18, 10, 15);
      pool(near, u, h + 24, 24, '#ff972977');
      near.drawImage(f.ivy, round(u - 5), h, 8, 24);
    }
  }
  const house = [949, 412, 531, 715, 273][stage];
  canopy(near, f.ruin, house + 157, 339, 252, 177);
  landmark(near, f.atlas, 1, house, 309, [200, 267, 207, 214, 181][stage], 0.94);
  if (stage === 1 || stage === 3) {
    landmark(near, f.atlas, 1, width - 436, 303, 214, 0.84, true);
  } else if (stage === 4) {
    // Fragments of the same bedroom suspended in the mist.
    const debris = random(700);
    for (let x = 600; x < width; x += 133 + 99 * debris()) {
      near.save();
      near.translate(x, 92 + 108 * debris());
      near.rotate((debris() - 0.5) * 3);
      near.globalAlpha = 0.74;
      near.imageSmoothingEnabled = false;
      if (debris() < 0.45) {
        near.drawImage(f.banner, -13, -27, 25, 57);
      } else {
        near.drawImage(f.atlas, 440, 123, 23, 43, -14, -24, 28, 51);
        near.drawImage(f.wood, -17, -27, 34, 4);
        near.drawImage(f.wood, -17, 26, 34, 5);
        near.drawImage(f.ivy, -17, -25, 12, 42);
      }
      near.restore();
    }
    wash(near, 127, 204, '#33203f00', '#62396d7b', '#29173474');
  }
  treeline(near, f, r, 359, 96);
  for (let x = 0; x < width; x += 53 + r() * 185) {
    canopy(near, f.bush, x, 339, 59 + r() * 64, 80 + r() * 49, r() < 0.5);
    if (r() < 0.21) motes(near, r, x, 311, '#eaff9b', 9);
  }
}
function viaduct(c, near, r, { stage, boss }, f) {
  const w = near.canvas.width;
  const wall = c.createPattern(f.stone, 'repeat');
  const width = c.canvas.width;
  // Leave the towers in the gaps between arches.
  if (boss) {
    landmark(c, f.atlas, 0, width - 448, 314, 284, 0.95);
    for (const dx of [-86, 86]) {
      c.drawImage(f.props, 304, 121, 9, 89, width - 448 + dx, 0, 10, 128);
      c.drawImage(f.banner, width - 454 + dx, 127, 26, 94);
    }
  } else {
    const tower = [710, 241, 658, 328][stage];
    landmark(c, f.atlas, stage === 2 ? 0 : 2, tower, 298, [227, 182, 257, 298][stage], 0.88);
    landmark(c, f.atlas, 0, stage % 2 ? 1100 : 176, 295, 195, 0.62, true);
  }
  const archY = boss ? 237 : 238 + round(r() * 22);
  const wallSet = stage % 2 === 0 ? [177, 350, 1238] : [626, 799, 1102];
  for (const x of wallSet) {
    const top = archY - 93;
    arch(c, r, x, archY, 78, top, wall, '#598b98');
    c.drawImage(f.props, 194, 6, 92, 112, x - 17, top, 195, 229);
    rect(c, wall, x - 11, top, 178, 14);
    for (const u of [x - 21, x + 148]) {
      rect(c, wall, u, top + 2, 28, 209);
      rect(c, '#100c1c6e', u, top, 28, 206);
      rect(c, '#f4935e85', u + 23, top + 4, 4, 201);
      c.drawImage(f.banner, u + 5, top + 36, 17, 51);
      c.drawImage(f.ivy, u + 10, top, 14, 51);
    }
    for (let u = x; u < x + 150; u += 6 + r() * 7) {
      if (r() > 0.4) rect(c, wall, u, top - r() * 5, 7, 8);
      if (r() > 0.53) creeper(c, r, u, top + 9, r() * 47, '#1a1020', '#392137');
    }
    for (let j = 0; j < 15; j++) {
      const u = x + r() * 138;
      const long = 9 + 31 * r();
      c.drawImage(f.ivy, round(u), top, round(4 + r() * 7), round(long));
    }
  }
  c.save();
  c.globalCompositeOperation = 'source-atop';
  wash(c, 0, 346, '#4dc8d927', '#06345084', '#041027d9');
  c.restore();
  for (let x = 5; x < w; x += 257 + r() * 300) {
    const y = 194 + round(r() * 76);
    const h = 353 - y;
    canopy(near, f.ruin, x, 357, h * 1.2, h, r() > 0.5);
    if (r() < 0.48) canopy(near, f.oak, x - 47, 339, h * 0.79, h * 0.9, r() > 0.5);
    canopy(near, f.bush, x + 66, 355, 99, 83, r() > 0.5);
  }
  treeline(near, f, r, 358, 89);
  for (let x = 0; x < w; x += 53 + r() * 130)
    canopy(near, f.bush, x, 341, 55 + r() * 45, 69 + r() * 43, r() < 0.5);
}

// Color underneath the two public-domain ink plates. The sail seams and
// brickwork belong to the drawings; reflections share their exact silhouette.
function ferry(f, r, boss) {
  const c = layer(640, 625);
  const sail = new Path2D(
    'M37 471L31 258L44 244L131 107L132 190L201 85L205 173L181 293L145 494ZM232 38L385 35Q384 63 401 96Q310 65 213 111Q234 69 232 38ZM215 113L401 103Q397 155 415 205Q305 158 188 219Q215 164 215 113ZM191 224L421 211L424 265L617 398L519 454L447 426L476 473Q302 444 145 498Q172 420 161 391L181 316Q194 269 191 224'
  );
  c.save();
  c.clip(sail);
  wash(
    c,
    25,
    480,
    ...(boss ? ['#9e5c61', '#562d4a', '#936580', '#6b4d72'] : ['#fee2ce', '#aebbe2', '#e8caab', '#aaa6d1'])
  );
  c.globalAlpha = 0.24;
  rect(c, c.createPattern(f.wood, 'repeat'), 30, 29, 587, 497);
  c.globalAlpha = 0.57;
  for (let i = 0; i < 56; i++) {
    const v = 28 + r() * 425;
    rect(c, '#fbb97c', 86 + r() * 171, v, 113 * r(), 2);
  }
  for (const [x, y, u, v] of [
    [163, 391, 380, 364],
    [173, 316, 354, 297],
    [181, 226, 336, 211],
    [214, 115, 403, 104],
    [232, 39, 387, 35],
  ]) {
    line(c, '#f6bc7244', x, y + 6, u, v + 6, 6);
    line(c, '#9c292de6', x, y + 10, u, v + 10, 8);
  }
  c.drawImage(f.banner, 241, 374, 49, 107);

  c.restore();
  c.drawImage(f.ship, 0, 0, 640, 625);
  c.globalCompositeOperation = 'source-atop';
  rect(c, boss ? '#4f1a398b' : '#392b5673', 0, 0, 640, 603);
  const g = c.createLinearGradient(78, 400, 550, 40);
  g.addColorStop(0, '#190e36bb');
  g.addColorStop(0.62, '#70123d00');
  g.addColorStop(1, '#ffe7b8a1');
  rect(c, g, 0, 0, 640, 624);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 13; i++) {
    const x = 76 + i * 29,
      y = 537 - 27 * (i / 12) ** 2;
    rect(c, '#fed993', x, y, 10, 7);
    pool(c, x, y, 22, '#f58837aa');
  }

  return c.canvas;
}
function crossingSea(c, near, r, { stage, boss }, f) {
  const w = c.canvas.width;
  if (stage >= 3) {
    const ship = ferry(f, r, boss);
    const size = boss ? 248 : 181;
    c.save();
    c.translate(boss ? w - 229 : 519, boss ? 259 : 249);
    c.rotate(boss ? 0.32 : -0.19);
    c.drawImage(ship, -size / 2, -size * 0.846, size, size * 0.976);
    c.restore();
  }
  if (stage) {
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(r() * w, 150 + r() * 146);
      c.rotate((r() - 0.5) * PI);
      c.globalAlpha = 0.42;
      const h = 16 + r() * 56;
      canopy(c, f.ruin, 0, 0, h * 1.45, h);
      c.restore();
    }
  }
  for (let u = -45; u < near.canvas.width; u += 210 + r() * 306) {
    const v = 233 + r() * 89;
    const sign = r() > 0.5 ? 1 : -1;
    near.drawImage(f.post, round(u), round(v), 11, 114);
    near.drawImage(f.sash, round(u) - 1, round(v), 13, 16);
    line(near, '#784731', u, v + 16, u + sign * 26, v - 12, 4);
    line(near, '#271927', u + 2, v + 18, u + sign * 26, v - 12, 2);
    near.drawImage(f.lamp, round(u + sign * 23) - 5, round(v) - 10, 15, 25);
    pool(near, u + sign * 23, v + 5, 24, '#f49d4178');
    if (r() < 0.73) canopy(near, f.ruin, u + 84, 387, 153, 119, r() < 0.5);
    if (r() < 0.66) canopy(near, f.bush, u - 43, 341, 94, 93, r() < 0.5);
  }
  wash(near, 266, 78, '#0a103100', '#090e266c', '#09102b');
}
function lighthouse(c, x, y, r, f, stage) {
  const tower = layer(240, 550);
  tower.save();
  tower.clip(
    new Path2D(
      'M110 7L80 51L84 114L66 118L70 146L75 150L52 503L12 517L2 545H239L224 465L170 449L153 145L163 143L165 111L148 110L145 51Z'
    )
  );
  rect(tower, tower.createPattern(f.stone, 'repeat'), 0, 0, 240, 550);
  const g = tower.createLinearGradient(50, 0, 172, 0);
  g.addColorStop(0, '#ff8756aa');
  g.addColorStop(0.33, '#ffa67266');
  g.addColorStop(1, '#140922dd');
  rect(tower, g, 0, 0, 240, 550);
  tower.drawImage(f.banner, 85, 160, 45, 119);
  tower.restore();
  tower.drawImage(f.tower, 0, 0, 240, 550);
  tower.globalCompositeOperation = 'source-atop';
  rect(tower, '#400c2d55', 0, 0, 240, 550);
  tower.globalCompositeOperation = 'source-over';
  for (const v of [159, 210, 251]) {
    rect(tower, '#ffab45', 129, v, 11, 18);
    pool(tower, 135, v + 8, 39, '#ff772691');
  }
  const height = 307 - y;
  c.drawImage(tower.canvas, x - height * 0.235, y - height * 0.154, height * 0.49, height * 1.14);
  const u = x - 1;
  const sign = stage % 2 === 0 ? -1 : 1;
  const ray = c.createLinearGradient(u, y, u + sign * 576, y - 20);
  ray.addColorStop(0, '#ffe9aeda');
  ray.addColorStop(0.66, '#ffbf4e59');
  ray.addColorStop(1, '#ffb64000');
  for (let i = 0; i < 27; i++) {
    c.globalAlpha = r() * 0.18;
    shape(c, ray, u, y - 7, u + sign * 620, y - r() * 174, u + sign * 620, y + 65 * r(), u, y + 7);
  }
  c.globalAlpha = 1;
  c.drawImage(f.lamp, u - 12, y - 24, 23, 36);
  pool(c, u, y, 72, '#ffa047a7');
  pool(c, u, y, 27, '#fff58add');
  twinkle(c, '#fffcc4', u, y, 16);
}
function undercroft(c, near, r, { stage }, f) {
  const x = [395, 492, 683, 509, 661][stage];
  const span = c.canvas.width;
  for (let u = 0; u < span; u += 194 + r() * 219) {
    canopy(c, f.ruin, u, 335, 266, 94, r() < 0.5);
  }
  if (stage < 2) {
    lighthouse(c, x, 124 + floor(r() * 35), r, f, stage);
    landmark(c, f.atlas, 3, x + 404, 315, 234, 0.78, true);
  } else {
    // Descend past the monitors to the frozen hatch and its three locks.
    wash(c, 0, 318, '#080b1c60', '#0b2529a2', '#080915bf');
    for (let i = 0; i < span; i += 184) landmark(c, f.atlas, 4, i, 274, 142, 0.42);
    if (stage === 2) {
      for (let i = 0; i < span; i += 184) landmark(c, f.atlas, 4, i, 155, 142, 0.26);
    }
    if (stage === 4) {
      for (const [i, color] of ['#ff2f26', '#b0edff', '#ae5fff'].entries()) {
        const u = span - 447 + (i - 1) * 225;
        landmark(c, f.atlas, 4, u, 298, 209);
        pool(c, u, 190, 95, color + 'a9');
      }
    } else {
      landmark(c, f.atlas, stage === 2 ? 4 : 3, 479, 317, 263);
      if (stage === 3) {
        landmark(c, f.atlas, 3, span - 393, 312, 299, 1, true);
        pool(c, span - 393, 234, 89, '#fa49346c');
      } else {
        landmark(c, f.atlas, 4, span - 393, 312, 239, 1, true);
        for (const x of [320, 364, 629]) pool(c, x, 200, 48, '#65ffcf40');
      }
    }
  }
  water(c, r, 291, 340, '#43182a');
  const w = near.canvas.width;
  for (let u = 0; u < w; u++) {
    const drop =
      26 +
      33 * sin(u * 0.017) +
      21 * sin(u * 0.048) +
      10 * cos(u * 0.207) +
      31 * sin(u * 0.083) ** 6 +
      6 * r();
    near.drawImage(f.cliff, u % 1040, 2, 1, 76, u, 0, 1, round(max(4, drop)));
  }
  for (let u = -28; u < w; u += 201 + 336 * r()) {
    const end = 71 + r() * 61;
    for (let k = 0; k < end; k += 8) {
      rect(near, '#120c19', u - 2, k, 5, 7);
      rect(near, '#a53a2d', u - 2, k, 1, 7);
      rect(near, '#140b18', u - 1, k + 4, 3, 8);
    }
    near.drawImage(f.lamp, round(u) - 8, round(end), 16, 25);
    pool(near, u, end + 18, 29, '#fa70158b');
    const high = 35 + r() * 109;
    canopy(near, f.ruin, u + 39, 360, high * 1.45, high, r() > 0.5);
  }
  for (let u = 5; u < w; u += 76 + r() * 220) {
    const h = 52 * r() + 16;
    for (let i = 0; i < 6; i++)
      crystal(near, r, u + r() * 53, 321, 3 + r() * 6, h * (0.23 + r() * 0.84), r() * 31 - 14);
    canopy(near, f.ruin, u + 28, 352, 84, 61, r() < 0.5);
    pool(near, u, 325 - h * 0.84, 41, '#35eaff48');
  }
  wash(near, 277, 64, '#0c102300', '#080e22aa');
}

function layerRock(c, f, r) {
  const w = c.canvas.width;
  for (let x = 0; x < w; x++) {
    const depth = 121 + 28 * sin(x * 0.021) + 19 * cos(x * 0.007) + 34 * sin(x * 0.038) ** 5 + 13 * r();
    c.drawImage(f.cliff, x % f.cliff.width, 22, 1, 64, x, 0, 1, round(depth));
    const y = round(201 + 29 * sin(x * 0.017) + 3 * r() + 16 * sin(x * 0.065));
    c.drawImage(f.cliff, (301 + x) % f.cliff.width, 12, 1, 80, x, y, 1, 146);
  }
}

// Each frame in the prop sheet has a 96 x 120 cell and a common baseline
// at row 116. Bake the individual spans, preserving their contact points.
function upperPath(room, ground, props, f) {
  const { zone, id } = room;
  const route = ledges(room, ground);
  const r = random(id + 1977);
  const pieces = route.map(({ x, y, w }, i) => {
    const top = zone === 4 ? 0 : y - 75;
    const c = layer(w + 24, 344 - top);
    c.translate(12, y - top);
    c.imageSmoothingEnabled = false;
    const foot = (u) => ground(x + u) - y;
    const side = (i + id) % 2;
    const tile = (sx, sy, sw, sh, dx, dy, dw, dh) =>
      c.drawImage(props, sx, sy, sw, sh, round(dx), round(dy), round(dw), round(dh));
    if (zone === 0 || zone === 2) {
      // Two mirrored springers. Continue the top course across the opening,
      // keeping the ivy, masonry and lower plinths at their native scale.
      const reach = min(76, Math.ceil(w * 0.5));
      for (let u = reach - 1; u < w - reach; u += 15) {
        const n = min(15, w - reach - u + 1);
        tile(353, 9, n, 19, u, -7, n, 19);
      }
      for (const j of [0, 1]) {
        c.save();
        if (j) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        const end = foot(j ? w - 17 : 17);
        tile(303, 6, 66, 49, 0, -11, reach, 49);
        const courses = max(1, round((end - 52) / 43));
        for (let k = 0; k < courses; k++) {
          const a = round(38 + ((end - 52) * k) / courses),
            b = round(38 + ((end - 52) * (k + 1)) / courses);
          tile(303, 55, 66, 46, 0, a, reach, b - a + 1);
        }
        tile(303, 101, 66, 15, 0, end - 14, reach, 15);
        if (zone === 2) c.drawImage(f.banner, 5, 20, 19, 43);
        else creeper(c, r, 10 + r() * 8, 12, 20 + r() * 28, '#1b2810', '#506a2c');
        c.restore();
      }
      if (zone === 2) c.drawImage(f.ivy, round(w * 0.45), 5, 15, 34);
    } else if (zone === 1 || zone === 3) {
      const forest = zone === 1;
      const count = w > 171 ? 2 : 1;
      for (let j = 0; j < count; j++) {
        const a = round((j * w) / count),
          b = round(((j + 1) * w) / count),
          end = foot((a + b) * 0.5);
        c.save();
        if ((j + side) % 2) {
          c.translate(a + b, 0);
          c.scale(-1, 1);
        }
        if (forest) {
          tile(2, 140, 92, 42, a - 2, -13, b - a + 4, 44);
          const turns = max(1, round((end - 49) / 43));
          for (let k = 0; k < turns; k++) {
            const v = round(31 + ((end - 49) * k) / turns);
            tile(2, 182, 92, 33, a - 2, v, b - a + 4, Math.ceil((end - 49) / turns) + 1);
          }
          tile(2, 215, 92, 21, a - 2, end - 18, b - a + 4, 20);
          c.drawImage(f.ivy, a + 4, 1, 12, 41);
        } else {
          tile(98, 146, 92, 17, a - 1, -1, b - a + 2, 17);
          tile(98, 163, 92, 58, a - 1, 16, b - a + 2, end - 30);
          tile(98, 221, 92, 15, a - 1, end - 14, b - a + 2, 16);
        }
        c.restore();
      }
    } else if (zone === 4) {
      // Extend each chain to the cave roof. Keep the central bronze fitting
      // and the corner brackets intact, even on a long freight lift.
      for (const [sx, dx] of [
        [293, 0],
        [359, w - 20],
      ]) {
        for (let v = -14; v > -y - 86; v -= 78) tile(sx, 122, 20, 78, dx, v - 78, 20, 78);
        tile(sx, 198, 20, 38, dx, -16, 20, 36);
      }
      tile(313, 214, 46, 22, 20, 0, w - 40, 20);
      const u = side ? w - 31 : 29;
      c.drawImage(f.lamp, u - 6, 18, 13, 19);
      pool(c, u, 29, 22, '#ff962875');
    } else {
      // The playable edge is the yardarm. Extend the lower mast down to the
      // pier without stretching the crow’s nest or the torn canvas.
      const mid = round(w / 2),
        end = foot(mid);
      for (const dir of [-1, 1]) {
        const span = mid - 6;
        for (let j = 0; j < span; j++) {
          const q = j / span,
            v = 5 + (end - 18) * q + sin(q * PI) * 9;
          rect(c, '#1e1427', mid + (span - j) * dir, v, 2, 3);
          if (j % 4) rect(c, '#aa7e59', mid + (span - j) * dir, v);
        }
      }
      tile(196, 122, 88, 101, -2, -46, w + 4, 108);
      for (let v = 62; v < end;) {
        const n = min(13 + floor(r() * 13), end - v);
        tile(196, 223, 88, 13, -2, v, w + 4, n + 1);
        if (n > 9) {
          const a = mid - round(w * 0.055),
            b = mid + round(w * 0.055);
          for (let j = 0; j < 6; j++) {
            line(c, j % 2 ? '#3a2926' : '#bf9163', a, v + j, b, v + j - 2);
          }
          const knot = a + round(r() * (b - a));
          disc(c, '#301d20', knot, v + 3, 3);
          disc(c, '#996b44', knot, v + 2, 2);
          rect(c, '#eebc77', knot - 1, v + 1, 2);
        }
        v += n;
      }
    }
    c.globalCompositeOperation = 'source-atop';
    const stain = ['#09181490', '#0b18217d', '#260f2085', '#18204d55', '#3b102742', '#16235250'][zone];
    wash(c, -8, 153, stain.slice(0, 7) + (zone < 3 ? '66' : '32'), stain, '#060513b5');
    for (let j = 0; j < w; j++) {
      const h = 2 + r() * 15;
      rect(c, '#09041543', j, h, 1, 1 + r() * 2);
    }
    return { img: c.canvas, x: x - 12, y: top };
  });
  function paint(c, left) {
    for (const { img, x, y } of pieces)
      if (x + img.width >= left && x < left + c.canvas.width) c.drawImage(img, x - left, y);
  }
  return { paint, route };
}
