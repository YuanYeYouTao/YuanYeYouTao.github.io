import { resident, townInfo, waypost } from './wayside.mjs';
const { sin, cos, round, abs } = Math;
const width = 1160,
  street = 326;
const ground = () => street;
// The host's house, café and outfitter use the regional station atlas.
// A different pair of canopy fabrics hangs in each district.
const streets = [
  [0, 1, 4, '#8a3642', '#255867'],
  [1, 0, 1, '#26584c', '#6d345a'],
  [2, 1, 0, '#834635', '#345781'],
  [3, 3, 0, '#654c86', '#205267'],
  [4, 5, 4, '#7a354a', '#72442e'],
  [5, 0, 5, '#284966', '#634d84'],
];
function sprite(c, sheet, id, x, w, h) {
  c.drawImage(sheet, (id % 2) * 256, Math.floor(id / 2) * 172, 256, 172, x - w / 2, street - h, w, h);
}
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), w, h);
}
function lantern(c, x, y, brightness) {
  const g = c.createRadialGradient(x, y, 0, x, y, brightness);
  g.addColorStop(0, '#ffd583ab');
  g.addColorStop(1, '#ff962a00');
  box(c, g, x - brightness, y - brightness, brightness * 2, brightness * 2);
}
function plaque(c, x, y, label) {
  c.font = 'bold 13px Georgia, "Songti SC", serif';
  c.textAlign = 'center';
  const w = round(c.measureText(label).width / 2) + 11;
  for (let i = 0; i < 3; i++)
    box(c, ['#1b111c', '#af8552', '#251d2a'][i], x - w + i, y + i, w * 2 - 2 * i, 22 - 2 * i);
  for (const side of [-1, 1]) box(c, '#d8a960', x + (w - 5) * side - 1, y + 10, 2, 2);
  c.fillStyle = '#ffdc95';
  c.fillText(label, x, y + 16);
}
function awning(c, x, color, label) {
  for (let i = 0; i < 10; i++) {
    const left = x - 70 + i * 14;
    box(c, '#2e2436', left, 220, 14, 24);
    box(c, i % 2 ? '#e3bd80' : color, left, 220, 13, 20);
    box(c, i % 2 ? '#c38b61' : color, left + 1, 240, 11, 6);
    box(c, '#fff0c95a', left, 221, 13, 2);
    box(c, '#180d2c5c', left, 236, 13, 4);
  }
  plaque(c, x, 199, label);
}
function buildings(art, zone, places) {
  const plate = document.createElement('canvas');
  plate.width = width;
  plate.height = 404;
  const c = plate.getContext('2d');
  c.imageSmoothingEnabled = false;
  const [local, cafe, market, gate] = places;
  const [home, tea, forge, red, green] = streets[zone];
  const snow = zone === 3;
  const edge = snow ? '#c8dfec' : '#b08c6c';
  const fade = c.createLinearGradient(0, 164, 0, 340);
  fade.addColorStop(0, '#100c2400');
  fade.addColorStop(1, '#15182aef');
  box(c, fade, 0, 164, width, 190);
  // A low iron fence fills the gaps between the buildings.
  for (let x = 0; x < width; x += 24) {
    box(c, '#140f21', x, 282, 6, 42);
    box(c, '#725460', x + 1, 282, 2, 42);
    box(c, '#382439', x - 1, 281, 8, 4);
  }
  box(c, '#4c3344', 0, 297, width, 6);
  box(c, edge, 0, 297, width, 1);
  if (zone !== 5) {
    c.globalAlpha = 0.68;
    sprite(c, art.landmarks, zone, zone % 2 ? 654 : 343, 310, 211);
    c.globalAlpha = 1;
  }
  sprite(c, art.stations, home, local.x, 288, 193);
  sprite(c, art.stations, tea, cafe.x, 278, 187);
  sprite(c, art.stations, forge, market.x, 286, 192);
  for (const x of [37, 345, 661, 973]) {
    c.drawImage(art.props, 127, 6, 36, 110, x - 21, 177, 42, 149);
    lantern(c, x, 202, 42);
  }
  c.drawImage(art.props, 196, 6, 90, 111, gate.x - 74, 147, 148, 179);
  waypost(c, art, gate.x, street, 1);
  awning(c, cafe.x, red, cafe.label);
  awning(c, market.x, green, market.label);
  // Display the same stock sprites the player sees in the bag.
  for (const x of [market.x, cafe.x]) {
    for (const dx of [-64, 54]) box(c, '#2c1920', x + dx, 294, 10, 32);
    box(c, '#20131c', x - 71, 288, 142, 33);
    box(c, '#bb8852', x - 70, 289, 140, 3);
    for (let i = 0; i < 10; i++) {
      box(c, '#5e382a', x - 69 + i * 14, 293, 13, 27);
      box(c, '#82583b', x - 69 + i * 14, 293, 2, 27);
    }
    box(c, x === market.x ? green : red, x - 69, 295, 138, 11);
    box(c, '#d5b269', x - 69, 306, 138, 1);
  }
  c.drawImage(art.gear, zone * 32, 0, 32, 32, market.x - 62, 255, 32, 32);
  c.drawImage(art.supplies, 24, 0, 24, 24, market.x + 30, 264, 24, 24);
  c.drawImage(art.supplies, 0, 0, 24, 24, cafe.x - 54, 267, 24, 24);
  for (const x of [cafe.x + 27, cafe.x + 47]) {
    box(c, '#e5bd8c', x, 277, 13, 10);
    box(c, '#664436', x + 1, 277, 11, 2);
    box(c, '#fff0b4', x - 2, 287, 17, 2);
  }
  box(c, '#161221', 0, street, width, 78);
  for (let row = 0; row < 8; row++)
    for (let x = -(row % 2) * 20; x < width; x += 40) {
      const y = street + row * 10;
      box(c, row < 2 ? '#4d4142' : '#30283b', x, y, 39, 9);
      box(c, row === 0 ? edge : '#554454', x, y, 38, 2);
      box(c, '#130f1e59', x + (x % 7) + 10, y + 3, 9, 1);
    }
  const shadow = c.createLinearGradient(0, street, 0, 404);
  shadow.addColorStop(0, '#07061700');
  shadow.addColorStop(1, '#070617');
  box(c, shadow, 0, street, width, 78);
  return plate;
}
export function settlement(room, art, skyline, en) {
  const { zone } = room,
    { name, face, host } = townInfo(zone, en);
  const place = (kind, x, label, h = 135) => ({ kind, x, label, h, y: street });
  const places = [
    place('local', 179, host, 86),
    place('cafe', 501, en ? 'Café' : '咖啡店'),
    place('market', 818, en ? 'Outfitter' : '武器药铺'),
    place('field', 1060, en ? 'Trail →' : '出镇 →', 122),
  ];
  const plate = buildings(art, zone, places);
  const target = (p) => places.find((at) => abs(p.x - at.x) < 78 && abs(p.y - street) < 50);
  function paint(c, left, t, actors) {
    skyline(c, left, t);
    c.drawImage(plate, -left, 0);
    actors(left);
  }
  function people(c, t, p) {
    const [local, cafe, market] = places;
    // Ice walks between the counters and waves from either end.
    const route = t % 11;
    const progress = Math.min(1, route / 3) - Math.min(1, Math.max(0, (route - 5.5) / 3));
    const x = round(cafe.x + 104 + progress * 114);
    const dir = route < 5.5 ? 1 : -1;
    if (progress === 0 || progress === 1) resident(c, art, 5, t, x, street, dir);
    else {
      c.save();
      c.translate(x, street);
      c.scale(dir, 1);
      c.drawImage(art.strides, (Math.floor(t * 5) % 6) * 64, 0, 64, 72, -32, -69, 64, 72);
      c.restore();
    }
    const hop = sin(t * 2.1);
    c.drawImage(art.tofu, round(433 + hop * 24), street - 26 - round(abs(sin(t * 4.2)) * 6), 32, 32);
    resident(c, art, 6, t, cafe.x + 4, street, p.x > cafe.x ? 1 : -1);
    resident(c, art, face, t, local.x, street, p.x > local.x ? 1 : -1);
    resident(c, art, face === 0 ? 2 : 0, t, market.x, street, p.x > market.x ? 1 : -1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const x of [37, 345, 661, 973]) {
      c.globalAlpha = 0.48 + 0.18 * sin(t * 5 + x);
      box(c, '#ffe291', x - 2, 199, 4, 6);
    }
    for (let i = 0; i < 27; i++) {
      const q = (t * 0.12 + i * 0.21) % 1;
      const px = 27 + ((i * 337) % 1100) + 12 * cos(t * 1.1 + i);
      const y = 315 - q * 235;
      c.globalAlpha = 0.62 * sin(q * Math.PI);
      box(c, zone === 3 ? '#cde8ff' : '#f6c579', px, zone === 3 ? 407 - y : y, 2, 2);
    }
    for (let i = 0; i < 8; i++) {
      const q = (t * 0.73 + i * 0.27) % 1;
      c.globalAlpha = 0.6 * (1 - q);
      box(c, '#ffe2bf', cafe.x + 32 + (i % 2) * 20 + 3 * sin(q * 6 + t), 276 - 21 * q, 2, 3);
    }
    c.restore();
  }
  return { name, places, entry: 985, ground, width, ledges: [], target, paint, people };
}
