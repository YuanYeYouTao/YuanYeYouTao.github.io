// Keep each contact on the side where it started. A direction can drift
// vertically, while the action thumb can roll across the gaps between keys.
export function controls(press, playing) {
  const pad = document.getElementById('pad');
  const dirs = document.getElementById('dirs');
  const skills = document.getElementById('skills');
  const buttons = new Map(Array.from(pad.querySelectorAll('button'), (b) => [b.dataset.key, b]));
  const swap = document.getElementById('swap');
  const layoutKey = 'meadow:swap';
  try {
    swap.checked = localStorage.getItem(layoutKey) === 'true';
  } catch {}
  skills.classList.toggle('swapped', swap.checked);
  swap.onchange = () => {
    skills.classList.toggle('swapped', swap.checked);
    try {
      localStorage.setItem(layoutKey, String(swap.checked));
    } catch {}
  };

  const contacts = new Map();
  const jumps = new Map();
  const held = new Set();

  function release(id) {
    const old = contacts.get(id);
    contacts.delete(id);
    jumps.delete(id);
    if (!old) return;
    for (const code of contacts.values()) if (code === old) return;
    held.delete(old);
    buttons.get(old)?.classList.remove('active');
  }
  function down(id, code) {
    if (contacts.get(id) === code) return;
    release(id);
    contacts.set(id, code);
    if (!code) return;
    held.add(code);
    if (typeof id === 'number') buttons.get(code).classList.add('active');
    press(code);
  }
  function clear() {
    for (const id of contacts.keys()) release(id);
  }

  function steer(id, x) {
    const rect = dirs.getBoundingClientRect();
    const dx = x - rect.left - rect.width / 2;
    down(id, Math.abs(dx) < rect.width * 0.045 ? null : dx < 0 ? 'KeyA' : 'KeyD');
  }

  pad.addEventListener('pointerdown', (e) => {
    const button = e.target.closest('button');
    if (!button || !playing()) return;
    e.preventDefault();
    button.parentElement.setPointerCapture(e.pointerId);
    if (button.parentElement === dirs) steer(e.pointerId, e.clientX);
    else {
      down(e.pointerId, button.dataset.key);
      if (button.dataset.key === 'Space') jumps.set(e.pointerId, e.clientY);
    }
  });
  pad.addEventListener('pointermove', (e) => {
    const { pointerId: id, clientX: x, clientY: y } = e;
    if (!contacts.has(id)) return;
    if (e.target === dirs) {
      steer(id, x);
    } else if (e.target === skills && e.pointerType !== 'mouse') {
      const button = document.elementFromPoint(x, y)?.closest('#skills button');
      // Spending full SP always requires a deliberate press.
      if (jumps.has(id) && y - jumps.get(id) > 24 && (!button || button.dataset.key === 'Space')) {
        release(id);
        press('KeyS');
        return;
      }
      if (button) {
        if (button.dataset.key !== 'KeyI') down(id, button.dataset.key);
      } else {
        const area = skills.getBoundingClientRect();
        if (x < area.left || x > area.right || y < area.top || y > area.bottom) down(id, null);
      }
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(type, (e) => release(e.pointerId));

  const alias = {
    ArrowRight: 'KeyD',
    ArrowLeft: 'KeyA',
    ArrowDown: 'KeyS',
    ShiftLeft: 'KeyL',
    ShiftRight: 'KeyL',
    Escape: 'KeyP',
  };
  addEventListener('keydown', (e) => {
    if (e.target === swap && e.code === 'Space') return;
    if (e.target.id === 'music-level' && e.code.startsWith('Arrow')) return;
    const code = alias[e.code] || e.code;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (code === 'KeyW' || code === 'ArrowUp') {
      if (playing()) down(e.code, code);
      e.preventDefault();
      return;
    }
    if (
      !buttons.has(code) &&
      !/^Digit[1-4]$/.test(code) &&
      !['KeyH', 'KeyB', 'KeyP', 'KeyR', 'KeyM', 'KeyF', 'KeyS', 'KeyE', 'KeyQ', 'KeyU'].includes(code)
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    if (!buttons.has(code)) press(code);
    else if (playing()) down(e.code, code);
  });
  addEventListener('keyup', (e) => release(e.code));
  return { held, clear };
}
