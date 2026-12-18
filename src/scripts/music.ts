// "The long way home" — 6/8 in D. Bass and harp voicings, then six melody slots per bar.
const D = [50, 57, 62, 66],
  A = [49, 57, 61, 64],
  Bm = [47, 54, 59, 62];
const G = [43, 50, 59, 62],
  Em = [40, 52, 59, 67],
  F = [42, 54, 57, 62];
const score: [number[], ...number[]][] = [
  [D, 0, 69, 74, 78, 0, 76],
  [A, 73, 0, 0, 69],
  [Bm, 71, 0, 74, 78, 0, 76],
  [G, 74, 0, 0, 71, 0, 69],
  [F, 69, 0, 74, 76, 0, 78],
  [Em, 79, 0, 0, 76, 0, 74],
  [G, 71, 0, 74, 69, 0, 67],
  [A, 69],

  [Bm, 0, 71, 74, 78, 0, 81],
  [F, 78, 0, 76, 74],
  [G, 79, 0, 78, 74, 0, 71],
  [F, 69, 0, 0, 0, 69, 74],
  [Em, 76, 0, 0, 79, 78, 76],
  [Bm, 74, 0, 71, 69, 0, 66],
  [G, 67, 0, 71, 74, 0, 76],
  [A, 73, 0, 0, 69],

  [D, 0, 69, 74, 78, 0, 76],
  [A, 73, 0, 0, 69],
  [Bm, 71, 0, 74, 78, 0, 81],
  [G, 79, 0, 0, 78, 0, 76],
  [Em, 76, 0, 74, 71, 0, 67],
  [A, 69, 0, 73, 76],
  [D, 74],
  [D],
];

const pulse = 0.4;
const bar = 6 * pulse;
const leadIn = 2 * bar;

// Render once per session. The extra two bars carry the final notes and reverb across the loop.
function renderScore() {
  const rate = 22050;
  const ctx = new OfflineAudioContext(2, Math.round((score.length + 2) * bar * rate), rate);
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, 2 * rate, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-3 * i) / rate);
  }
  room.buffer = impulse;
  room.connect(ctx.destination);
  const harp = ctx.createPeriodicWave([0, 0, 0, 0, 0, 0], [0, 1, 0.42, 0.15, 0.05, 0.02]);
  const flute = ctx.createPeriodicWave([0, 0, 0, 0], [0, 1, 0.1, 0.06]);

  function note(t: number, pitch: number, level: number, decay: number, pan: number, wave = harp) {
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    const position = ctx.createStereoPanner();
    osc.setPeriodicWave(wave);
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    position.pan.value = pan;
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(level, t + (wave === harp ? 0.012 : 0.066));
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(envelope).connect(position);
    position.connect(ctx.destination);
    position.connect(room);
    osc.start(t);
    osc.stop(t + decay);
  }

  [...score.slice(-2), ...score].forEach(([chord, ...melody], i) => {
    const t = i * bar;
    note(t, chord[0], 0.32, 2.75, 0);
    const pattern = i % 2 ? [1, 2, 3, 2, 1] : [1, 2, 3, 2];
    pattern.forEach((j, k) =>
      note(t + (k + 1) * pulse, chord[j], k === 2 ? 0.17 : 0.12, 1.65, (j - 2) * 0.45)
    );
    melody.forEach((pitch, k) => {
      if (!pitch) return;
      const next = melody.findIndex((p, j) => j > k && p > 0);
      const length = ((next < 0 ? 6 : next) - k) * pulse;
      note(t + k * pulse, pitch, 0.23, Math.min(2.6, 0.7 + length), 0.07, flute);
    });
  });
  return ctx.startRendering();
}

const color: Record<string, [number, number]> = {
  winter: [-2, 4200],
  spring: [1, 3200],
  summer: [2, 2100],
  autumn: [-3, 1150],
};
export type Track = 'sea' | 'home';
let season = 'winter';
let level = 0.3;

// Keep the player outside the DOM so page swaps never interrupt playback.
function player(track: Track) {
  const ctx = new AudioContext();
  const volume = ctx.createGain();
  volume.gain.value = 0;
  volume.connect(ctx.destination);
  const running = ctx.resume();
  if (track === 'sea') {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'none';
    audio.src = '/music/sea.mp3';
    audio.currentTime = position.sea;
    ctx.createMediaElementSource(audio).connect(volume);
    const ready = Promise.all([running, audio.play()]);
    function release() {
      audio.pause();
      position.sea = audio.currentTime;
    }
    return { track, ctx, volume, ready, release, stop: 0 };
  }

  const source = ctx.createBufferSource();
  const tone = ctx.createBiquadFilter();
  source.connect(tone).connect(volume);
  let start = 0;
  function mark() {
    if (source.buffer) position.home += (ctx.currentTime - start) * source.playbackRate.value;
    start = ctx.currentTime;
  }
  function vary() {
    mark();
    const [shift, cutoff] = color[season];
    source.playbackRate.setTargetAtTime(2 ** (shift / 12), ctx.currentTime, 0.07);
    tone.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.07);
  }
  vary();
  const ready = Promise.all([running, renderScore()]).then(([, buffer]) => {
    if (ctx.state === 'closed') return;
    start = ctx.currentTime;
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = leadIn;
    source.start(start, leadIn + (position.home % (score.length * bar)));
  });
  return { track, ctx, volume, ready, release: mark, vary, stop: 0 };
}

const position = { sea: 0, home: 0 };
let active: ReturnType<typeof player> | undefined;

export function setMusicSeason(value: string) {
  season = value;
  active?.vary?.();
}

export function setMusicVolume(value: number) {
  level = value;
  if (active && !active.stop) active.volume.gain.setTargetAtTime(value, active.ctx.currentTime, 0.03);
}

function close() {
  if (!active) return;
  window.clearTimeout(active.stop);
  active.release();
  void active.ctx.close();
  active = undefined;
}

export async function setMusic(playing: boolean, track: Track = 'home'): Promise<void> {
  if (!playing && !active) return;
  if (playing && active?.track !== track) close();
  const p = (active ??= player(track));
  window.clearTimeout(p.stop);
  p.volume.gain.setTargetAtTime(playing ? level : 0, p.ctx.currentTime, 0.03);
  p.stop = playing ? 0 : window.setTimeout(close, 180);
  if (!playing) return;
  try {
    await p.ready;
  } catch (err) {
    if (active !== p || p.stop) return;
    close();
    throw err;
  }
}
