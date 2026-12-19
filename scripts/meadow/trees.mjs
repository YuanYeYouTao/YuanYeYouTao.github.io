// Procedural cutouts for the terrain sketch. Bake a specimen once into a
// scenery layer. Coordinates refer to the ground immediately below its roots.
export function paintTree(ctx, x, y, height, seed, kind = 'oak') {
  let state = (seed | 0) ^ 0x2e713d4f;
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  for (let i = 0; i < 5; i++) random();
  const between = (a, b) => a + (b - a) * random();
  const fir = kind === 'fir',
    small = kind === 'bush';
  const h = Math.round(height);
  const center = Math.ceil(h * (small ? 1.52 : fir ? 0.48 : 0.72));
  const w = center * 2 + 1;
  const pad = Math.ceil(h * 0.26);
  const rows = h + pad;
  const tile = document.createElement('canvas');
  tile.width = w;
  tile.height = rows;
  const brush = tile.getContext('2d');
  const img = brush.createImageData(w, rows);
  const pixels = img.data;
  const depth = new Float32Array(w * rows);
  const tint = new Float32Array(w * rows);
  const roughness = between(0.6, 1);
  const warm = between(0.91, 1.13) * (fir ? 0.79 : 1);
  const size = small ? Math.max(1.15, h * 0.045) : 1.15 + h / 98;
  const lean = between(-0.1, 0.1) * h;
  const clouds = [];

  function twig(x1, y1, x2, y2, r) {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
    const bend = between(-0.17, 0.17) * steps * (fir ? 0.08 : 1);
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const cx = x1 + (x2 - x1) * p + bend * Math.sin(Math.PI * p);
      const cy = y1 + (y2 - y1) * p;
      const width = r * (1 - 0.72 * p);
      for (let j = -Math.ceil(width); j <= Math.ceil(width); j++) {
        const u = Math.round(cx + j),
          v = Math.round(cy);
        if (u < 0 || u >= w || v < 0 || v >= h) continue;
        const n = ((v + pad) * w + u) * 4;
        const light =
          (j < -0.4 * width ? 0.8 : 0.37) * (0.66 + 0.24 * Math.sin(j * 2 + cy * 0.23) + 0.45 * random());
        pixels[n] = 11 + light * 65;
        pixels[n + 1] = 9 + light * 50;
        pixels[n + 2] = 10 + light * 27;
        pixels[n + 3] = 255;
      }
    }
    return (y) => {
      const f = (y - y1) / (y2 - y1);
      return x1 + (x2 - x1) * f + bend * Math.sin(Math.PI * f);
    };
  }
  // Overlapping ellipsoid depth fields let the little sprays cast shadows
  // onto one another. No lighting is attached to individual sphere edges.
  function crown(cx, cy, z, rx, ry, rz, shade) {
    for (let v = Math.max(-pad, Math.floor(cy - ry)); v < Math.min(h, cy + ry + 1); v++) {
      const fy = (v - cy) / ry;
      const span = Math.sqrt(Math.max(0, 1 - fy * fy)) * rx;
      for (let u = Math.max(0, Math.ceil(cx - span)); u <= Math.min(w - 1, cx + span); u++) {
        const fx = (u - cx) / rx;
        const d = z + rz * Math.sqrt(Math.max(0, 1 - fx * fx - fy * fy)) + random() * roughness;
        const index = (v + pad) * w + u;
        if (d > depth[index]) {
          depth[index] = d;
          tint[index] = shade;
        }
      }
    }
  }
  function spray(x, y, z, r, lift = 1) {
    const light = between(0.61, 1.2) * lift;
    const squish = between(0.56, 0.92);
    crown(x, y, z, r * 0.89, r * squish * 0.85, r * 0.45, light * 0.65);
    // Separate leaf bundles from smaller two- and three-pixel leaflets.
    const count = Math.ceil(7 + ((r * r) / (size * size)) * 1.9);
    for (let i = 0; i < count; i++) {
      const angle = random() * 6.283185;
      const d = Math.sqrt(random());
      const xx = x + Math.cos(angle) * r * d;
      const yy = y + Math.sin(angle) * r * d * squish;
      const zz = z + r * 0.5 * Math.sqrt(1 - d * d) + between(-size, size);
      const range = size * between(0.5, 1.38);
      const l = light * between(0.67, 1.23);
      crown(xx, yy, zz, range, range * between(0.47, 0.97), range * 0.84, l);
      for (let k = 0; k < 3; k++) {
        const u = Math.round(xx + between(-1.6, 1.6) * range);
        const v = Math.round(yy + between(-1.2, 1.35) * range);
        if (v < -pad || v >= h || u < 0 || u >= w - 1) continue;
        const index = w * (v + pad) + u;
        if (depth[index] < zz + range) {
          depth[index] = zz + range;
          tint[index] = l * between(0.62, 1.21);
          if (random() < 0.71) {
            depth[index + 1] = zz + range - 0.09;
            tint[index + 1] = l;
          }
        }
      }
    }
  }
  let trunk;
  if (!small) {
    const baseTilt = fir ? 0.22 : 0.63;
    trunk = twig(center, h - 1, center + lean * baseTilt, h * 0.44, h * (fir ? 0.012 : 0.03));
    for (let i = 0; i < 7; i++)
      twig(trunk(h * 0.945), h * 0.945, center + between(-0.065, 0.065) * h, h - 1, h * 0.008);
  }
  if (fir) {
    // Long drooping boughs turn around a narrow axis in successive tiers.
    const tilt = lean * 0.41;
    twig(center + tilt * 0.25, h * 0.69, center + tilt, 0, 1);
    for (let i = 0; i < h * 0.18; i++) {
      const wiggle = between(-0.14, 0.14) * i;
      crown(center + tilt + wiggle, i, h, 0.7 + i * 0.035, 2, 1, 0.76);
    }
    const radius = h * between(0.16, 0.23);
    const levels = Math.round(h / 11);
    for (let level = 0; level < levels; level++) {
      const p = (level + 0.4) / levels;
      const crownSize = between(0.82, 1.1);
      for (let branch = 0; branch < 6; branch++) {
        const phi = (branch / 6) * Math.PI * 2 + level * 1.28;
        const length = radius * Math.pow(p, 0.85) * crownSize * between(0.7, 1.43);
        const reach = Math.cos(phi) * length;
        const root = center + tilt * (1 - p);
        const at = p * h * 0.775;
        const droop = length * between(0.12, 0.44);
        const tips = Math.ceil(length / 3) + 2;
        for (let j = 0; j < tips; j++) {
          const f = j / tips;
          const u = root + reach * f + between(-0.6, 0.6);
          const v = at + droop * (f + 0.18 * Math.sin(f * 4.71));
          const z = h + Math.sin(phi) * length * f;
          const r = (0.18 + Math.pow(p, 0.61) * 2.35) * size * (1 - f * 0.66);
          if (level < 2) {
            crown(u, v, z, 1.5 + r * 0.65, r * 1.6, r, 0.84);
            continue;
          }
          clouds.push([u, v, z, r, 0.83]);
          if (j % 2 === 0) clouds.push([u, v + r * 0.8, z - r * 0.3, r * 0.55, 0.53]);
        }
      }
    }
  } else {
    const radius = h * (small ? between(0.72, 1.02) : between(0.325, 0.415));
    const cy = h * (small ? 0.595 : 0.367),
      ry = h * (small ? 0.45 : 0.304);
    const count = small ? 23 : 41;
    // A changing outline formed by radial limbs, then smaller masses rooted
    // on each limb. Gaps along the lower rim expose the forked wood.
    for (let i = 0; i < count; i++) {
      const phi = i * 2.3999632;
      const radial = Math.sqrt((i + 1) / count) * between(0.82, 1.11);
      const u = center + lean + radius * Math.cos(phi) * radial;
      const v = cy + ry * Math.sin(phi) * radial;
      const z = h + Math.sqrt(1 - radial * radial * 0.8) * radius * 0.85;
      const r = between(0.14, 0.25) * radius;
      if (!small && i % 2 === 0) {
        const fork = h * between(0.61, 0.79);
        const bx = center + lean * 0.42 + (u - center) * 0.52;
        const by = fork - (fork - v) * between(0.32, 0.68);
        twig(trunk(fork), fork, bx, by, h * 0.008);
        twig(bx, by, u, v, h * 0.004);
        twig(bx, by, u - r * 0.55, v - r * 0.52, h * 0.002);
      }
      clouds.push([u, v, z, r]);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        clouds.push([
          u + Math.cos(a) * r * 0.8,
          v + Math.sin(a) * r * 0.71,
          z + r * between(0.12, 0.46),
          r * between(0.32, 0.65),
        ]);
      }
    }
  }
  for (const cloud of clouds) spray(...cloud);

  // Light from above left. Sample depths across both the local leaves and
  // the entire crown, keeping cool bounce light deep in the shadows.
  let first = rows;
  for (let v = 0; v < rows; v++) {
    for (let u = 0; u < w; u++) {
      const i = v * w + u;
      const d = depth[i];
      if (!d) continue;
      first = Math.min(v, first);
      let light = 1;
      for (let step = 1; step < Math.min(h * 0.5, 65); step *= 2) {
        const dx = Math.round(step * 0.68);
        if (u < dx || v < step) break;
        const top = depth[i - dx - w * step];
        const slope = (top - d) / step;
        light *= Math.max(0.24, Math.min(1, 0.95 - 0.56 * slope));
      }
      const highlight = Math.max(0, Math.min(1, (d - (depth[i - w] || 0) + 0.5) * 0.58));
      const l = Math.min(1.25, light * (0.5 + highlight * 0.53) * tint[i] * between(0.64, 1.21));
      const ambient = (1 - v / rows) * between(0.56, 1);
      const green = 5 + ambient * 10 + l * (57 + 25 * l);
      pixels[i * 4] = 2 + ambient * 5 + l * (20 + l * 27) * warm;
      pixels[i * 4 + 1] = green;
      pixels[i * 4 + 2] = 4 + ambient * 9 + l * (18 + (1 - warm) * 68);
      pixels[i * 4 + 3] = 255;
    }
  }
  brush.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, 0, first, w, rows - first, Math.round(x) - center, Math.round(y) - h, w, h);
  ctx.restore();
}
