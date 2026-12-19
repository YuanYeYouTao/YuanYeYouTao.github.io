import { step } from './gait.mjs';
import { sovereign, mark, armorPlate, greaves, revealTime, staggerTime } from './regalia.mjs';
import { encounter } from './encounters.mjs';
import { omens, signatures, spells, warning } from './omens.mjs';

// A short callout occupies the objective line only while a tactic applies.
export function bossCue(m, en) {
  if (!m?.hp || m.state === 'idle') return '';
  const exposed = m.state === 'tell' && m.core;
  const seconds = Math.ceil(m.breach);
  if (m.role === 'warden' && seconds)
    return en ? 'White fire · ' + seconds + 's' : '白火破盾 · ' + seconds + ' 秒';
  if (m.role === 'gale' && seconds)
    return en ? 'Locks broken · ' + seconds + 's' : '三锁同破 · ' + seconds + ' 秒';
  if (m.role === 'captain' && seconds) return en ? 'Strike the bow!' : '船首白光 · 斩！';
  if (m.state === 'stagger') return en ? 'Staggered · Strike!' : '失衡 · 追击！';
  if (m.role === 'avalanche' && m.valves) return en ? 'Ice bolts · ' + m.valves : '背部冰栓 · ' + m.valves;
  if (m.role === 'whistler' && m.state === 'recover') return en ? 'Ice · Hit the core!' : 'Ice · 斩青灯！';
  if (!exposed) return '';
  switch (m.role) {
    case 'wick':
      return en ? 'Sever silk · ' + m.core : '斩断银丝 · ' + m.core;
    case 'whistler':
      return en ? 'Cut the echoes · ' + m.core : '斩破回声 · ' + m.core;
    case 'gale':
      return en ? 'Sever locks · ' + m.core : '同斩铁锁 · ' + m.core;
    default:
      return en ? 'Interrupt · ' + m.core : '打断蓄力 · ' + m.core;
  }
}

// The opportunities reward timing, aim and positioning; plain attacks
// still do full damage even after the windows close.
function bossHit(m, dmg, source) {
  const open = m.state === 'tell' && m.core;
  const high = source?.blade && source.y < m.y - m.h * 0.45;
  const behind = source?.blade && (source.x - m.x) * m.dir < 0;
  let bonus = 0;
  switch (m.role) {
    case 'wick':
      if (high || (open && source?.blade)) bonus = 0.28;
      break;
    case 'whistler':
      if (m.state === 'recover' || behind) bonus = 0.32;
      break;
    case 'warden':
    case 'gale':
      if (m.breach) bonus = 0.14;
      break;
    case 'avalanche':
      if (m.valves && (behind || high || (open && source?.blade))) {
        m.valves--;
        bonus = 0.45;
      } else if (!m.valves) bonus = 0.1;
      break;
    case 'captain':
      if (m.breach && source && (source.x - m.x) * m.dir >= 0) bonus = 0.55;
      break;
  }
  return Math.round(dmg * (1 + Math.max(m.state === 'stagger' ? 0.4 : 0, bonus)));
}

