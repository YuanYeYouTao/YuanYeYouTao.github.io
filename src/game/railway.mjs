// The train and bridge share a shallow curve. Keep each coach level on its
// own two bogies so the one-pixel mullions stay sharp as the camera scrolls.
const { sin, round } = Math;
const rail = (x) => 150 + round(9 * sin((x * Math.PI) / 336));
const pitch = 32;
let scenery;
function layer(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d');
}
function paint() {
  // One full period plus a landscape screen, shared by all five rooms.
  const bridge = layer(672 + 854, 96);
  const stone = bridge.createLinearGradient(0, 12, 0, 94);
  stone.addColorStop(0, '#0a0e28d9');
  stone.addColorStop(1, '#0a0e2800');
  for (let x = 0; x < bridge.canvas.width; x++) {
    const u = Math.abs((x % 84) - 42) / 38;
    const deck = rail(x) - 137;
    const h = u >= 1 ? 87 : 39 - round(34 * Math.sqrt(1 - u * u));
    bridge.fillStyle = stone;
    bridge.fillRect(x, deck, 1, h);
    bridge.fillStyle = x % 5 ? '#556695aa' : '#8ca5c4aa';
    bridge.fillRect(x, deck, 1, 1);
    bridge.fillStyle = '#6d79ab47';
    if (u < 1) bridge.fillRect(x, deck + h, 1, 1);
    if (x % 84 === 3) bridge.fillRect(x, deck + 32, 1, 32);
  }
  const c = layer(46 + pitch * 7, 28);
  const ink = '#080d20',
    blue = '#31406a',
    gold = '#b78758';
  function dot(color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function wheel(x, y, r) {
    dot(ink, x - r, y - r + 1, 2 * r + 1, 2 * r - 1);
    dot(ink, x - r + 1, y - r, 2 * r - 1, 2 * r + 1);
    dot(blue, x - 1, y - 1, 3, 3);
    dot(gold, x, y);
  }
  // Boiler, cowcatcher, cab, smokestack, bell and running board.
  dot(ink, 4, 19, 43, 4);
  for (let i = 0; i < 4; i++) dot(ink, 5 - i, 22 + i, 6 + i);
  dot(gold, 3, 24, 6);
  dot(ink, 6, 11, 28, 9);
  dot(blue, 7, 11, 24);
  dot('#566693', 8, 12, 21);
  for (const x of [10, 19, 26]) dot('#74524c', x, 11, 1, 8);
  dot(ink, 10, 5, 5, 7);
  dot(ink, 9, 3, 7, 3);
  dot(gold, 9, 4, 7);
  dot(blue, 11, 6, 1, 5);
  dot(ink, 20, 8, 5, 4);
  dot(gold, 21, 8, 3);
  dot(ink, 30, 9, 14, 11);
  dot(blue, 29, 7, 16, 2);
  dot('#7086a5', 31, 7, 12);
  dot('#f6bb72', 32, 11, 4, 5);
  dot('#ffd58e', 38, 11, 3, 5);
  dot(gold, 5, 20, 39);
  for (const x of [14, 23, 32]) wheel(x, 24, 3);
  dot('#75626b', 13, 24, 20);
  wheel(41, 25, 2);
  dot('#c47b40', 4, 13, 4, 5);
  dot('#fff6be', 4, 14, 3, 3);
  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(46 + i * pitch, 0);
    const cold = i === 6;
    dot(ink, 0, 21, pitch, 2);
    dot(ink, 1, 10, 30, 12);
    dot(cold ? '#6985a2' : '#474d75', 2, 9, 28);
    dot(cold ? '#344966' : '#402e49', 2, 11, 28, 9);
    dot(cold ? '#86aac3' : '#8f6257', 2, 19, 28);
    if (cold) {
      // Riveted insulated door. No passenger windows on the seventh car.
      for (const x of [4, 8, 12, 20, 24, 28]) dot('#586e8a', x, 11, 1, 8);
      dot('#223556', 13, 12, 7, 7);
      dot('#a2cfde', 16, 13, 1, 5);
      dot('#a2cfde', 14, 15, 5);
      dot('#f68d79', 30, 18, 2, 2);
    } else {
      for (let j = 0; j < 5; j++) {
        const x = 4 + j * 5;
        dot(ink, x - 1, 12, 5, 6);
        dot((i + j) % 3 ? '#f5b06d' : '#e29453', x, 13, 3, 4);
        dot('#ffe4a1', x, 13, 3);
        if ((i * 7 + j) % 4 === 1) dot('#8c5352', x + 1, 15, 2, 2);
      }
    }
    for (const x of [5, 10, 22, 27]) wheel(x, 25, 2);
    c.restore();
  }
  const mist = layer(24, 14);
  for (const [x, y, w, h] of [
    [3, 6, 18, 6],
    [7, 3, 14, 6],
    [10, 1, 8, 4],
    [0, 7, 23, 3],
    [5, 5, 6, 8],
  ]) {
    mist.fillStyle = '#8294c5';
    mist.fillRect(x, y, w, h);
  }
  mist.fillStyle = '#bdc1df';
  mist.fillRect(10, 1, 8, 2);
  mist.fillRect(7, 3, 4, 2);
  mist.fillRect(3, 6, 5, 2);
  return { bridge: bridge.canvas, train: c.canvas, steam: mist.canvas };
}
export function nightTrain(c, room, clock, left) {
  const { bridge, train, steam } = (scenery ??= paint());
  const offset = round(left * 0.15);
  const phase = offset + room.stage * 84;
  const x = 854 - ((664 - (room.stage % 3) * 44 + round(clock * 22) + offset) % (854 + train.width + 12));
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(bridge, -(phase % 672), 137);
  c.globalAlpha = 0.87;
  for (let i = 0; i <= 7; i++) {
    const u = i ? 46 + (i - 1) * pitch : 0;
    const w = i ? pitch : 46;
    const y = rail(x + phase + u + w / 2);
    c.drawImage(train, u, 0, w, 28, x + u, y - 28, w, 28);
  }
  const y = rail(x + phase + 23);
  c.fillStyle = '#ffbd55';
  c.globalAlpha = 0.17;
  c.fillRect(x - 1, y - 16, 10, 7);
  c.fillRect(x - 6, y - 14, 12, 3);
  for (let i = 0; i < 10; i++) {
    const t = (i / 10 + clock * 0.41) % 1;
    const w = round(6 + 30 * t);
    const px = round(x + 12 + 79 * t * t + 11 * t),
      py = round(y - 26 - 32 * t + sin(i * 7 + clock * 2) * 3 * t);
    c.globalAlpha = 0.6 * (1 - t);
    c.drawImage(steam, px - round(w / 2), py - round(w / 4), w, round(w / 2));
    c.fillStyle = i % 2 ? '#ffdd87' : '#c5ebff';
    c.fillRect(px + 3, py - 5 - (i % 5), 1, 1);
  }
  c.restore();
}
