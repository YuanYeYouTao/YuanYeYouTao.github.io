import { loadPack } from './assets.mjs';
import aac from './generated/meadow-aac.pack?url';
import ogg from './generated/meadow-ogg.pack?url';

// The score and effects share the same clock. Suspending it preserves the
// exact place in the music, including the once-only intro.
export function meadowAudio() {
  let context, output, music, air;
  let mode = 'play',
    level = 0.42;
  let muted = false;
  const active = new Set();

  // No score download for visitors who never start playing.
  async function startScore() {
    async function decode({ index, data }) {
      const buffer = await context.decodeAudioData(data.buffer.slice(data.byteOffset));
      return { buffer, ...index };
    }
    let score;
    try {
      score = await decode(await loadPack(aac, { priority: 'low' }));
    } catch {
      // WebKit also rejects pending fetches during a reload. Only a page
      // that is still being displayed needs the second encoding.
      await new Promise(requestAnimationFrame);
      score = await decode(await loadPack(ogg, { priority: 'low' }));
    }
    const { buffer, start, end } = score;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = start;
    source.loopEnd = end;
    source.connect(music);
    source.start();
  }

  const scoreGain = () =>
    muted || mode === 'won' || mode === 'lost' || mode === 'ending'
      ? 0
      : level * (mode === 'play' ? 0.27 : mode === 'talk' ? 0.058 : 0);
  function mixScore(fade) {
    const now = context.currentTime;
    music.gain.cancelScheduledValues(now);
    if (context.state === 'suspended' || level === 0) music.gain.setValueAtTime(scoreGain(), now);
    else music.gain.setTargetAtTime(scoreGain(), now, fade);
  }

  function volume(value) {
    level = value;
    if (context) mixScore(0.015);
  }

  function scene(next) {
    mode = next;
    if (!context) return;
    if (mode === 'pause') return context.suspend();
    mixScore(mode === 'play' ? 0.04 : 0.22);
    if (mode === 'play' || mode === 'local') return context.resume();
  }

  function start() {
    if (!context) {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) return;
      context = new Audio({ latencyHint: 'interactive' });
      output = context.createGain();
      output.gain.value = muted ? 0 : 0.43;
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 6;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.085;
      output.connect(compressor).connect(context.destination);
      music = context.createGain();
      music.gain.value = scoreGain();
      music.connect(compressor);
      startScore().catch((error) => console.warn('配乐解码失败', error));

      // Reuse one short pool of white noise for air, grit and impacts.
      air = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = air.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (mode !== 'pause' && context.state !== 'running') return context.resume();
  }

  function mute(value) {
    muted = value;
    if (!context) return;
    mixScore(0.004);
    const now = context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(muted ? 0 : 0.43, now, 0.002);
    if (muted) {
      // Includes notes queued for later in a chord, even during suspension.
      for (const voice of active) voice.stop(now + 0.009);
      active.clear();
    }
  }

  function play(name) {
    if (!context || muted) return;
    const now = context.currentTime;
    const variation = 0.966 + Math.random() * 0.068;

    // Passing 'air' sweeps a band of noise instead of an oscillator.
    function sweep(type, from, to, duration, level, delay = 0, attack = 0.003) {
      const start = now + delay;
      const end = start + duration;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(level, start + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0002, end);
      envelope.connect(output);

      let voice, pitch;
      if (type === 'air') {
        voice = context.createBufferSource();
        voice.buffer = air;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.85;
        pitch = filter.frequency;
        voice.connect(filter).connect(envelope);
      } else {
        voice = context.createOscillator();
        voice.type = type;
        pitch = voice.frequency;
        voice.connect(envelope);
      }
      pitch.setValueAtTime(from, start);
      pitch.exponentialRampToValueAtTime(to, end);
      active.add(voice);
      voice.onended = () => active.delete(voice);
      if (type === 'air') voice.start(start, Math.random() * 0.42);
      else voice.start(start);
      voice.stop(end);
    }

    function chime(hz, delay, length, volume) {
      sweep('sine', hz * 1.008, hz, length, volume, delay, 0.006);
      sweep('sine', hz * 2.72, hz * 2.66, length * 0.36, volume * 0.27, delay);
    }

    switch (name) {
      case 'phone':
        for (const at of [0, 0.12, 0.48, 0.6]) {
          chime(736, at, 0.12, 0.078);
          chime(870, at, 0.15, 0.062);
        }
        break;
      case 'trip':
        sweep('air', 1450, 115, 0.27, 0.35);
        sweep('triangle', 105, 32, 0.58, 0.15);
        break;
      case 'bell':
        chime(1174.66, 0, 2.4, 0.14);
        chime(1760, 0.02, 1.7, 0.062);
        break;
      case 'short':
        chime(587.33, 0, 0.31, 0.105);
        break;
      case 'long':
        chime(880, 0, 1.55, 0.12);
        chime(440, 0, 1.15, 0.07);
        break;
      case 'jump':
        sweep('air', 530, 1720, 0.13, 0.33);
        sweep('triangle', 172 * variation, 650, 0.19, 0.18, 0.006, 0.021);
        break;
      case 'step':
        sweep('air', 920 * variation, 320, 0.061, 0.12);
        sweep('sine', 119 * variation, 62, 0.048, 0.075);
        break;
      case 'land':
        sweep('sine', 146 * variation, 49, 0.135, 0.34);
        sweep('air', 1060, 250, 0.15, 0.43, 0.006);
        sweep('air', 2000, 920, 0.075, 0.12, 0.038);
        break;
      case 'dash':
        sweep('air', 280 * variation, 1850, 0.19, 0.54, 0, 0.025);
        sweep('air', 1220, 240, 0.16, 0.37, 0.046, 0.014);
        break;
      case 'slash':
        sweep('air', 3590 * variation, 190, 0.15, 0.58, 0, 0.017);
        sweep('triangle', 260 * variation, 62, 0.14, 0.21, 0.015, 0.018);
        sweep('sine', 1370, 980, 0.12, 0.063, 0.032);
        break;
      case 'rise':
        sweep('air', 490, 3580, 0.186, 0.61, 0, 0.033);
        sweep('triangle', 126, 710, 0.235, 0.24, 0, 0.037);
        chime(1175, 0.046, 0.14, 0.087);
        break;
      case 'thrust':
        sweep('air', 350, 3240, 0.137, 0.54, 0.022, 0.036);
        sweep('sine', 176, 52, 0.205, 0.39, 0.059, 0.006);
        chime(1479.98, 0.072, 0.21, 0.088);
        break;
      case 'magic':
        sweep('air', 370, 2150, 0.42, 0.41, 0, 0.088);
        sweep('sine', 196, 784, 0.35, 0.18, 0, 0.055);
        [587.33, 880, 1174.66, 1318.51].forEach((hz, i) => chime(hz, i * 0.042, 0.36, 0.119));
        break;
      case 'crush':
        sweep('air', 2840 * variation, 195, 0.135, 0.68);
        sweep('sine', 163, 41, 0.159, 0.63);
        sweep('triangle', 87, 53, 0.104, 0.31, 0.026);
        chime(1318 * variation, 0.009, 0.17, 0.12);
        break;
      case 'hit':
        sweep('air', 2130 * variation, 370, 0.094, 0.67);
        sweep('triangle', 182 * variation, 53, 0.138, 0.48);
        chime(923 * variation, 0.005, 0.123, 0.107);
        break;
      case 'cold':
        sweep('air', 2920, 460, 0.27, 0.39);
        sweep('sine', 210, 65, 0.189, 0.34);
        [1568, 1175, 2093, 1760, 880].forEach((hz, i) =>
          chime(hz * variation, i * 0.026, 0.29, 0.11 - 0.012 * i)
        );
        break;
      case 'hurt':
        sweep('air', 860, 110, 0.165, 0.68);
        sweep('triangle', 369, 77, 0.224, 0.28);
        sweep('triangle', 293, 64, 0.244, 0.22, 0.012);
        break;
      case 'down':
        sweep('sine', 161, 37, 0.36, 0.4, 0, 0.022);
        sweep('air', 1560, 124, 0.47, 0.49, 0.021, 0.047);
        chime(587.33, 0.086, 0.43, 0.094);
        break;
      case 'win':
        [440, 587.33, 739.99, 880, 1174.66].forEach((hz, i) => chime(hz, i * 0.078, 0.53, 0.179));
        sweep('triangle', 293.66, 293.66, 0.55, 0.178, 0.31, 0.017);
        break;
      case 'lose':
        [440, 349.23, 293.66, 220].forEach((hz, i) => {
          sweep('triangle', hz, hz * 0.972, 0.62, 0.194, i * 0.142, 0.024);
          sweep('sine', hz / 2, hz / 2, 0.77, 0.159, i * 0.142, 0.022);
        });
        break;
    }
  }
  return { start, play, mute, scene, volume };
}
