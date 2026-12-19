// Bake a low-resolution limited colour ramp once per scene plane or cel.
// The grain belongs to the surface. It doesn't move between frames.
export function pigment(tile, scale = 1, step = 10) {
  const base = document.createElement('canvas');
  base.width = Math.round(tile.width * scale);
  base.height = Math.round(tile.height * scale);
  const brush = base.getContext('2d', { willReadFrequently: true });
  brush.imageSmoothingEnabled = true;
  brush.imageSmoothingQuality = 'high';
  brush.drawImage(tile, 0, 0, base.width, base.height);
  const pix = brush.getImageData(0, 0, base.width, base.height);
  const d = pix.data;
  let seed = 179;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const jitter = (seed / 4294967296 - 0.5) * 0.83;
    for (let j = i; j < i + 3; ++j) {
      const value = d[j];
      const tone = value < 38 ? 6 : step;
      d[j] = Math.round(value / tone + jitter) * tone;
    }
  }
  brush.putImageData(pix, 0, 0);
  return base;
}
