// Transparent inventory miniatures. The game draws the slot and shortcut.
const sprites = new Map();
export function icon(c, name, x, y, size) {
  if (!sprites.has(name)) sprites.set(name, paint(name));
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(sprites.get(name), x - size / 2, y - size / 2, size, size);
  c.restore();
}

function paint(name) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const c = tile.getContext('2d');
  c.scale(2, 2);
  c.lineJoin = 'round';
  const grad = (x, y, u, v, ...colors) => {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  function fill(d, ink, edge, width = 1.2) {
    const p = new Path2D(d);
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(p);
    }
    c.fillStyle = ink;
    c.fill(p);
  }
  const gold = ['#fff2a6', '#e9ae45', '#a15017', '#612717'];
  const flare = (x, y, r) => {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    fill('M0 -1L.15 -.15L.8 0L.15 .14L0 1L-.15 .14L-.8 0L-.15 -.15Z', '#fffde3');
    c.restore();
  };
  if (name === 'slash') {
    c.translate(18.5, 45.5);
    c.rotate(Math.PI / 4);
    // Steel flats and two narrow bevels. A bronze collar seats the blade.
    fill(
      'M0 -59L5 -46L5 -15L6 -11L4 -7L4 0H-4V-7L-6 -11L-5 -15L-5 -46Z',
      grad(0, -51, 0, -2, '#abc8e2', '#f8ffff', '#7d9ab9', '#fff', '#6f89b5'),
      '#273343',
      2
    );
    fill(
      'M0 -57L3.4 -46L3.4 -14L4 -12L1 -4H0Z',
      grad(0, -47, 1, -5, '#7f99b5', '#44618a', '#a1bdd2', '#3b5478', '#1c2b46')
    );
    fill('M-5 -46L0 -59L-3 -45V-15L-5 -11ZM0 -56L.7 -41L0 -6L-.8 -22Z', '#fffef2');
    fill('M-1 -22L1 -27L1 -12L0 -9L-1 -12Z', '#294d70');
    fill('M-3 0H3V18H-3Z', grad(-3, 0, 3, 0, '#592325', '#d86537', '#561d24', '#291929'), '#120e19', 2);
    for (let i = 4; i < 17; i += 4) {
      c.fillStyle = '#e5ad66';
      c.fillRect(-3, i, 6, 1.2);
    }
    fill('M-5 17L0 14L5 17L4 22L0 24L-4 22Z', grad(-4, 16, 3, 22, ...gold), '#35202b');
    fill('M-1 17L2 19L0 22L-3 20Z', '#962123');
    fill(
      'M-19 -7L-15 -6Q-10 0 -5 -5L0 -9L5 -5Q10 0 15 -6L19 -7L18 -2Q13 4 5 3L0 6L-5 3Q-14 4 -18 -2Z',
      grad(0, -5, 0, 5, ...gold),
      '#301b18',
      2.3
    );
    fill('M-19 -7Q-9 2 -2 -6Q-10 5 -19 -4ZM2 -6Q10 2 19 -7L17 -3Q10 3 2 -6Z', '#ffeb9d');
    fill('M0 -8L6 -2L0 5L-6 -2Z', grad(-4, -6, 4, 2, ...gold), '#42201a');
    fill('M0 -6L3 -2L0 2L-3 -2Z', grad(-1, -5, 2, 1, '#ffb27e', '#e12625', '#57142d'), '#70261a');
    flare(-4, -37, 6);
  } else if (name === 'ice') {
    const frost = c.createRadialGradient(31, 42, 1, 31, 42, 27);
    frost.addColorStop(0, '#32d3ff98');
    frost.addColorStop(1, '#1885ff00');
    c.fillStyle = frost;
    c.fillRect(0, 0, 64, 64);
    function shard(x, y, angle, length, width) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(width / 10, length / 47);
      fill(
        'M0 -47L10 -35L9 -5L4 0L-8 -3L-10 -34Z',
        grad(-4, -46, 4, -1, '#eaffff', '#80e7ff', '#1e87eb', '#1d3379'),
        '#013877',
        1.8
      );
      fill('M0 -47L0 -30L-10 -34Z', '#d5ffff');
      fill('M0 -47L10 -35L0 -30Z', '#69d9ff');
      fill('M0 -30L10 -35L8 -6L3 0Z', grad(2, -34, 5, -1, '#2982dc', '#102b84', '#40bcff'));
      fill('M-10 -34L-7 -32L-5 -11ZM0 -47L2 -35L0 -13L-2 -31Z', '#f0ffff');
      fill('M-9 -26L0 -31L-7 -15ZM9 -24L9 -14L2 -8Z', '#9efaff94');
      fill('M-7 -3L0 -15L8 -6L4 0Z', '#65dcffab');
      c.restore();
    }
    shard(28, 54, -0.55, 44, 8);
    shard(36, 55, 0.47, 48, 8);
    shard(33, 57, -0.04, 55, 10);
    shard(25, 59, -0.88, 29, 6);
    shard(38, 60, 0.83, 28, 7);
    shard(29, 61, 0.25, 23, 6);
    flare(24, 17, 7);
    flare(50, 30, 4);
    flare(15, 48, 3);
  } else if (name === 'dash') {
    // Flight feathers curl away from the wing joint. Paint the far row first.
    for (const [x, y, path, barb] of [
      [30, 59, 'M11 48Q19 51 30 59Q15 60 11 54Z', 'M16 52L30 59L22 56Z'],
      [43, 48, 'M12 42Q21 41 43 48Q26 56 14 50Z', 'M16 47L43 48L31 50Z'],
      [53, 34, 'M12 39Q25 30 53 34Q35 45 15 46Z', 'M21 42L53 34L38 40Z'],
      [60, 18, 'M14 35Q33 18 60 18Q55 25 46 28L49 25L42 29Q33 35 15 40Z', 'M20 36Q39 27 60 18Q49 27 20 36Z'],
      [
        61,
        2,
        'M8 37Q16 24 29 18Q49 12 61 2Q61 9 50 16L51 13L46 18Q27 26 18 36Z',
        'M17 32Q39 20 61 2Q47 18 17 32Z',
      ],
    ]) {
      fill(path, grad(x, y, 12, 44, '#fff5af', '#e9b248', '#b6651f', '#62251c'), '#592815', 1.6);
      fill(barb, '#fff2aa');
    }
    fill(
      'M4 52Q3 27 25 22L44 13Q35 25 23 29L35 27Q29 34 18 38L27 37L12 53Z',
      grad(8, 26, 22, 48, ...gold),
      '#683021'
    );
    fill('M6 49Q4 29 28 21L39 16Q32 21 21 27Q9 34 6 49Z', '#fff5bb');
    fill('M5 59L5 48L13 39L20 45L16 54Z', grad(6, 43, 16, 54, ...gold), '#55251a');
    fill('M9 54L8 48L13 44L16 48L13 52Z', '#942c14');
    fill('M10 51L11 46L14 47Z', '#ffb74e');
    flare(16, 28, 5);
  } else if (name === 'jump') {
    c.save();
    c.translate(27, 32);
    c.rotate(-0.23);
    c.translate(-30, -32);
    // Folded hide, shadowed gusset, ridged toe and a brass heel buckle.
    fill(
      'M15 7Q30 12 44 6L40 26L41 31L39 39L47 43Q60 42 60 54L32 55L24 49L20 52L9 48L12 36L16 29Z',
      grad(11, 20, 44, 30, '#49201a', '#ab5028', '#74331d', '#d07c42', '#522418'),
      '#23161c',
      2.6
    );
    fill(
      'M12 35Q28 31 36 19L33 33L43 42L52 43Q60 45 59 52Q43 56 31 49L20 43L13 44Z',
      grad(37, 33, 31, 55, '#e49a4b', '#b5562a', '#60271b', '#2e151b')
    );
    fill('M13 36L30 31L19 36L27 38L16 41ZM17 26L33 22L24 26L15 30Z', '#47231e');
    fill(
      'M13 4Q27 9 46 4L45 18Q34 16 24 23L19 18L10 18Z',
      grad(11, 7, 46, 13, '#603020', '#ce7131', '#e49c4f', '#954219', '#582318'),
      '#40201c',
      2
    );
    fill('M13 4Q25 10 46 4L44 8Q25 13 13 6Z', '#ffe095');
    fill('M14 16L23 20L34 15L25 18L22 14Z', '#f4ac52');
    fill('M11 27Q23 32 40 25L41 32Q21 38 10 33Z', '#38201b', '#d78f4b');
    fill('M24 27L36 26L35 36L23 37Z', grad(27, 26, 34, 37, ...gold), '#4f2619');
    fill('M26 29L33 28L33 33L25 34Z', '#4c2e19');
    fill('M31 30L37 29V31L31 32Z', '#ffe090');
    fill('M9 45L24 47Q40 54 60 51V57Q39 61 28 55L21 53L20 56L8 52Z', '#37221c', '#140f15', 2);
    fill('M9 44Q46 54 60 50L60 52Q38 56 9 46ZM39 42Q54 41 56 47L42 45Z', '#efad61');
    flare(25, 28, 4);
    c.restore();
    fill('M4 58L13 51L7 59ZM9 63L24 54L17 61ZM25 63L33 58L30 62Z', '#f1c570');
  }
  return tile;
}
