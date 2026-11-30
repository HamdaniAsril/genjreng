import { pitchClassOfHz } from '../music/theory';

/**
 * Vektor chroma (12 kelas nada, C = 0) dari spektrum dB. Setiap bin di [minHz, maxHz] diubah ke daya linear
 * lalu dijumlahkan ke kelas nadanya; hasilnya dinormalisasi sehingga maksimumnya 1 (semua nol kalau hening).
 * `out` boleh diberikan supaya loop per frame tidak membuat array baru.
 */
export function chromaFromSpectrum(
  db: Float32Array,
  sampleRate: number,
  fftSize: number,
  minHz = 75,
  maxHz = 1400,
  out: Float64Array = new Float64Array(12),
): Float64Array {
  out.fill(0);
  const binHz = sampleRate / fftSize;
  const first = Math.max(1, Math.ceil(minHz / binHz));
  const last = Math.min(db.length - 1, Math.floor(maxHz / binHz));
  for (let k = first; k <= last; k++) {
    const p = 10 ** (db[k] / 10);
    if (p > 0 && Number.isFinite(p)) out[pitchClassOfHz(k * binHz)] += p;
  }
  let max = 0;
  for (let i = 0; i < 12; i++) if (out[i] > max) max = out[i];
  if (max > 0) for (let i = 0; i < 12; i++) out[i] /= max;
  return out;
}
