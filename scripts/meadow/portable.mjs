import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
// After the normal site build, package only the two play views and their
// shared assets. The browser never has to fetch a sibling file on file://.
const root = 'dist';
const page = readFileSync(root + '/play/index.html', 'utf8');
const english = readFileSync(root + '/en/play/index.html', 'utf8');
const bytes = (path, mime = 'application/octet-stream') =>
  'data:' + mime + ';base64,' + readFileSync(root + path).toString('base64');
const main = (html) =>
  html
    .match(/<main[\s\S]+?<\/footer>/)[0]
    .replace(
      /<a id="home".+?<\/a>/,
      html === page ? '<a id="home" href="#en">English</a>' : '<a id="home" href="#zh">中文</a>'
    );
const assets = new Set();
const script = readFileSync(root + page.match(/<script type="module" src="([^"]+)"/)[1], 'utf8').replace(
  /\/(?:_astro)\/[^"]+?\.(webp|pack)"/g,
  (s, ext) => {
    const path = s.slice(0, -1);
    assets.add(path);
    return bytes(path, ext === 'webp' ? 'image/webp' : undefined) + '"';
  }
);
const css = readFileSync(root + page.match(/rel="stylesheet" href="([^"]+)"/)[1], 'utf8');
const boot = `if(location.hash==='#en'){
 document.documentElement.lang='en';document.title='Yuki · Scars of the Star Sea';
 const root=document.body;
 const template=document.querySelector('template');
 document.querySelector('main').remove();document.querySelector('footer').remove();
 root.prepend(template.content);
}
addEventListener('hashchange',()=>location.reload());`;
const html =
  page.slice(0, page.indexOf('<link')) +
  '<title>Yuki · 星海刻痕</title><link rel="icon" href="' +
  bytes('/favicon.svg', 'image/svg+xml') +
  '"><style>' +
  css +
  '</style></head><body>' +
  main(page) +
  '<template>' +
  main(english) +
  '</template><script type="module">' +
  boot +
  '\n' +
  script +
  '</script></body></html>';
// Include the fallback score when measuring the full, portable edition.
for (const name of ['meadow-visuals', 'meadow-shores', 'meadow-aac', 'meadow-ogg', 'night-train']) {
  assert.ok(
    [...assets].some((path) => path.includes('/' + name + '.')),
    name
  );
}
assert.ok(Buffer.byteLength(html) < 10e6);
writeFileSync('.astro/Yuki-Scars-of-the-Star-Sea.html', html);
console.log('Standalone bytes', Buffer.byteLength(html));
