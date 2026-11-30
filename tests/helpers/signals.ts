export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Derau putih seragam di [-amp, amp], deterministik menurut seed. */
export function whiteNoise(n: number, amp: number, seed: number): Float32Array {
  const rnd = mulberry32(seed);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (rnd() * 2 - 1) * amp;
  return out;
}

/**
 * Nada sintetis: jumlah harmonik (amplitudo relatif per harmonik) dinormalkan
 * sehingga puncaknya sekitar 0.5, ditambah derau putih beramplitudo `noise`.
 */
export function tone(
  hz: number,
  sampleRate: number,
  n: number,
  harmonics: number[] = [1, 0.5, 0.3, 0.2],
  noise = 0,
  seed = 1,
): Float32Array {
  const out = new Float32Array(n);
  const norm = 0.5 / harmonics.reduce((s, a) => s + Math.abs(a), 0);
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (let h = 0; h < harmonics.length; h++) {
      v += harmonics[h] * Math.sin((2 * Math.PI * hz * (h + 1) * i) / sampleRate);
    }
    out[i] = v * norm;
  }
  if (noise > 0) {
    const nz = whiteNoise(n, noise, seed);
    for (let i = 0; i < n; i++) out[i] += nz[i];
  }
  return out;
}
