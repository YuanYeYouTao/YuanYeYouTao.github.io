import { step } from './gait.mjs';
// HI-TIME / Tomo field sprites. Physics and animation use the same seconds clock.
export function creatures(art, ground, fx) {
  const roster = [
    // art       home   w   h   HP  notice reach windup strike travel lift damage patrol XP
    ['slim', 340, 51, 45, 64, 148, 64, 0.52, 0.39, 55, 17, 7, -26, 15],
    ['slim', 465, 43, 38, 68, 162, 74, 0.47, 0.42, 64, 21, 8, 35, 15],
    ['goki', 735, 78, 76, 120, 186, 99, 0.42, 0.32, 86, 27, 11, -55, 24],
    ['demondog', 866, 54, 81, 103, 269, 154, 0.57, 0.48, 146, 6, 12, -69, 26],
    ['hone', 1080, 46, 114, 162, 210, 69, 0.53, 0.26, 29, 5, 14, 41, 35],
    ['slimred', 1190, 53, 68, 88, 230, 110, 0.43, 0.37, 92, 31, 9, -39, 22],
    ['dorako', 1360, 65, 105, 151, 226, 123, 0.49, 0.36, 114, 19, 15, -43, 40],
    ['goki', 1500, 70, 70, 130, 239, 104, 0.51, 0.34, 94, 27, 12, 39, 27],
    ['demondog', 1650, 59, 88, 119, 306, 176, 0.49, 0.53, 159, 8, 13, -71, 28],
    ['rei', 1840, 57, 111, 152, 228, 127, 0.58, 0.46, 117, 3, 12, -38, 35],
    ['honekonbou', 2010, 66, 126, 218, 238, 92, 0.56, 0.35, 62, 12, 16, -29, 48],
    ['hone', 2150, 71, 174, 480, 290, 88, 0.46, 0.29, 38, 7, 18, -47, 70, true],
  ];
  const arc = (p) => 4 * p * (1 - p);
  const clamp = (x) => Math.max(0, Math.min(1, x));

  const list = roster.map(
    (
      [kind, x, w, h, hp, notice, reach, windup, strike, travel, lift, damage, patrol, reward, elite = false],
      i
    ) => ({
      kind,
      x,
      w,
      h,
      hp,
      maxHp: hp,
      notice,
      reach,
      windup,
      strike,
      travel,
      lift,
      damage,
      elite,
      reward,
      flying: kind === 'demondog',
      hops: kind === 'slim' || kind === 'slimred',
      home: x,
      roam: Math.abs(patrol),
      wait: i * 0.058,
      y: ground(x) - (kind === 'demondog' ? 61 : kind === 'rei' ? 24 : 0),
      dir: Math.sign(patrol),
      state: 'idle',
      age: 0,
      clock: i,
      walked: 0,
      flash: 0,
      ice: 0,
      kick: 0,
      hop: 0,
    })
  );
  function start(m, state) {
    m.state = state;
    m.age = 0;
  }
  function braced(m) {
    if (m.kind === 'dorako') return m.state === 'strike';
    return (m.elite || m.kind === 'honekonbou') && (m.state === 'tell' || m.state === 'strike');
  }
  function hurt(m, dmg, dir, frost, source) {
    if (!m.hp) return false;
    m.hp = Math.max(0, m.hp - dmg);
    m.flash = 0.105;
    // A normal hit still deals full damage. Only frost or death can cancel
    // the captain's committed swing; the recovery is vulnerable again.
    if (!braced(m) || frost || !m.hp) {
      m.ice = m.hp && frost ? (m.elite ? 0.66 : 1.0) : 0;
      m.kick = dir * (m.elite ? 43 : 85);
      m.hop = 0;
      start(m, m.hp ? 'stun' : 'down');
    }
    const y = m.y - m.h * 0.62;
    // A ground slash connects low on a tall enemy. Keep the damage number above the sparks.
    const x = source ? m.x + Math.max(-m.w * 0.4, Math.min(m.w * 0.4, source.x - m.x)) : m.x;
    const point = source ? Math.min(m.y - m.h * 0.21, Math.max(m.y - m.h * 0.92, source.y)) : y;
    fx(frost ? 'cold' : 'hit', x, point, dmg, Math.min(point, y));
    if (!m.hp) fx('down', m.x, y, m.reward);
    return true;
  }
  // Stop at the world edge or the next living body. Do this during a
  // lunge too: another creature can have moved since the warning.
  function limit(m, x) {
    for (const other of list) {
      if (other === m || !other.hp || m.flying !== other.flying) continue;
      const gap = (m.w + other.w) / 2;
      if (other.x > m.x) x = Math.min(x, other.x - gap);
      else x = Math.max(x, other.x + gap);
    }
    return Math.max(m.w / 2, Math.min(2300 - m.w / 2, x));
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  function hop(m, dt, to, height) {
    if (!m.hop) {
      m.from = m.x;
      m.to = limit(m, to);
      m.jump = height;
    }
    m.hop = Math.min(1, m.hop + dt / 0.47);
    const p = clamp(m.hop / 0.78);
    m.x = limit(m, m.from + (m.to - m.from) * p);
    m.y = Math.min(ground(m.x), ground(m.from) * (1 - p) + ground(m.to) * p - m.jump * arc(p));
    if (m.hop === 1) m.hop = 0;
  }

  // Patrol between two local waypoints. The bounding box travels along
  // with the sprite, including the small hops before a slime notices Yuki.
  function patrol(m, dt) {
    if (m.wait > 0) {
      m.wait = Math.max(0, m.wait - dt);
      return;
    }
    const left = (m.home - m.x) * m.dir + m.roam;
    // Another patrol may meet us before our waypoint. Turn at the
    // obstruction instead of both waiting for the other to move first.
    if (left < 0.01 || limit(m, m.x + m.dir) === m.x) {
      m.dir *= -1;
      m.wait = m.kind === 'goki' ? 0.24 : 0.42;
      return;
    }
    if (m.hops) {
      hop(m, dt, m.x + m.dir * Math.min(left, 29), 10);
      return;
    }
    const speed =
      m.kind === 'goki'
        ? 42 + 29 * Math.cos(m.clock * 7)
        : m.flying
          ? 53
          : m.kind === 'rei'
            ? 37
            : m.elite
              ? 44
              : 31;
    const delta = Math.min(left, speed * dt);
    m.x = limit(m, m.x + m.dir * delta);
    m.walked += delta;
  }

  function commit(m, distance) {
    m.from = m.x;
    m.delay = m.windup + (m.charge ? 0.16 : 0);
    const stop = m.w * (m.kind === 'hone' || m.kind === 'honekonbou' ? (m.charge ? 0.7 : 0.9) : 0.32);
    const advance = Math.min(m.travel + (m.charge ? 33 : 0), Math.max(0, distance - stop));
    m.to = limit(m, m.x + m.dir * advance);
    m.connected = false;
    start(m, 'tell');
    fx('tell', m.x, m.y - m.h, m.delay);
  }

  function update(dt, player) {
    for (const m of list) {
      m.flash = Math.max(0, m.flash - dt);
      if (m.ice > 0) {
        m.ice = Math.max(0, m.ice - dt);
        continue;
      }
      m.age += dt;
      m.clock += dt;
      const dx = player.x - m.x,
        distance = Math.abs(dx);
      const spirit = m.kind === 'rei' || m.flying,
        spider = m.kind === 'goki',
        bones = m.kind === 'hone' || m.kind === 'honekonbou';
      const hover = m.flying ? 61 + 10 * Math.sin(m.clock * 5.2) : spirit ? 24 + 5 * Math.sin(m.clock * 3) : 0;
      if (m.state === 'down') continue;
      if (m.state === 'stun') {
        m.x = limit(m, m.x + m.kick * dt);
        m.kick *= Math.exp(-9 * dt);
        m.y = Math.min(ground(m.x) - hover, m.y + 200 * dt);
        if (m.age > (m.elite ? 0.14 : 0.23)) start(m, 'hunt');
        continue;
      }
      // Finish the current hop without changing its destination midair.
      if (m.hop) {
        hop(m, dt);
        continue;
      }
      const fromHome = Math.abs(player.x - m.home);
      if (m.state === 'idle' && distance <= m.notice && fromHome <= m.notice) {
        m.wait = 0;
        start(m, 'hunt');
      } else if (m.state === 'hunt' && fromHome > m.notice + m.roam + 22) {
        m.dir = Math.sign(m.home - m.x) || m.dir;
        m.charge = false;
        start(m, 'idle');
      }
      if (m.state === 'idle') {
        patrol(m, dt);
        if (m.hop) continue;
      } else if (m.state === 'hunt') {
        m.dir = Math.sign(dx) || m.dir;
        if (distance <= m.reach + (m.charge ? 33 : 0)) {
          commit(m, distance);
        } else if (m.hops) {
          hop(m, dt, m.x + m.dir * Math.min(46, distance - 34), 18);
          continue;
        } else {
          const pace = m.flying
            ? 139
            : m.kind === 'dorako'
              ? 105
              : spider
                ? 95 + 43 * Math.cos(m.age * 13)
                : spirit
                  ? 88
                  : m.elite
                    ? 100 + 22 * Math.sin(m.age * 8)
                    : 66;
          m.x = limit(m, m.x + m.dir * pace * dt);
          m.walked += pace * dt;
        }
      } else if (m.state === 'tell') {
        // The spider compresses backwards. The lunge still aims where the
        // warning started, even if the player has crossed to the far side.
        if (spider) m.x = limit(m, m.from - m.dir * 11 * smooth(clamp(m.age / m.delay)));
        if (m.age >= m.delay) {
          m.from = m.x;
          start(m, 'strike');
          fx('danger', m.x, m.y - m.h * 0.48, m.damage);
        }
      } else if (m.state === 'recover') {
        if (spirit) {
          const retreat = smooth(clamp((m.age - 0.12) / 0.64));
          m.x = limit(m, m.from + (m.to - m.from) * retreat);
          m.y = ground(m.from) * (1 - retreat) + ground(m.to) * retreat - hover - 16 * arc(retreat);
          if (m.age < 0.8) continue;
        }
        if (m.age > (m.elite ? (m.charge ? 0.73 : 0.57) : 0.8)) {
          if (m.elite) m.charge = !m.charge;
          start(m, 'hunt');
        }
      }
      if (m.state === 'strike') {
        const p = clamp(m.age / m.strike);
        const travel = spider ? 1 - (1 - p) ** 3 : bones || spirit ? 1 - (1 - p) ** 2 : p;
        m.x = limit(m, m.from + (m.to - m.from) * travel);
        m.y =
          Math.min(ground(m.x), ground(m.from) * (1 - travel) + ground(m.to) * travel - m.lift * arc(p)) -
          hover * (1 - arc(p));
        const ahead = (player.x - m.x) * m.dir;
        const width = (m.w + player.w) / 2;
        if (
          !m.connected &&
          p > (m.elite ? 0.35 : 0.1) &&
          p < 0.9 &&
          ahead >= -width / 2 &&
          ahead <= width + (bones ? m.h * 0.3 : 0) &&
          // The blade sweeps low. Its wielder's head is not part of the attack.
          player.y > m.y - m.h * (bones ? 0.38 : spirit ? 0.48 : 0.71) &&
          player.y - player.h < m.y
        ) {
          m.connected = true;
          player.damage(m.damage, m.x);
        }
        if (p === 1) {
          if (spirit) {
            m.from = m.x;
            m.dir = Math.sign(player.x - m.x) || m.dir;
            m.to = limit(m, m.x - m.dir * (m.flying ? 95 : 66));
          }
          start(m, 'recover');
        }
      } else {
        m.y = Math.min(ground(m.x) - hover, m.y + dt * 230);
      }
    }
  }

  // Cache one silhouette per image, independent of screen scale and camera.
  const masks = new Map();
  function tint(name, cold) {
    const image = art[name],
      key = name + cold;
    if (!masks.has(key)) {
      const mask = document.createElement('canvas');
      mask.width = image.width;
      mask.height = image.height;
      const brush = mask.getContext('2d');
      brush.drawImage(image, 0, 0);
      brush.globalCompositeOperation = 'source-in';
      brush.fillStyle = cold ? '#6ae6ff' : '#ffffff';
      brush.fillRect(0, 0, mask.width, mask.height);
      masks.set(key, mask);
    }
    return masks.get(key);
  }
  function paint(c, seconds, left, right) {
    for (const m of list) {
      // Keep shadows, telegraphs, wings and the captain's blade in view. AI still runs offscreen.
      const reach = m.h + m.w + 24;
      if (m.x + reach < left || m.x - reach > right) continue;
      const dead = !m.hp,
        fade = dead ? clamp(m.age / 0.36) : 0;
      if (fade === 1) continue;
      const slim = m.hops,
        bones = m.kind === 'hone',
        spirit = m.kind === 'rei';
      const alert = m.state === 'tell',
        strike = m.state === 'strike',
        running = m.state === 'hunt' || (m.state === 'idle' && !m.wait);
      const wind = alert ? clamp(m.age / m.delay) : 0,
        swing = strike ? clamp(m.age / m.strike) : 0;
      const landing = m.state === 'recover' ? arc(clamp(m.age / 0.18)) : 0;
      const gait = m.state === 'idle' ? 0.65 : 1;
      const stride = running ? Math.sin(m.age * gait * (bones ? 15 : 23)) : 0;
      const flight = slim ? arc(clamp(m.hop / 0.78)) + arc(swing) : 0;
      const stretch = slim
        ? 1 + 0.026 * Math.sin(m.clock * 6) + 0.1 * flight - 0.22 * wind - 0.16 * landing
        : m.kind === 'goki'
          ? 1 + 0.04 * stride - 0.24 * wind + 0.1 * arc(swing) - 0.13 * landing
          : 1 + 0.013 * Math.sin(m.clock * 4) - (m.charge ? 0.105 : 0.045) * wind - 0.035 * landing;
      const y = Math.round(m.y - (bones ? Math.abs(stride) * 2 : 0) - 10 * arc(fade));
      const x = Math.round(m.x + Math.sign(m.kick) * 16 * fade);
      const groundY = ground(m.x);
      c.save();
      c.fillStyle = '#070512';
      c.globalAlpha = 0.55 * (1 - fade) * Math.max(0.2, 1 - (groundY - m.y) / 72);
      c.beginPath();
      c.ellipse(m.x, groundY, m.w * 0.57, Math.sqrt(m.h) * 0.61, 0, 0, Math.PI * 2);
      c.fill();
      c.translate(x, y);
      c.scale(-m.dir, 1);
      c.globalAlpha = (1 - fade) * (spirit ? 0.85 : 1);
      c.save();
      c.rotate(
        wind * (m.charge ? 0.21 : 0.12) - arc(swing) * (bones ? 0.26 : 0.12) + stride * 0.035 + fade * 0.36
      );
      c.scale(1 / Math.sqrt(stretch), stretch);
      const pose = bones && (alert || (strike && swing < 0.35)) ? 'hone2' : m.kind;
      const image = art[pose];
      const w = Math.round(m.kind === 'slim' ? m.h * 1.22 : (image.width * m.h) / image.height);
      const box = m.kind === 'slim' ? [19, 10, 167, 137, -w / 2, -m.h, w, m.h] : [-w / 2, -m.h, w, m.h];
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'medium';
      c.shadowColor = m.ice
        ? '#77eafa'
        : alert
          ? '#ff8431'
          : m.elite
            ? '#ff6138'
            : spirit
              ? '#82b8f9'
              : '#130913';
      c.shadowBlur = m.ice || alert || m.elite || spirit ? 6 : 2;
      if (running && (bones || m.kind === 'goki')) {
        const pose = step(image, m.kind, m.walked, m.h),
          scale = m.h / image.height;
        c.drawImage(pose, -w / 2 - 24 * scale, -m.h - 5 * scale, pose.width * scale, pose.height * scale);
      } else if (m.flying && !dead && !m.ice && !m.flash) {
        // The shoulder joints stay on the diving body. Pull the wings in on
        // a dive, then beat back into the air beyond the ground patrol.
        const flap = 0.24 * Math.sin(m.clock * 14) - 0.48 * arc(swing);
        c.save();
        c.translate(0, -m.h);
        c.scale(w / image.width, m.h / image.height);
        for (const side of [-1, 1]) {
          c.save();
          const shoulder = side === -1 ? 78 : 147;
          c.translate(shoulder, 66);
          c.rotate(flap * side);
          c.translate(-shoulder, -66);
          const start = side === -1 ? 0 : shoulder;
          c.drawImage(image, start, 0, 78, 105, start, 0, 78, 105);
          c.restore();
        }
        c.drawImage(image, 75, 0, 76, image.height, 75, 0, 76, image.height);
        c.restore();
      } else c.drawImage(image, ...box);
      if (m.flash || m.ice) {
        c.globalAlpha *= m.flash ? (0.9 * m.flash) / 0.105 : 0.53;
        c.drawImage(tint(pose, !m.flash), ...box);
      }
      c.restore();
      if ((bones || m.kind === 'honekonbou') && strike) {
        c.save();
        const edge = m.elite ? 4.84 - 2.75 * swing : 4.41 - 2.36 * swing;
        if (m.elite) {
          // The bright cutting edge arrives with the active hit window.
          c.shadowColor = '#ff6c21';
          c.shadowBlur = 5;
          c.strokeStyle = '#ffa444';
          c.globalAlpha = arc(swing) * 0.8;
          for (let i = 0; i < 8; i++) {
            c.lineWidth = 6 - i * 0.72;
            c.beginPath();
            c.ellipse(0, -m.h * 0.405, m.h * 0.57, m.h * 0.38, 0, edge + i * 0.16, edge + (i + 1) * 0.16);
            c.stroke();
          }
        }
        c.lineWidth = 2.4;
        c.strokeStyle = '#fff4c5';
        c.globalAlpha = arc(swing) * 0.95;
        c.beginPath();
        c.ellipse(0, -m.h * 0.405, m.h * 0.59, m.h * 0.395, 0, edge, edge + 1.42);
        c.stroke();
        c.restore();
      }
      const bar = m.elite ? m.w + 36 : m.w - 4;
      if (!dead && (m.hp < m.maxHp || (m.elite && m.state !== 'idle'))) {
        c.globalAlpha = 0.9;
        c.fillStyle = '#181019';
        c.fillRect(-bar / 2 - 1, -m.h - 9, bar + 2, 4);
        c.fillStyle = m.ice ? '#80e9ff' : m.elite ? '#ffc568' : '#f68d75';
        c.fillRect(-bar / 2, -m.h - 8, Math.ceil((m.hp * bar) / m.maxHp), 2);
      }
      if (braced(m)) {
        // Golden end caps signal that sword hits won't stagger the captain.
        c.fillStyle = '#ffe9a0';
        c.shadowBlur = 3;
        c.shadowColor = '#ff7120';
        for (const side of [-1, 1]) {
          c.fillRect(side * (bar / 2 + 2) - 1, -m.h - 11, 2, 8);
          c.fillRect(side * (bar / 2 + 4) - 1, -m.h - 9, 2, 4);
        }
      }
      if (alert) {
        c.globalAlpha = 0.85 + 0.15 * Math.sin(28 * seconds);
        c.fillStyle = '#ffbf4d';
        c.shadowBlur = 4;
        c.shadowColor = '#ff743a';
        c.fillRect(-2, -m.h - 22, 4, 6);
        c.fillStyle = '#fffbb4';
        c.fillRect(-1, -m.h - 14, 2, 2);
      }
      c.restore();
    }
  }
  return { list, update, hurt, paint };
}
