export interface PitchResult {
  hz: number | null;
  clarity: number;
  rms: number;
}

export interface PitchOptions {
  minHz?: number;
  maxHz?: number;
  threshold?: number;
}

const SILENCE_RMS = 0.005;
const MAX_ACCEPTED_D = 0.3;

/** Deteksi nada dasar dengan YIN. Mengembalikan hz = null bila hening atau tidak yakin. */
export function detectPitch(
  buf: Float32Array,
  sampleRate: number,
  opts: PitchOptions = {},
): PitchResult {
  const minHz = opts.minHz ?? 70;
  const maxHz = opts.maxHz ?? 1000;
  const threshold = opts.threshold ?? 0.12;

  let sumSq = 0;
  for (let i = 0; i < buf.length; i++) sumSq += buf[i] * buf[i];
  const rms = buf.length > 0 ? Math.sqrt(sumSq / buf.length) : 0;
  if (rms < SILENCE_RMS) return { hz: null, clarity: 0, rms };

  const W = Math.floor(buf.length / 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / maxHz));
  const tauMax = Math.min(W - 1, Math.ceil(sampleRate / minHz));
  if (tauMax <= tauMin + 1) return { hz: null, clarity: 0, rms };

  // d'(tau): selisih ternormalisasi rata-rata kumulatif, tau = 0..tauMax+1
  const dp = new Float32Array(tauMax + 2);
  dp[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax + 1 && tau + W <= buf.length; tau++) {
    let d = 0;
    for (let j = 0; j < W; j++) {
      const diff = buf[j] - buf[j + tau];
      d += diff * diff;
    }
    running += d;
    dp[tau] = running > 0 ? (d * tau) / running : 1;
  }

  let best = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (dp[tau] < threshold) {
      while (tau + 1 <= tauMax && dp[tau + 1] < dp[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    let min = Infinity;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (dp[tau] < min) {
        min = dp[tau];
        best = tau;
      }
    }
  }

  const dBest = dp[best];
  if (dBest > MAX_ACCEPTED_D) return { hz: null, clarity: Math.max(0, 1 - dBest), rms };

  // interpolasi parabola di sekitar lembah
  let refined = best;
  if (best > 1 && best < tauMax + 1) {
    const a = dp[best - 1];
    const b = dp[best];
    const c = dp[best + 1];
    const denom = a - 2 * b + c;
    if (denom !== 0) refined = best + (a - c) / (2 * denom);
  }
  return { hz: sampleRate / refined, clarity: 1 - dBest, rms };
}
