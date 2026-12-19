// Optional art rebuild. The game ships the pack, never these source files.
// See README for the upstream licenses. Pass a local mirror as the first argument.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const mirror = process.argv[2];
const entries = [],
  parts = [];
async function add(name, img, options) {
  const bytes = await img.webp({ effort: 6, ...options }).toBuffer();
  entries.push([name, 'image/webp', bytes.length]);
  parts.push(bytes);
}
async function source(file, url) {
  if (mirror) return readFile(join(mirror, file));
  const response = await fetch(url);
  if (!response.ok) throw Error(response.status + ' ' + url);
  return Buffer.from(await response.arrayBuffer());
}
for (const id of ['autumn', 'winter', 'summer', 'handoff']) {
  const plate = sharp('public/art/' + id + '.webp');
  // Reuse only the unoccupied mountains, castle and water west of the viewpoint.
  if (id !== 'handoff') {
    const { width, height } = await plate.metadata();
    plate.extract({ left: 0, top: 0, width: Math.floor(width * 0.68), height });
  }
  await add(id, plate, { quality: 63, smartSubsample: true });
}
const ornaments = [
  ['ship', 'Square-rigged_(PSF).svg', 'a/af/Square-rigged_%28PSF%29.svg', 640],
  ['tower', 'Lighthouse1.png', '9/99/Lighthouse1.png', 240],
];
for (const [id, file, path, width] of ornaments) {
  const bytes = await source('historical/' + file, 'https://upload.wikimedia.org/wikipedia/commons/' + path);
  await add(id, sharp(bytes).resize({ width }), { lossless: true });
}
for (const id of [
  'rats',
  'koboruto',
  'woodwarm',
  'hebi',
  'heisi',
  'darkp',
  'ape',
  'iwao',
  'akuma',
  'demonsan',
  'tokage',
  'zonbi',
]) {
  const bytes = await source('new-critters/' + id + '.png', 'https://raineru03.web.fc2.com/img/' + id + '.png');
  await add(id, sharp(bytes).toColourspace('srgb'), { quality: 94, alphaQuality: 100, smartSubsample: true });
}
// 無料モンスター素材屋. Keep the trimmed cel dimensions in sync with boss-rig.mjs.
const bosses = [
  ['witchweb', 'additions822/mon-0404-bridgeweb-matron-512.png', 222],
  ['banshee', 'banshee-256.png', 200],
  ['dullahan', 'dullahan-512.png', 222],
  ['iceape', 'snow_yeti-512.png', 228],
  ['cerberus', 'cerberus-512.png', 211],
  ['wreck', 'additions350/mon-0322-driftwood-ferryskiff-256.png', 225],
  ['hulk', 'additions300/mon-0179-bone_amalgam-512.png', 175],
  ['anchor', 'additions752/mon-0388-chainring-anchor-256.png', 84],
];
for (const [id, file, size] of bosses) {
  const bytes = await source(
    'deck/' + file.split('/').at(-1),
    'https://xn--zckm7hwc3bw468bgeql23b.jp/assets/' + file
  );
  const trimmed = await sharp(bytes).trim({ threshold: 8 }).toBuffer();
  const cel = sharp(trimmed).resize(size, size, { fit: 'inside', withoutEnlargement: true });
  await add(id, cel, { quality: 90, alphaQuality: 95 });
}
const { images } = JSON.parse(await readFile('src/game/meadow.assets.json', 'utf8'));
for (const id of ['dorako', 'honekonbou']) {
  const raw = Buffer.from(images[id].split(',')[1], 'base64');
  await add(id, sharp(raw).toColourspace('srgb'), { quality: 94, alphaQuality: 100, smartSubsample: true });
}
const pack = Buffer.concat([Buffer.from(JSON.stringify({ entries }) + '\n'), ...parts]);
await writeFile('src/game/generated/meadow-shores.pack', pack);
console.log('Shores', pack.length, 'bytes');
