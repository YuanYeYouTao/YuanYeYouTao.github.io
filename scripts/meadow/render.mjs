// Run the original canvas painters once, using the same coordinate system as the game.
import { buildPanel } from './status-base.mjs';
import { buildPlanes } from './planes.mjs';
import { buildSprites } from './sprites.mjs';

export async function render(sources) {
  const art = {};
  await Promise.all(
    Object.entries(sources).map(async ([name, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      art[name] = image;
    })
  );
  const images = {};
  function save(name, canvas) {
    images[name] = canvas.toDataURL();
    return name;
  }
  // The six planes keep independent scrolling speeds.
  const { portrait, field, run, fight } = art;
  const planes = buildPlanes(field).map(([layer, speed, w, h], i) => [save('plane' + i, layer), speed, w, h]);
  const frames = buildSprites({ run, fight }).map(({ sprite, echo, dx, dy }, i) => ({
    sprite: save('sprite' + i, sprite),
    echo: save('echo' + i, echo),
    dx,
    dy,
  }));
  save('bar', buildPanel(portrait, false));
  save('compact', buildPanel(portrait, true));
  return { images, planes, frames };
}
