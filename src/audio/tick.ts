import type { AudioEngine } from './engine';

// Bunyi "klik" slider pilihan (Belajar Chord): setiap kali pilihan lewat di tengah, terdengar klik pendek seperti gerigi
// penyetem gitar, jadi geseran terasa berundak. Untuk slider nada dasar, kliknya ditemani nada kecil setinggi nada
// dasar itu (A, A#, B, … makin tinggi), jadi menggeser terdengar seperti menyusuri tangga nada.
// Diam kalau audio belum dibuka atau mikrofon sedang mendengarkan (aplikasi tidak bersuara selama mikrofon menyala).

const CLICK_PEAK = 0.16;
const CLICK_S = 0.012;
const CLICK_HZ = 2600;
const NOTE_PEAK = 0.08;
const NOTE_ATTACK_S = 0.004;
const NOTE_DECAY_TC_S = 0.035;
const NOTE_LENGTH_S = 0.2;

const noise = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let b = noise.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate * CLICK_S)), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    noise.set(ctx, b);
  }
  return b;
}

/** Frekuensi nada kecil untuk nada dasar ke-k dalam urutan A, A#, …, G# (A4 = 440 Hz, naik setengah nada). */
export function tickNoteHz(k: number): number {
  return 440 * 2 ** (k / 12);
}

/** Klik slider; `hz` = nada kecil yang ikut berbunyi (opsional). */
export function playTick(engine: AudioEngine, hz?: number): void {
  if (!engine.running || engine.micActive) return;
  const ctx = engine.ctx;
  const t = ctx.currentTime + 0.004;

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = CLICK_HZ;
  band.Q.value = 1.3;
  const clickGain = ctx.createGain();
  clickGain.gain.value = CLICK_PEAK;
  src.connect(band);
  band.connect(clickGain);
  clickGain.connect(engine.output);
  src.start(t);

  if (hz) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(NOTE_PEAK, t + NOTE_ATTACK_S);
    g.gain.setTargetAtTime(0, t + NOTE_ATTACK_S, NOTE_DECAY_TC_S);
    osc.connect(g);
    g.connect(engine.output);
    osc.start(t);
    osc.stop(t + NOTE_LENGTH_S);
  }
  engine.noteSound();
}
