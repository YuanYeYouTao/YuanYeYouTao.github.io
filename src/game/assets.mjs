import visuals from './generated/meadow-visuals.pack?url';

// A newline separates the short JSON index from the concatenated binary content.
export async function loadPack(url, priority) {
  const response = await fetch(url, { priority });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const end = bytes.indexOf(10);
  const index = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  return { index, data: bytes.subarray(end + 1) };
}

export async function loadArt() {
  const {
    index: { entries, planes, frames },
    data,
  } = await loadPack(visuals, 'high');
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
  return {
    art,
    planes: planes.map(([id, speed, w, h]) => [art[id], speed, w, h]),
    frames: frames.map(({ sprite, echo, dx, dy }) => ({ sprite: art[sprite], echo: art[echo], dx, dy })),
  };
}
