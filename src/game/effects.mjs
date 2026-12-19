const tau = Math.PI * 2;
export function combatEffects(c, p, snow, glow, t) {
  if (p.action === 'storm') {
    const q = p.age / 0.92;
    c.save();
    c.translate(p.x, p.y);
    const k = Math.sin(Math.PI * q);
    glow(0, -23, 99 * k + 0.15, '#68caff', k * 0.62);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = k * 0.63;
    snow(0, -45, 27 + 38 * q, q * 1.7);
    c.lineWidth = 1.3;
    c.strokeStyle = '#afebff';
    c.beginPath();
    c.ellipse(0, -5, 284 * Math.sqrt(q), 31 * Math.sqrt(q), 0, 0, tau);
    c.stroke();
    for (let i = 0; i < 46; i++) {
      const x = Math.sin(i * 17.91) * 222;
      const born = (i % 15) * 0.043;
      const a = (q - born) / 0.31;
      if (a < 0 || a > 1) continue;
      c.save();
      c.translate(x - 78 * (1 - a), -223 * (1 - a));
      c.rotate(-0.34);
      c.globalAlpha = Math.sin(Math.PI * a);
      const h = 22 + (i % 5) * 7;
      c.fillStyle = i % 2 ? '#c3edff' : '#648dee';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-3, -h * 0.6);
      c.lineTo(0, -h);
      c.lineTo(3, -h * 0.6);
      c.fill();
      c.fillStyle = '#fff';
      c.fillRect(-0.6, -h * 0.92, 1, h * 0.72);
      c.restore();
    }
    c.restore();
  }
}
export function comboMark(c, p, clock, touch) {
  if (!p.combo) return;
  c.save();
  if (touch && c.canvas.width === 854) c.translate(566, 146);
  else c.translate(c.canvas.width - 66, 57);
  c.globalAlpha = Math.min(1, p.keep * 3.4);
  const z = 1 + 0.1 * Math.max(0, (p.keep - 1.44) / 0.16);
  c.scale(z, z);
  c.strokeStyle = '#fbdf9e';
  c.lineWidth = 1;
  c.fillStyle = '#071426d9';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    c.lineTo(Math.sin(a) * 36, Math.cos(a) * 36);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.save();
  c.rotate(clock * 0.17);
  c.lineWidth = 0.55;
  c.strokeStyle = '#e5d198b9';
  for (let j = 0; j < 3; j++) {
    c.rotate(Math.PI / 6);
    c.strokeRect(-25, -25, 50, 50);
  }
  c.restore();
  c.textAlign = 'center';
  c.shadowColor = '#000';
  c.shadowBlur = 4;
  c.fillStyle = '#fff8dc';
  c.font = 'italic bold 29px Georgia';
  c.fillText(p.combo, 0, 6);
  c.fillStyle = '#f5d592';
  c.font = 'bold 10px Georgia';
  c.fillText('H I T' + (p.combo === 1 ? '' : ' S'), 0, 19);
  c.fillStyle = '#0c1528';
  c.fillRect(-33, 32, 66, 4);
  c.fillStyle = '#f4cc75';
  c.fillRect(-32, 33, (64 * p.keep) / 1.6, 2);
  c.restore();
}