// HI-TIME / Tomo field sprites. Physics and animation use the same seconds clock.
export function creatures(art, ground, fx, room, ledges = []) {
  const list = encounter(room, ground, ledges);
  const magic = omens(ground, art.gear);
  const arc = (p) => 4 * p * (1 - p);
  const clamp = (x) => Math.max(0, Math.min(1, x));

  function start(m, state) {
    if (m.role === 'warden' && state === 'reveal' && m.phase === 1) m.breach = 10;
    // Two cuts release the outer locks. Diana and Ice break the others
    // on that same beat, without resetting an already-running countdown.
    if (m.role === 'gale' && state === 'stagger' && !m.breach) m.breach = 10;
    if (m.role === 'captain' && (state === 'recover' || state === 'stagger')) m.breach = 0.5;
    m.state = state;
    m.age = 0;
  }
  // A committed heavy swing takes damage without flinching. The player
  // can interrupt a guard with ice, or roll behind it and punish recovery.
  function braced(m) {
    return (
      (m.state === 'tell' || m.state === 'strike') &&
      (m.elite ||
        m.kind === 'honekonbou' ||
        m.kind === 'dorako' ||
        m.role === 'knight' ||
        m.kind === 'heisi' ||
        m.kind === 'iwao' ||
        m.move === 'rush' ||
        m.move === 'dive')
    );
  }
  function hurt(m, dmg, dir, frost, source) {
    if (!m.hp) return false;
    if (m.boss) dmg = bossHit(m, dmg, source);
    m.hp = Math.max(0, m.hp - dmg);
    m.flash = 0.105;
    if (!m.hp) {
      m.ice = 0;
      m.kick = dir * 85;
      start(m, 'down');
    } else if (m.boss) {
      if (m.state === 'idle') start(m, 'reveal');
      else if (m.state === 'tell' && m.core && source?.blade) {
        // One cut already clears a real path through the spell. A
        // second cut cancels the remaining cast and knocks the boss down.
        if (m.role === 'wick') m.aim.shift();
        if (m.role === 'whistler')
          m.aim = m.aim.filter((h) => h.speed * (Math.sign(source.x - m.x) || m.dir) > 0);
        if (--m.core === 0) {
          m.aim = null;
          m.ice = 0;
          start(m, 'stagger');
        }
      } else if (frost && m.state !== 'stagger') m.ice = 0.18;
    } else if (frost || (!braced(m) && !m.ice)) {
      m.ice = frost ? (m.elite ? 0.55 : 0.85) : 0;
      m.kick = dir * (m.elite ? 43 : source?.heavy ? 172 : 78);
      m.launch = source?.launch && !m.elite && !m.post && !m.rooted && !m.flying ? -345 : 0;
      m.hop = 0;
      start(m, 'stun');
    }
    const y = m.y - m.h * 0.62;
    // A ground slash connects low on a tall enemy. Keep the damage number above the sparks.
    const x = source ? m.x + Math.max(-m.w * 0.4, Math.min(m.w * 0.4, source.x - m.x)) : m.x;
    const point = source ? Math.min(m.y - m.h * 0.21, Math.max(m.y - m.h * 0.92, source.y)) : y;
    fx(frost ? 'cold' : 'hit', x, point, dmg, Math.min(point, y), source);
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
    const edge = m.post?.x ?? 0;
    const far = edge + (m.post?.w ?? room.width);
    return Math.max(edge + m.w / 2, Math.min(far - m.w / 2, x));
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
      m.kind === 'goki' ? 42 + 29 * Math.cos(m.clock * 7) : m.flying ? 53 : m.floats ? 37 : m.elite ? 44 : 31;
    const delta = Math.min(left, speed * dt);
    m.x = limit(m, m.x + m.dir * delta);
    m.walked += delta;
  }

  function commit(m, move, distance, x, shelf) {
    m.move = move;
    m.turn++;
    m.from = m.x;
    m.casting = !!spells[move];
    m.core = signatures[move] ? 2 : 0;
    m.aim = m.casting ? spells[move](m, x) : [];
    // Sky attacks lock to the player's footing during the tell. A jump
    // after that still clears a low swing or a ground wave.
    if (shelf) {
      for (const h of m.aim) {
        if (!h.speed && h.kind !== 'stone' && h.kind !== 'sea' && h.x >= shelf.x && h.x <= shelf.x + shelf.w)
          h.floor = shelf.y;
      }
    }
    const leap =
      m.flying ||
      m.floats ||
      m.elite ||
      move === 'vault' ||
      m.kind === 'goki' ||
      m.kind === 'tokage' ||
      m.kind === 'hebi';
    m.peak = shelf && !m.post && !m.casting && leap ? Math.max(m.h + 6, shelf.y + 10) : 0;
    m.charge = move === 'rush' || move === 'smash';
    const heavy = m.armed;
    const lunge = move === 'rush' || move === 'vault';
    m.delay =
      (m.casting ? 0.73 : m.charge ? 0.57 : move === 'vault' ? 0.5 : 0.44) +
      (m.boss ? 0.08 : 0) -
      (m.phase - 1) * 0.052;
    m.strike = m.casting ? 0.27 : move === 'dive' ? 0.49 : heavy ? 0.31 : 0.38;
    if (m.core) {
      m.delay = 1.16 - (m.phase - 1) * 0.11;
      m.strike = 0.56;
    }
    if (m.peak) {
      m.delay = Math.max(m.delay, 0.61);
      m.strike = 0.57;
    }
    m.rise = move === 'vault' ? 65 : move === 'rush' ? 6 : m.lift;
    m.edge = m.w * 0.5 + (heavy ? m.h * 0.31 : 0);
    const stop = heavy ? m.w * 0.8 : m.w * 0.3;
    const advance = Math.min(m.travel + (lunge ? 61 : 0), Math.max(0, distance - stop));
    m.to = m.casting ? m.x : limit(m, m.x + m.dir * advance);
    m.connected = false;
    start(m, 'tell');
    fx('tell', m.x, m.y - m.h, m.delay);
  }

  function nextAttack(m) {
    const script = m.scripts[m.phase - 1];
    return script[m.turn % script.length];
  }

  function update(dt, player) {
    magic.update(dt, player);
    const shelf = player.onFloor && player.platform;
    for (const m of list) {
      m.flash = Math.max(0, m.flash - dt);
      if (m.breach) m.breach = Math.max(0, m.breach - dt);
      if (m.ice > 0) {
        m.ice = Math.max(0, m.ice - dt);
        continue;
      }
      m.age += dt;
      m.clock += dt;
      const dx = player.x - m.x,
        distance = Math.abs(dx);
      const spirit = m.floats || m.flying,
        spider = m.kind === 'goki',
        armed = m.armed;
      const hover = m.flying ? 61 + 10 * Math.sin(m.clock * 5.2) : spirit ? 24 + 5 * Math.sin(m.clock * 3) : 0;
      if (m.state === 'down') continue;
      if (m.state === 'reveal' || m.state === 'stagger') {
        const broken = m.state === 'stagger';
        m.y = ground(m.x) - (broken ? 0 : hover);
        if (!broken && m.phase > 1) {
          const turn = smooth(clamp((m.age - 0.19) / (revealTime - 0.19)));
          m.x = limit(m, m.from + (m.to - m.from) * turn);
          m.y =
            ground(m.from) * (1 - turn) +
            ground(m.to) * turn -
            hover -
            (m.role === 'captain' ? 24 : 56) * arc(turn);
        }
        if (m.age >= (broken ? staggerTime : revealTime)) start(m, 'hunt');
        continue;
      }
      if (m.state === 'stun') {
        m.x = limit(m, m.x + m.kick * dt);
        m.kick *= Math.exp(-9 * dt);
        const floor = (m.post?.y ?? ground(m.x)) - hover;
        m.y = Math.min(floor, m.y + ((m.launch || 200) + m.age * 1980) * dt);
        if (m.y === floor && m.age > (m.elite ? 0.14 : 0.23)) start(m, 'hunt');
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
        start(m, m.boss ? 'reveal' : 'hunt');
      } else if (m.state === 'hunt' && !m.elite && fromHome > m.notice + m.roam + 65) {
        m.dir = Math.sign(m.home - m.x) || m.dir;
        m.charge = false;
        start(m, 'idle');
      }
      if (m.state === 'idle') {
        if (m.boss) continue;
        patrol(m, dt);
        if (m.hop) continue;
      } else if (m.state === 'hunt') {
        m.dir = Math.sign(dx) || m.dir;
        // Break contact as the pattern changes. In a corner the boss
        // crosses over the player instead of leaping against a wall.
        if (m.boss && m.phase < m.scripts.length && m.hp <= m.maxHp / 2 ** m.phase) {
          m.phase++;
          m.turn = 0;
          m.from = m.x;
          m.to = limit(m, m.x - m.dir * Math.max(0, 224 - distance));
          if (Math.abs(m.to - player.x) < 136) m.to = limit(m, player.x + m.dir * 211);
          start(m, 'reveal');
          continue;
        }
        // A lookout can defend its own shelf. If the player takes the
        // road below, give up the post and jump down without dealing damage.
        if (m.post && (player.y > m.post.y + 28 || (player.onFloor && shelf !== m.post))) {
          m.post = null;
          m.from = m.x;
          m.takeoff = m.y;
          m.to = limit(m, m.x + m.dir * Math.min(70, distance * 0.65));
          start(m, 'drop');
          continue;
        }
        // Fight with a short swing on the perch. Waves belong on the road.
        const move = m.post ? (m.armed ? 'cut' : 'bite') : nextAttack(m);
        const reach = signatures[move]
          ? 218
          : spells[move]
            ? 239
            : m.reach + (move === 'rush' || move === 'vault' ? 53 : 0);
        if (distance <= reach) {
          commit(m, move, distance, player.x, shelf);
        } else if (m.hops) {
          hop(m, dt, m.x + m.dir * Math.min(46, distance - 34), 18);
          continue;
        } else {
          const pace = m.flying
            ? 139
            : m.kind === 'dorako' || m.kind === 'hebi' || m.kind === 'tokage'
              ? 105
              : m.kind === 'woodwarm' || m.kind === 'iwao'
                ? 39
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
      } else if (m.state === 'drop') {
        const t = clamp(m.age / 0.47);
        m.x = limit(m, m.from + (m.to - m.from) * t);
        m.y = Math.min(ground(m.x), m.takeoff + (ground(m.to) - m.takeoff) * t * t - 14 * arc(t));
        if (t === 1) start(m, 'hunt');
        continue;
      } else if (m.state === 'tell') {
        // The spider compresses backwards. The lunge still aims where the
        // warning started, even if the player has crossed to the far side.
        if (spider && !m.casting) m.x = limit(m, m.from - m.dir * 11 * smooth(clamp(m.age / m.delay)));
        if (m.age >= m.delay) {
          m.core = 0;
          m.from = m.x;
          start(m, 'strike');
          if (m.casting) magic.release(m);
          fx('danger', m.x, m.y - m.h * 0.48, m.damage);
        }
      } else if (m.state === 'recover') {
        if (spirit) {
          // The dive ends low. Leave time for a grounded slash before
          // regaining altitude; a winged retreat can cross over Yuki.
          const landed = m.flying && !m.casting;
          const retreat = smooth(clamp((m.age - (landed ? 0.3 : 0.12)) / (landed ? 0.46 : 0.64)));
          m.x = limit(m, m.from + (m.to - m.from) * retreat);
          const altitude = landed ? 19 + (hover - 19) * retreat : hover;
          m.y = ground(m.from) * (1 - retreat) + ground(m.to) * retreat - altitude - 16 * arc(retreat);
          if (m.age < 0.8) continue;
        }
        if (m.age > (m.elite ? 0.58 - (m.phase - 1) * 0.085 : 0.76)) start(m, 'hunt');
      }
      if (m.state === 'strike' && m.casting) {
        if (m.age >= m.strike) {
          m.to = m.from = m.x;
          start(m, 'recover');
        }
      } else if (m.state === 'strike') {
        const p = clamp(m.age / m.strike);
        const travel = spider ? 1 - (1 - p) ** 3 : armed || spirit || m.peak ? 1 - (1 - p) ** 2 : p;
        m.x = limit(m, m.from + (m.to - m.from) * travel);
        if (m.peak) {
          const floor =
            ground(m.from) * (1 - travel) + ground(m.to) * travel - (m.flying && p > 0.5 ? 19 : hover);
          m.y = floor + (m.peak - floor) * arc(p);
        } else if (m.post) {
          m.y = m.post.y - m.rise * arc(p);
        } else
          m.y =
            Math.min(ground(m.x), ground(m.from) * (1 - travel) + ground(m.to) * travel - m.rise * arc(p)) -
            (m.flying && p > 0.5 ? 19 : hover) * (1 - arc(p));
        const ahead = (player.x - m.x) * m.dir;
        const width = (m.w + player.w) / 2;
        if (
          !m.connected &&
          p > (m.elite ? 0.35 : 0.1) &&
          p < 0.9 &&
          ahead >= -width / 2 &&
          ahead <= m.edge + player.w / 2 &&
          // The blade sweeps low. Its wielder's head is not part of the attack.
          player.y > m.y - m.h * (armed ? 0.38 : spirit ? 0.48 : 0.71) &&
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
            if (m.flying && Math.abs(m.x - m.to) < 40) m.to = limit(m, m.x + m.dir * 95);
          }
          start(m, 'recover');
        }
      } else {
        m.y = Math.min((m.post?.y ?? ground(m.x)) - hover, m.y + dt * 230);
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
      if (m.state === 'tell') warning(c, m, ground, art.gear);
      // Keep shadows, telegraphs, wings and the captain's blade in view. AI still runs offscreen.
      const reach = m.h + m.w + 24;
      if (m.x + reach < left || m.x - reach > right) continue;
      const dead = !m.hp,
        fade = dead ? clamp(m.age / 0.36) : 0;
      if (fade === 1) continue;
      const slim = m.hops && m.kind !== 'rats',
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
      const y = Math.round(m.y - (m.armed ? Math.abs(stride) * 2 : 0) - 10 * arc(fade));
      const x = Math.round(m.x + Math.sign(m.kick) * 16 * fade);
      const groundY = m.post?.y ?? ground(m.x);
      c.save();
      c.fillStyle = '#070512';
      c.globalAlpha = 0.55 * (1 - fade) * Math.max(0.2, 1 - (groundY - m.y) / 72);
      c.beginPath();
      c.ellipse(m.x, groundY, m.w * 0.57, Math.sqrt(m.h) * 0.61, 0, 0, Math.PI * 2);
      c.fill();
      c.translate(x, y);
      c.scale(-m.dir, 1);
      c.globalAlpha = (1 - fade) * (spirit ? 0.85 : 1);
      if (m.boss) {
        sovereign(c, m, art, seconds, wind, swing, fade);
        c.restore();
        continue;
      }
      c.save();
      c.rotate(
        wind * (m.charge ? 0.21 : 0.12) - arc(swing) * (bones ? 0.26 : 0.12) + stride * 0.035 + fade * 0.36
      );
      c.scale(1 / Math.sqrt(stretch), stretch);
      const pose = bones && (alert || (strike && swing < 0.35)) ? 'hone2' : m.kind;
      const patrol = m.role === 'levy' || m.role === 'bow' || m.role === 'vanguard';
      const image = patrol ? greaves(art[pose], pose === 'hone2') : art[pose];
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
      // These original cels face the other way. Mirror the idle, gait
      // and hit silhouettes together; the combat direction stays unchanged.
      if (m.kind === 'demonsan' || m.kind === 'darkp' || m.kind === 'heisi') c.scale(-1, 1);
      const walking = running && step(image, m.kind, m.walked, m.h);
      if (walking) {
        const scale = m.h / image.height;
        c.drawImage(walking, -w / 2 - 24 * scale, -m.h - 5 * scale, w + 48 * scale, m.h + 10 * scale);
      } else if (m.flying && !dead && !m.ice && !m.flash) {
        // The shoulder joints stay on the diving body. Pull the wings in on
        // a dive, then beat back into the air beyond the ground patrol.
        const flap = 0.24 * Math.sin(m.clock * 14) - 0.48 * arc(swing);
        c.save();
        c.translate(-w / 2, -m.h);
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
      if (patrol) armorPlate(c, art, m, pose === 'hone2', wind);
      if (m.flash || m.ice) {
        c.globalAlpha *= m.flash ? (0.9 * m.flash) / 0.105 : 0.53;
        c.drawImage(tint(pose, !m.flash), ...box);
      }
      c.restore();
      if (m.armed && strike && !m.casting) {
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
      if (m.elite && !dead) mark(c, m, seconds);
      const bar = m.elite ? m.w + 36 : m.w - 4;
      if (!dead && (m.hp < m.maxHp || (m.elite && m.state !== 'idle'))) {
        c.globalAlpha = 0.9;
        c.fillStyle = '#181019';
        c.fillRect(-bar / 2 - 1, -m.h - 9, bar + 2, 4);
        c.fillStyle = m.ice ? '#80e9ff' : m.phase > 1 ? '#ff7945' : m.elite ? '#ffc568' : '#f68d75';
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
    magic.paint(c, seconds, left, right);
  }
  // Objectives can end before the room is clear. Retire the fallen and
  // their spells without giving a live patrol another hit after victory.
  function fade(dt) {
    for (const m of list) if (!m.hp) m.age += dt;
    magic.clear();
  }
  return { list, update, hurt, paint, fade };
}
