// One settlement can leave a broken shell on each road after the summit.
// The light follows at arm's length until the player lowers the blade.
export function harbour(room, book, en, sound, journal) {
  if (room.zone < 4 || book.data.havens.includes(room.id)) return;
  let mote;
  function release(x, y) {
    if (mote) return;
    mote = { x, y, wait: 0 };
    journal.announce(en ? 'A voice in the light · Release Slash to listen' : '灯里有人说话 · 松开斩击键听一听');
  }
  function tick(dt, p, armed) {
    if (!mote) return;
    const near = !armed;
    const gap = near ? 0 : 42;
    const aim = p.x - p.dir * gap;
    mote.x += (aim - mote.x) * dt * 6;
    mote.y += (p.y - (near ? 36 : 72) - mote.y) * dt * 5;
    mote.wait = near ? mote.wait + dt : 0;
    if (mote.wait < 0.45) return;
    book.data.havens.push(room.id);
    book.save();
    p.sp = Math.min(100, p.sp + 25);
    sound.play('long');
    journal.announce(
      (en ? '“We made it.”  ' : '“都上来了。”  ') + book.data.havens.length + '/10   ·   SP +25'
    );
    return true;
  }
  function paint(c, t, glow) {
    if (!mote) return;
    const x = Math.round(mote.x),
      y = Math.round(mote.y + Math.sin(t * 5) * 3);
    glow(x, y, 21, '#7cecee', 0.7);
    c.fillStyle = '#223244';
    c.fillRect(x - 6, y - 4, 12, 9);
    c.fillStyle = '#f3bc66';
    c.fillRect(x - 4, y - 3, 8, 7);
    c.fillRect(x - 6, y - 5, 12, 1);
    c.fillStyle = '#fff9d3';
    c.fillRect(x - 2, y - 2, 4, 5);
    for (let i = 0; i < 4; i++) {
      const a = t * 2 + (i * Math.PI) / 2;
      c.fillRect(x + Math.round(Math.sin(a) * 11), y + Math.round(Math.cos(a) * 9), 2, 2);
    }
  }
  return { release, tick, paint };
}
