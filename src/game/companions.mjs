// The travel log and the stationary companions share the three original poses.
export function friend(c, sheet, name, pose, x, y, dir = 1) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(dir, 1);
  c.drawImage(sheet, pose * 64, name === 'Ice' ? 0 : 72, 64, 72, -32, -69, 64, 72);
  c.restore();
}

const { abs, sign, min, max, round } = Math;
const approach = (a, b, step) => a + sign(b - a) * min(step, abs(b - a));

export function companions(room, quest, ground, sheet, sound, strides) {
  const lamp = room.goal === 'fire',
    cat = room.goal === 'escort';
  const party = [];
  function spawn(name, x, dir) {
    party.push({ name, x, y: ground(x), dir, vx: 0, vy: 0, pace: name === 'Ice' ? 0 : 3 });
  }
  if (room.side?.who !== 'I') spawn('Ice', lamp ? quest.lantern + 51 : 39, lamp ? -1 : 1);
  if (room.side?.who !== 'D') spawn('Diana', cat ? 42 : 87, 1);
  let blocked = false;

  function tick(dt, p, foes) {
    if (cat && quest.waiting && !blocked) sound.play('short');
    blocked = quest.waiting;
    for (const a of party) {
      const guide = lamp && a.name === 'Ice',
        herder = cat && a.name === 'Diana';
      const paired = party.length === 2 && !lamp;
      const rear = paired && a === party[0];
      const behind = rear ? 104 : 55;
      let to = guide
        ? (quest.lantern ?? room.width - 145) + 51
        : herder
          ? max(42, quest.orb - 41)
          : max(39, p.x - behind);
      const dir = sign(to - a.x);
      // Hold short of a fight. When the leader has passed an enemy and
      // there is room to land, take a running jump over it.
      if (!a.flight && dir) {
        let blocker,
          nearest = Infinity;
        for (const f of foes) {
          if (!f.hp || ground(f.x) - f.y > 58) continue;
          const gap = (f.x - a.x) * dir - f.w * 0.5;
          if (gap >= -10 && gap < nearest && gap < abs(to - a.x) + 16) {
            nearest = gap;
            blocker = f;
          }
        }
        if (blocker) {
          const space = (to - blocker.x) * dir - blocker.w * 0.5;
          const crowded =
            paired &&
            ((dir > 0 && rear) || (dir < 0 && !rear)) &&
            abs(party[rear ? 1 : 0].x - a.x) < 53 &&
            !party[rear ? 1 : 0].flight;
          if (space < 45 || crowded) to = blocker.x - dir * (blocker.w * 0.5 + 26);
          else if (nearest < 48) {
            const end = blocker.x + dir * (blocker.w * 0.5 + 46);
            a.flight = { start: a.x, end, from: a.y, landing: ground(end), height: min(122, blocker.h + 25) };
          }
        }
      }

      if (paired && !a.flight) {
        // Leave the companion ahead a clear landing and a visible silhouette.
        if (rear && to > a.x) to = min(to, party[1].x - 44);
        if (!rear && to < a.x) to = max(to, party[0].x + 44);
      }
      // Keep the cycle planted to distance, including the run-in and braking.
      const dx = (a.flight?.end ?? to) - a.x;
      const speed = guide ? 291 : 304;
      const velocity = a.flight ? sign(dx) * speed : sign(dx) * min(speed, max(0, abs(dx) - 2) * 9);
      a.vx = approach(a.vx, velocity, dt * 2100);
      const stride = sign(a.vx) * min(abs(dx), abs(a.vx) * dt);
      a.x += stride;
      a.walk = abs(a.vx) > 24;
      if (a.walk) {
        a.pace += abs(stride) / 16;
        if (abs(a.vx) > 48) a.dir = sign(a.vx);
      } else if (guide && abs(p.x - a.x) > 38) a.dir = sign(p.x - a.x);
      if (a.flight) {
        const { start, end, from, landing, height } = a.flight;
        const k = (a.x - start) / (end - start);
        a.y = from + (landing - from) * k - 4 * k * (1 - k) * height;
        if (abs(a.x - end) < 0.01) a.flight = null;
      } else {
        // Step up before the leading foot reaches a lip. Drop under gravity
        // on the far side, with no idle oscillation in the feet.
        const floor = ground(a.x),
          ahead = a.walk ? ground(a.x + a.dir * 14) : floor;
        const y = min(floor, ahead);
        if (a.y >= y) {
          a.y = max(y, a.y - 480 * dt);
          a.vy = 0;
        } else {
          a.vy += 2000 * dt;
          a.y = min(y, a.y + a.vy * dt);
        }
      }
      a.wave =
        !a.walk && (herder ? blocked : guide ? abs(a.x - p.x) < 164 : room.id === 0 || p.action === 'won');
    }
  }

  function paint(c, t, left, right) {
    for (const a of party) {
      if (a.x < left - 36 || a.x > right + 36) continue;
      const floor = ground(a.x);
      c.save();
      c.fillStyle = '#09091776';
      c.beginPath();
      c.ellipse(round(a.x), floor, max(4, 12 - 0.055 * (floor - a.y)), 3, 0, 0, Math.PI * 2);
      c.fill();
      if (room.zone >= 2) c.globalAlpha = 0.85;
      const running = a.walk || a.flight;
      const frame = a.flight ? 1 : running ? Math.floor(a.pace) % 6 : a.wave ? 2 : 0;
      friend(c, running ? strides : sheet, a.name, frame, a.x, a.y, a.dir);
      c.restore();
    }
  }
  return { tick, paint };
}
