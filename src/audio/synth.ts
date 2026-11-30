import type { StrIdx } from '../music/theory';
import { fretHz } from '../music/theory';

export interface Flavor { S: number; noiseLP: number; pick: number; t60: number; dur: number }

/** Rasa C dari halaman tes: lembut dan redup, mirip nilon. */
export const FLAVOR_C: Flavor = { S: 0.5, noiseLP: 0.6, pick: 0.22, t60: 2.6, dur: 2.8 };

export const SYNTH_RATE = 32000;

/**
 * Senar dipetik ala Karplus-Strong: derau awal berputar di jalur tunda sepanjang satu periode,
 * diredam sedikit tiap putaran. Allpass pecahan menjaga nada tetap pas.
 */
export function renderPluck(
  freq: number,
  sampleRate: number,
  flavor: Flavor = FLAVOR_C,
  rand: () => number = Math.random,
): Float32Array {
  const len = Math.floor(sampleRate * flavor.dur);
  const out = new Float32Array(len);
  const S = flavor.S;
  const P = sampleRate / freq;
  let N = Math.floor(P - S);
  let d = P - S - N;
  if (d < 0.1) { N -= 1; d += 1; }
  const C = (1 - d) / (1 + d);
  const t60 = flavor.t60 * Math.pow(82.4 / freq, 0.4);
  const g = Math.pow(10, -3 / (t60 * freq));
  const w = (2 * Math.PI * freq) / sampleRate;
  const Ha = Math.sqrt((1 - S) * (1 - S) + S * S + 2 * S * (1 - S) * Math.cos(w));
  const rho = Math.min(0.9999, g / Ha);

  const exc = new Float32Array(N);
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp += ((rand() * 2 - 1) - lp) * (1 - flavor.noiseLP);
    exc[i] = lp;
  }
  const buf = new Float32Array(N);
  if (flavor.pick > 0) {
    const k = Math.max(1, Math.round(flavor.pick * N));
    for (let i = 0; i < N; i++) buf[i] = exc[i] - exc[(i - k + N) % N];
  } else {
    buf.set(exc);
  }
  let mean = 0;
  for (let i = 0; i < N; i++) mean += buf[i];
  mean /= N;
  let peak = 0;
  for (let i = 0; i < N; i++) { buf[i] -= mean; peak = Math.max(peak, Math.abs(buf[i])); }
  const norm = peak > 0 ? 1 / peak : 1;
  for (let i = 0; i < N; i++) buf[i] *= norm;

  let idx = 0, prev = 0, apX = 0, apY = 0;
  for (let n = 0; n < len; n++) {
    const x = buf[idx];
    out[n] = x;
    const l = (1 - S) * x + S * prev;
    prev = x;
    const y = C * l + apX - C * apY;
    apX = l; apY = y;
    buf[idx] = y * rho;
    if (++idx === N) idx = 0;
  }
  const fade = Math.floor(sampleRate * 0.08);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  return out;
}

/** Bunyi cadangan: buffer Karplus-Strong per senar dan fret, dibuat saat pertama diminta lalu disimpan. */
export class SynthBank {
  private cache = new Map<string, AudioBuffer>();

  constructor(private readonly ctx: BaseAudioContext) {}

  buffer(i: StrIdx, fret: number): AudioBuffer {
    const key = `${i}:${fret}`;
    let b = this.cache.get(key);
    if (!b) {
      const data = renderPluck(fretHz(i, fret), SYNTH_RATE);
      b = this.ctx.createBuffer(1, data.length, SYNTH_RATE);
      b.getChannelData(0).set(data);
      this.cache.set(key, b);
    }
    return b;
  }
}
