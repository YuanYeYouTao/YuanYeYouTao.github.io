import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const dir = 'src/game/generated/';
const { images, tracks } = JSON.parse(await readFile('src/game/meadow.assets.json', 'utf8'));
await mkdir(dir, { recursive: true });
const bytes = (uri) => Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');

// Each game pack starts with a single line of JSON, then its binary payloads.
// The two editions share the composer's sample-accurate loop at 44.1 kHz.
async function pack(name, meta, parts) {
  const buffer = Buffer.concat([Buffer.from(JSON.stringify(meta) + '\n'), ...parts]);
  await writeFile(dir + 'meadow-' + name + '.pack', buffer);
  console.log('Meadow', name, buffer.length, 'bytes');
}
const loop = { start: 453564 / 44100, end: (453564 + 4233636) / 44100 };
await pack('aac', loop, [bytes(tracks.m4a)]);
await pack('ogg', loop, [bytes(tracks.ogg)]);

const { outputFiles } = await build({
  entryPoints: ['scripts/meadow/render.mjs'],
  bundle: true,
  write: false,
  globalName: 'meadowArt',
});
const source = outputFiles[0].text;
const atlases = await Promise.all(
  [
    'friends',
    'supplies',
    'gear',
    'strides',
    'props',
    'tofu',
    'villagers',
    'faces',
    'stations',
    'landmarks',
  ].map(async (name) => [name, await readFile('scripts/meadow/' + name + '.webp')])
);
const key = createHash('sha256')
  .update(source)
  .update(Buffer.concat(atlases.map(([, image]) => image)))
  .update(JSON.stringify(images))
  .update(await readFile(new URL(import.meta.url)))
  .digest('hex');
const cache = dir + 'meadow-visuals.pack';
// These two enemies first appear on later roads. They travel in meadow-shores.
const { field, run, fight, dorako, honekonbou, ...creatures } = images;
const portrait = 'data:image/webp;base64,' + atlases.find(([name]) => name === 'faces')[1].toString('base64');
// Copy decoded RGBA rows directly. Repainting the cels onto a second canvas
// rounds partially transparent edge colours through premultiplied alpha.
async function characterSheet({ frames, images }) {
  const cels = await Promise.all(
    frames.map(({ sprite }) =>
      sharp(bytes(images[sprite])).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    )
  );
  const columns = 16;
  const pitch = Math.max(...cels.map(({ info }) => info.width)) + 2;
  const row = Math.max(...cels.map(({ info }) => info.height)) + 2;
  const raw = { width: columns * pitch, height: Math.ceil(cels.length / columns) * row, channels: 4 };
  const pixels = Buffer.alloc(raw.width * raw.height * 4);
  const rects = frames.map(({ sprite, dx, dy }, i) => {
    delete images[sprite];
    const {
      data,
      info: { width: w, height: h },
    } = cels[i];
    const x = (i % columns) * pitch + 1;
    const y = Math.floor(i / columns) * row + 1;
    for (let j = 0; j < h; j++) data.copy(pixels, ((y + j) * raw.width + x) * 4, j * w * 4, (j + 1) * w * 4);
    return { x, y, w, h, dx, dy };
  });
  const atlas = await sharp(pixels, { raw }).webp({ lossless: true, effort: 6 }).toBuffer();
  return { atlas, rects };
}
async function draw() {
  const browser = await chromium.launch({ channel: 'chrome' });
  let result;
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: source });
    result = await page.evaluate((inputs) => meadowArt.render(inputs), { portrait, field, run, fight });
  } finally {
    await browser.close();
  }

  const { atlas, rects } = await characterSheet(result);
  const entries = [['yuki', 'image/webp', atlas.length]];
  const parts = [atlas];
  for (const [name, image] of atlases) {
    entries.push([name, 'image/webp', image.length]);
    parts.push(image);
  }
  // Keep the original sprite dimensions and lossless alpha for the animated cutouts.
  for (const [name, url] of Object.entries(creatures)) {
    const part = await sharp(bytes(url))
      .toColourspace('srgb')
      .webp({ quality: 94, alphaQuality: 100, effort: 6, smartSubsample: true })
      .toBuffer();
    entries.push([name, 'image/webp', part.length]);
    parts.push(part);
  }
  for (const [name, url] of Object.entries(result.images)) {
    const options = name.startsWith('plane')
      ? { quality: 91, alphaQuality: 100, effort: 6, smartSubsample: true }
      : { lossless: true, effort: 6 };
    const part = await sharp(bytes(url)).webp(options).toBuffer();
    entries.push([name, 'image/webp', part.length]);
    parts.push(part);
  }
  await pack('visuals', { key, entries, planes: result.planes, frames: rects }, parts);
}
const previous = await readFile(cache).catch(() => null);
if (!previous || JSON.parse(previous.toString('utf8', 0, previous.indexOf(10))).key !== key) await draw();
