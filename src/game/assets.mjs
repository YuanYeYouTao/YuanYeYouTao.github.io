import shores from './generated/meadow-shores.pack?url';
import visuals from './generated/meadow-visuals.pack?url';

// A newline separates the short JSON index from the concatenated binary content.
export async function loadPack(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const end = bytes.indexOf(10);
  const index = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  return { index, data: bytes.subarray(end + 1) };
}

export async function loadArt() {
  // Match the browser's plain same-origin <link rel="preload" as="fetch">.
  // A different mode or credential setting makes WebKit download the pack again.
  const {
    index: { entries, planes, frames },
    data,
  } = await loadPack(visuals, { priority: 'high', mode: 'no-cors', credentials: 'include' });
  const art = await unpack(entries, data);
  return {
    art,
    planes: planes.map(([id, speed, w, h]) => [art[id], speed, w, h]),
    // Isolate each cel once. The filtering at a crop boundary otherwise varies
    // across browsers while the hero breathes, turns or fades after a dash.
    frames: frames.map(({ x, y, w, h, dx, dy }) => {
      const sprite = document.createElement('canvas');
      sprite.width = w;
      sprite.height = h;
      sprite.getContext('2d').drawImage(art.yuki, x, y, w, h, 0, 0, w, h);
      return { sprite, dx, dy };
    }),
  };
}

export async function loadShores() {
  const { index, data } = await loadPack(shores, { priority: 'low' });
  return unpack(index.entries, data);
}

async function unpack(entries, data) {
  const art = {};
  let offset = 0;
  await Promise.all(
    entries.map(async ([name, type, size]) => {
      const pixels = data.subarray(offset, offset + size);
      offset += size;
      const url = URL.createObjectURL(new Blob([pixels], { type }));
      const image = new Image();
      try {
        image.src = url;
        await image.decode();
        art[name] = image;
      } finally {
        URL.revokeObjectURL(url);
      }
    })
  );
  return art;
}
