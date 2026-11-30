import { mulberry32 } from './signals';

const FLOOR_DB = -100;
const SPREAD_BINS = 0.5;

/**
 * Spektrum dB sintetis (panjang fft/2, seperti getFloatFrequencyData). Setiap nada mengisi daya
 * `harmonics[k]` di harmonik ke-(k+1), disebar gaussian ke ±1 bin di sekitar posisinya. Lantai −100 dB.
 */
export function spectrumDb(
  freqs: number[],
  sr = 48000,
  fft = 8192,
  harmonics: number[] = [1, 0.5, 0.33, 0.25],
): Float32Array {
  const n = fft / 2;
  const binHz = sr / fft;
  const power = new Float64Array(n);
  for (const f of freqs) {
    harmonics.forEach((p, k) => {
      const pos = (f * (k + 1)) / binHz;
      const c = Math.round(pos);
      for (let b = c - 1; b <= c + 1; b++) {
        if (b < 0 || b >= n) continue;
        power[b] += p * Math.exp(-((b - pos) ** 2) / (2 * SPREAD_BINS ** 2));
      }
    });
  }
  const out = new Float32Array(n);
  for (let b = 0; b < n; b++) out[b] = Math.max(FLOOR_DB, 10 * Math.log10(power[b] || 1e-30));
  return out;
}

/** Spektrum derau rata sekitar −40 dB ±3, deterministik menurut seed. */
export function noiseDb(seed: number, n = 4096): Float32Array {
  const rnd = mulberry32(seed);
  const out = new Float32Array(n);
  for (let b = 0; b < n; b++) out[b] = -40 + (rnd() * 2 - 1) * 3;
  return out;
}
