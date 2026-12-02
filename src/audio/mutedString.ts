import { OPEN_STRING_HZ, type StrIdx } from '../music/theory';
import type { AudioEngine } from './engine';

// Bunyi senar yang diredam (senar ✕ ikut tergenjreng): "cek" pendek tanpa nada panjang, seperti senar yang disentuh
// jari tapi tidak ditekan. Dua lapis: derau pendek lewat filter (gesekan pick/jari di senar) dan nada rendah senar itu
// yang langsung mati. Senar tebal (6, 5) terdengar lebih "dug", senar tipis lebih "cek".

const NOISE_S = 0.05;
const NOISE_PEAK = 0.32;
const TONE_PEAK = 0.22;
const TONE_DECAY_TC_S = 0.018;
const TONE_LENGTH_S = 0.12;

const noise = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let b = noise.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate * NOISE_S)), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    noise.set(ctx, b);
  }
  return b;
}

/** Frekuensi tengah filter derau: senar tebal lebih rendah ("dug"), senar tipis lebih tinggi ("cek"). */
export function mutedNoiseHz(i: StrIdx): number {
  return 700 + i * 260;
}

/** Bunyi senar i yang diredam; `velocity` 0–1 dari kecepatan usapan. Diam kalau audio belum dibuka. */
export function playMutedString(engine: AudioEngine, i: StrIdx, when: number, velocity: number): void {
  if (!engine.running) return;
  const ctx = engine.ctx;
  const v = Math.min(1, Math.max(0.2, velocity));

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = mutedNoiseHz(i);
  band.Q.value = 1.1;
  const ng = ctx.createGain();
  ng.gain.value = NOISE_PEAK * v;
  src.connect(band);
  band.connect(ng);
  ng.connect(engine.output);
  src.start(when);

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(OPEN_STRING_HZ[i], when);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(0, when);
  tg.gain.linearRampToValueAtTime(TONE_PEAK * v, when + 0.003);
  tg.gain.setTargetAtTime(0, when + 0.003, TONE_DECAY_TC_S);
  osc.connect(tg);
  tg.connect(engine.output);
  osc.start(when);
  osc.stop(when + TONE_LENGTH_S);
  engine.noteSound();
}
