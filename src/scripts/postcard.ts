// A printable, offline keepsake. All artwork and type are local to this site.
import { daylight } from './almanac';

type Ink = CanvasRenderingContext2D;
const two = (n: number) => String(n).padStart(2, '0');
const clock = (m: number) => two(Math.floor(m / 60)) + ':' + two(m % 60);
const titleFont = '"Jersey 10", monospace';
const noteFont = 'italic 54px "Crimson Pro", Georgia, "Songti SC", "Noto Serif CJK SC", serif';

async function image(url: string) {
  const source = new Image();
  source.src = url;
  await source.decode();
  return source;
}

function scenery(
  c: Ink,
  landscape: HTMLImageElement,
  portrait: HTMLImageElement,
  date: Date,
  season: string
) {
  const { dawn, dusk, night } = daylight(date);
  c.save();
  // Crop the broad left sky, keeping the shoreline and the lamp in the frame.
  c.beginPath();
  c.rect(34, 34, 1532, 741);
  c.clip();
  c.translate(-440, 20);
  c.drawImage(landscape, 0, 0);
  const outline = document.querySelector('#anulis-frame path')!.getAttribute('d')!;
  c.save();
  c.translate(1489.2, 370.3);
  c.scale(76 / 480, 76 / 480);
  c.clip(new Path2D(outline));
  c.drawImage(portrait, 0, 0, 480, 480);
  c.restore();
  // Adapt the ink to the simulated light. Colour first, then exposure.
  const shade = (a: number, colors: string[], mode: GlobalCompositeOperation) => {
    if (!a) return;
    const g = c.createLinearGradient(0, 0, 0, 770);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    c.globalCompositeOperation = mode;
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(0, 0, 2042, 770);
  };
  shade(dawn * 0.73, ['#5090e4', '#ffa5a8', '#d18e6d22'], 'color');
  shade(dawn * 0.42, ['#809fff', '#ffb989', '#7274ce11'], 'screen');
  shade(dusk * 0.72, ['#5b4caa', '#ff6825', '#f44e241a'], 'color');
  shade(dusk * 0.48, ['#3d2367', '#ff8934', '#fe69132a'], 'screen');
  const winter = season === 'winter';
  shade(night * (winter ? 0.14 : 0.8), ['#344dae', '#3c7be5', '#2858ae'], 'color');
  shade(night * (winter ? 0.26 : 0.86), ['#040b32', '#153068', '#202360'], 'multiply');
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = 1;
  function glow(x: number, y: number, r: number, tint: string) {
    const g = c.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, tint);
    g.addColorStop(1, '#ff873500');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  glow(1735, 590, 88, '#ffbe55aa');
  c.globalAlpha = Math.min(night + dusk * 0.82 + dawn * 0.33, 1);
  for (const dot of document.querySelectorAll<HTMLElement>('.hero .windows i')) {
    const x = Math.round(parseFloat(dot.style.left) * 20.42);
    const y = Math.round(parseFloat(dot.style.top) * 7.7);
    glow(x, y, 11, '#ff963abd');
    c.fillStyle = '#ffe0a1';
    c.fillRect(x, y, 3, 3);
    if (y > 500) {
      c.fillStyle = '#ffb44a7a';
      for (let i = 0; i < 6; i++) c.fillRect(x + ((i * 13) % 7) - 3, 548 + i * i, 3 + (i % 4), 1);
    }
  }
  c.restore();
}

