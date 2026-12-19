import { strike, carry, wield, moves } from './blade.mjs';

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

function afterimage(body) {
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
  return echo;
}

export function animator(frames) {
  function pose(p, t, relaxed) {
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
    if (relaxed) return Math.sin(t * 2.2) > 0.45 ? 1 : 0;
    return p.guard > 0 && p.chain === 2 ? 23 : 16;
  }
  return (c, p, t, alpha = 1, relaxed = false) => {
    const cut = strike(p.action, p.age, p);
    const id = cut?.id ?? pose(p, t, relaxed);
    const blade = cut ?? (!relaxed && carry(id, t, p.weapon));
    const { sprite, dx, dy } = frames[id];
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
    const tile = shadow ? (frames[id].echo ??= afterimage(sprite)) : sprite;
    c.drawImage(tile, -dx, -dy);
    c.restore();
    if (blade && !under && !shadow) wield(c, blade, t, peak);
    c.restore();
  };
}
