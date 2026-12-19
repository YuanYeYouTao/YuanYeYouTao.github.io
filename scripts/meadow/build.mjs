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
const key = createHash('sha256')
  .update(source)
  .update(JSON.stringify(images))
  .update(await readFile(new URL(import.meta.url)))
  .digest('hex');
const cache = dir + 'meadow-visuals.pack';
const { portrait, field, run, fight, ...creatures } = images;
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

  const entries = [];
  const parts = [];
  // Preserve the PNG colour profiles and alpha on the translucent creatures.
  for (const [name, url] of Object.entries(creatures)) {
    const part = bytes(url);
    entries.push([name, 'image/png', part.length]);
    parts.push(part);
  }
  for (const [name, url] of Object.entries(result.images)) {
    const part = await sharp(bytes(url)).webp({ lossless: true, effort: 5 }).toBuffer();
    entries.push([name, 'image/webp', part.length]);
    parts.push(part);
  }
  await pack('visuals', { key, entries, planes: result.planes, frames: result.frames }, parts);
}
const previous = await readFile(cache).catch(() => null);
if (!previous || JSON.parse(previous.toString('utf8', 0, previous.indexOf(10))).key !== key) await draw();
