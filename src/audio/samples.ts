import type { SampleInfo } from './sampleTable';

export type { SampleInfo };
export { SAMPLE_TABLE } from './sampleTable';

export interface LoadedSample extends SampleInfo {
  buffer: AudioBuffer;
  onsetS: number;
  norm: number;
}

/** Awal bunyi (sampel pertama di atas 10% puncak, minus 4 ms) dan pengali normalisasi ke puncak 0,8. */
export function analyzeBuffer(data: Float32Array, sampleRate: number): { onsetS: number; norm: number } {
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
  }
  let i = 0;
  while (i < data.length && Math.abs(data[i]) <= 0.1 * peak) i++;
  return { onsetS: Math.max(0, i / sampleRate - 0.004), norm: peak > 0 ? 0.8 / peak : 1 };
}

/** Rekaman dengan selisih |log2| terkecil terhadap nada target. */
export function nearestSample<T extends SampleInfo>(table: readonly T[], targetHz: number): T {
  let best = table[0];
  let bd = Infinity;
  for (const s of table) {
    const d = Math.abs(Math.log2(targetHz / s.hz));
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

export class SampleBank {
  constructor(private readonly samples: readonly LoadedSample[]) {}

  pick(targetHz: number): { sample: LoadedSample; rate: number } {
    const sample = nearestSample(this.samples, targetHz);
    return { sample, rate: targetHz / sample.hz };
  }
}

function decode(ctx: BaseAudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    // Safari lama hanya mengenal bentuk callback; yang baru mengembalikan Promise.
    const p = ctx.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });
}

export async function loadSampleBank(
  ctx: BaseAudioContext,
  baseUrl: string,
  table: readonly SampleInfo[],
  onProgress?: (done: number, total: number) => void,
): Promise<SampleBank> {
  let done = 0;
  const loaded = await Promise.all(table.map(async (info) => {
    try {
      const res = await fetch(baseUrl + info.file);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = await decode(ctx, await res.arrayBuffer());
      const sample: LoadedSample = { ...info, buffer, ...analyzeBuffer(buffer.getChannelData(0), buffer.sampleRate) };
      onProgress?.(++done, table.length);
      return sample;
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      throw new Error(`Rekaman ${info.file} gagal dimuat: ${why}`);
    }
  }));
  return new SampleBank(loaded);
}
