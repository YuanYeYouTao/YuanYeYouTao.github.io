import { strike, carry, wield, moves } from './blade.mjs';
import { pigment } from './pigment.mjs';
// Hand-aligned atlas rectangles. Last two coordinates are the projected root and support foot.
const stride = [
  [84, 0, 236, 313, 178, 307],
  [374, 0, 545, 313, 490, 307],
  [690, 10, 872, 312, 792, 303],
  [982, 17, 1201, 309, 1094, 300],
  [30, 319, 315, 616, 169, 611],
  [350, 318, 577, 620, 489, 610],
  [677, 318, 882, 621, 795, 613],
  [979, 313, 1211, 622, 1101, 613],
  [30, 627, 331, 906, 179, 901],
  [352, 626, 588, 931, 486, 924],
  [675, 627, 891, 929, 793, 924],
  [975, 626, 1210, 930, 1101, 922],
  [46, 936, 270, 1253, 168, 1242],
  [353, 932, 584, 1170, 475, 1148],
  [658, 948, 922, 1236, 777, 1221],
  [975, 1012, 1216, 1240, 1099, 1234],
];
const combat = [
  [43, 8, 275, 315, 145, 309],
  [332, 2, 587, 314, 463, 307],
  [635, 44, 982, 309, 761, 304],
  [969, 85, 1248, 310, 1080, 303],
  [10, 407, 273, 617, 155, 608],
  [347, 359, 620, 624, 455, 612],
  [644, 311, 940, 620, 768, 613],
  [968, 310, 1222, 614, 1085, 608],
  [50, 626, 204, 933, 146, 923],
  [342, 623, 580, 934, 477, 926],
  [635, 627, 914, 931, 768, 920],
  [975, 657, 1187, 930, 1081, 921],
  [12, 942, 281, 1240, 160, 1231],
  [363, 1014, 565, 1249, 466, 1234],
  [644, 990, 900, 1243, 776, 1236],
  [984, 936, 1165, 1252, 1090, 1239],
];
// Each cel keeps its fingers and cuff. The weapon beyond the knuckles
// belongs to the articulated hand layer, including during a dodge.
const edges = [
  'M177 175L266 235L269 256L175 188Z',
  'M448 2L589 10L580 59L447 29Z',
  'M887 118H982V145H887Z',
  'M1165 231L1248 288V310L1156 247Z',
  'M10 535L99 506L101 526L10 557Z',
  'M545 447L612 361L624 378L560 465Z',
  'M850 374L935 318L939 341L862 389Z',
  'M1141 382L1216 311H1223V335L1156 399Z',
];
// Foot registration measured on the final small cels. Shift both the
// weapon and the body, so the wrist and the guard move as a single joint.
const foot = [
  [0, 1],
  [0, 1],
  [0, 0],
  [0, 0],
  [0, -1],
  [3, 0],
  [-1, 0],
  [0, 0],
  [0, -4],
  [-1, 1],
  [-2, 1],
  [2, 1],
  [0, 0],
  [0, -12],
  [-3, 0],
  [0, 0],
];
export function animator(art) {
  const frames = [...stride, ...combat].map(([x, y, r, b, c, f], i) => {
    const src = i >= 16 ? art.fight : art.run;
    const tile = document.createElement('canvas');
    tile.width = r - x;
    tile.height = b - y;
    const p = tile.getContext('2d');
    p.translate(-x, -y);
    if (edges[i - 16]) {
      const region = new Path2D(edges[i - 16]);
      region.rect(x, y, r - x, b - y);
      p.clip(region, 'evenodd');
    }
    p.drawImage(src, 0, 0);
    // Remove the tiny disconnected, nearly transparent print specks between cels.
    const data = p.getImageData(0, 0, tile.width, tile.height);
    for (let j = 3; j < data.data.length; j += 4) if (data.data[j] < 42) data.data[j] = 0;
    p.putImageData(data, 0, 0);
    const sprite = document.createElement('canvas');
    const ratio = 0.218;
    sprite.width = Math.round(tile.width * ratio);
    sprite.height = Math.round(tile.height * ratio);
    const brush = sprite.getContext('2d');
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(tile, 0, 0, sprite.width, sprite.height);
    const body = pigment(sprite, 1, 16);
    // Pale, legible silhouettes even against the shadowed forest.
    const echo = document.createElement('canvas');
    echo.width = body.width;
    echo.height = body.height;
    const e = echo.getContext('2d');
    e.drawImage(body, 0, 0);
    e.globalCompositeOperation = 'source-atop';
    const ice = e.createLinearGradient(0, 0, 0, body.height);
    ice.addColorStop(0, '#ecffffc0');
    ice.addColorStop(0.55, '#8fceffb0');
    ice.addColorStop(1, '#4245aa9f');
    e.fillStyle = ice;
    e.fillRect(0, 0, body.width, body.height);
    return { sprite: body, echo, dx: Math.round((c - x) * ratio), dy: Math.round((f - y) * ratio) };
  });
  function pose(p, t) {
    const a = p.age;
    switch (p.action) {
      case 'storm':
        return a < 0.09 ? 24 : a < 0.28 ? 25 : a < 0.76 ? 26 : 27;
      case 'cast':
        return a < 0.096 ? 24 : a < 0.18 ? 25 : a < 0.395 ? 26 : 27;
      case 'hurt':
        return 28;
      case 'lost':
        return 29;
      case 'dash':
        return a < 0.017 && p.onFloor ? 20 : a < 0.05 ? 4 : a < 0.129 ? 30 : p.onFloor ? 20 : 14;
      case 'won':
        return 31;
    }
    if (!p.onFloor) return p.vy < -121 ? 12 : p.vy < 91 ? 13 : 14;
    if (p.action === 'run') {
      if (p.sink > 0.026) return 5;
      if (p.steps < 8.5) return 3;
      return 4 + ((Math.floor(p.steps / 8.5) - 1) % 8);
    }
    if (p.sink > 0) return p.sink > 0.033 ? 15 : 2;
    if (p.skid > 0) return 20;
    return p.guard > 0 && p.chain === 2 ? 23 : 16;
  }
  return (c, p, t, alpha = 1) => {
    const cut = strike(p.action, p.age);
    const id = cut?.id ?? pose(p, t);
    const blade = cut ?? carry(id, t);
    const { sprite, echo, dx, dy } = frames[id];
    const shadow = alpha < 1;
    const live = moves[p.action];
    const peak = live && p.age >= live.first && p.age < live.first + 0.05;
    c.save();
    c.translate(Math.round(p.x), Math.round(p.y));
    c.scale(p.dir, 1);
    if (foot[id]) c.translate(...foot[id]);
    c.globalAlpha = alpha;
    if (!shadow && p.action !== 'dash' && p.skid <= 0 && p.safe > 0 && p.hp > 0 && Math.sin(t * 39) < 0)
      c.globalAlpha *= 0.56;
    if (p.action === 'idle' && p.onFloor && !p.skid) c.scale(1, 1 + Math.sin(t * 3.7) * 0.013);
    if (shadow) c.globalCompositeOperation = 'lighter';
    const under = blade && id < 16;
    if (under && !shadow) wield(c, blade, t, false);
    c.save();
    if (!shadow) {
      c.shadowColor = '#0b0b10ed';
      c.shadowBlur = 2.2;
      c.shadowOffsetY = 1;
    }
    c.drawImage(shadow ? echo : sprite, -dx, -dy);
    c.restore();
    if (blade && !under && !shadow) wield(c, blade, t, peak);
    c.restore();
  };
}