function seal(c: Ink, season: string) {
  c.save();
  c.translate(1433, 860);
  c.rotate(-0.16);
  c.strokeStyle = c.fillStyle = '#944434';
  c.globalAlpha = 0.88;
  c.lineWidth = 3;
  for (const r of [102, 93, 64]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.font = '24px ' + titleFont;
  c.textAlign = 'center';
  const arc = (label: string, side: number) => {
    for (let i = 0; i < label.length; i++) {
      c.save();
      c.rotate((i - (label.length - 1) / 2) * 0.164 * side);
      c.fillText(label[i], 0, side === 1 ? -71 : 86);
      c.restore();
    }
  };
  arc('LAKESIDE POST', 1);
  arc('· ' + season.toUpperCase() + ' ·', -1);
  // A hand-cut mountain postmark.
  c.fill(new Path2D('M-55 19L-14 -30L6 -4L21 -19L55 19ZM-29 -3L-15 -10L-3 -4L-14 -19Z'), 'evenodd');
  for (let i = 0; i < 3; i++) c.fillRect(-39 + i * 9, 25 + i * 7, 78 - i * 18, 3);
  c.beginPath();
  c.arc(16, -34, 9, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 3; i++) {
    const y = i * 14;
    c.beginPath();
    c.moveTo(-185, y);
    c.bezierCurveTo(-163, y - 25, -138, y + 12, -108, y - 15);
    c.stroke();
  }
  c.restore();
}

function caption(c: Ink, note: string, season: string, date: Date, minutes: number) {
  c.fillStyle = '#f8ebce';
  c.fillRect(34, 775, 1250, 200);
  c.fillStyle = '#302844';
  c.font = noteFont;
  const message = note.trim() || 'How much can we leave unsaid?';
  const max = 1120;
  // Split on words where possible. Preserve emoji and combining marks.
  const words = new Intl.Segmenter(undefined, { granularity: 'word' }).segment(message);
  const lines = [''];
  for (const { segment } of words) {
    const line = lines.at(-1)!;
    if (line && c.measureText(line + segment).width > max) lines.push(segment.trimStart());
    else lines[lines.length - 1] += segment;
  }
  const size = lines.length === 1 ? 54 : Math.min(46, 110 / lines.length);
  c.font = noteFont.replace('54px', size + 'px');
  lines.forEach((text, i) =>
    c.fillText(text, lines.length === 1 ? 74 : 72, 866 + (i - (lines.length - 1) / 2) * size * 1.05, max)
  );
  c.fillStyle = '#725544';
  c.font = '31px ' + titleFont;
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('.');
  c.fillText(
    'YUANYEYOUTAO   /   ' + season.toUpperCase() + '   ·   ' + day + '   ' + clock(minutes),
    75,
    948
  );
}

export function prepare(dialog: HTMLDialogElement) {
  const canvas = dialog.querySelector('canvas')!;
  const c = canvas.getContext('2d')!;
  const slider = dialog.querySelector<HTMLInputElement>('[type=range]')!;
  const note = dialog.querySelector<HTMLInputElement>('[data-note]')!;
  const out = dialog.querySelector('output')!;
  const status = dialog.querySelector<HTMLElement>('[role=status]')!;
  const choices = dialog.querySelectorAll<HTMLButtonElement>('[data-post-season]');
  const save = dialog.querySelector<HTMLButtonElement>('[data-save]')!;
  const en = document.documentElement.lang === 'en';
  const now = new Date();
  // A missing font can fall back to local type. Only missing artwork blocks export.
  const fonts = Promise.allSettled([document.fonts.load(noteFont), document.fonts.load('31px ' + titleFont)]);
  let season = '',
    art: HTMLImageElement,
    face: HTMLImageElement;
  let frame = 0;
  const abort = new AbortController();
  dialog.onclose = () => {
    abort.abort();
    cancelAnimationFrame(frame);
    c.clearRect(0, 0, canvas.width, canvas.height);
    save.disabled = true;
  };
  function draw() {
    const minutes = slider.valueAsNumber;
    const time = new Date(now);
    time.setHours(Math.floor(minutes / 60), minutes % 60);
    c.fillStyle = '#f8ebce';
    c.fillRect(0, 0, 1600, 1000);
    scenery(c, art, face, time, season);
    seal(c, season);
    caption(c, note.value, season, now, minutes);
  }
  function update() {
    out.value = clock(slider.valueAsNumber);
    slider.setAttribute('aria-valuetext', out.value);
    if (save.disabled) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  async function choose(key: string) {
    season = key;
    save.disabled = true;
    cancelAnimationFrame(frame);
    for (const button of choices)
      button.setAttribute('aria-pressed', String(button.dataset.postSeason === season));
    status.textContent = en ? 'Loading…' : '显影中…';
    try {
      const [scene, portrait] = await Promise.all([
        image('/art/' + key + '.webp'),
        image('/art/anulis-pixel.webp'),
        fonts,
      ]);
      if (key !== season || abort.signal.aborted) return;
      art = scene;
      face = portrait;
      draw();
      status.textContent = '';
      save.disabled = false;
    } catch {
      if (key === season && !abort.signal.aborted)
        status.textContent = en ? 'Choose a season to retry.' : '选择季节再试一次。';
    }
  }
  slider.value = String(now.getHours() * 60 + now.getMinutes());
  for (const button of choices) button.onclick = () => choose(button.dataset.postSeason!);
  slider.oninput = note.oninput = update;
  save.onclick = () => {
    cancelAnimationFrame(frame);
    draw();
    const name = 'Lakeside-' + season + '-' + out.value.replace(':', '') + '.png';
    canvas.toBlob((blob) => {
      if (!blob) {
        status.textContent = en ? 'Couldn’t save the image.' : '图片保存失败。';
        return;
      }
      const link = document.createElement('a');
      link.download = name;
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }, 'image/png');
  };
  void choose(document.documentElement.dataset.season!);
  update();
}
