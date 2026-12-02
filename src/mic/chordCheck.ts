import { chordPitchClasses, type ChordShape } from '../music/chords';
import { OnsetDetector } from './onset';

// ---- Genjreng sekali: dinilai dari chroma ----

export type StrumVerdict = 'bersih' | 'kurang' | 'tidakYakin';

const PRESENT = 0.25;
const EXTRA_MAX = 0.45;
const TONAL_MIN = 0.6;
const MIN_PRESENT_FOR_KURANG = 2;

/** Menilai satu genjrengan dari chroma-nya. Ragu → 'tidakYakin' (layar diam). */
export function judgeStrum(chroma: Float64Array, c: ChordShape): StrumVerdict {
  let max = 0;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += chroma[i];
    if (chroma[i] > max) max = chroma[i];
  }
  if (!(max > 0)) return 'tidakYakin';
  const sorted = Array.from(chroma).sort((a, b) => b - a);
  if ((sorted[0] + sorted[1] + sorted[2]) / sum < TONAL_MIN) return 'tidakYakin';

  const tones = chordPitchClasses(c);
  let present = 0;
  let extra = 0;
  for (let pc = 0; pc < 12; pc++) {
    const v = chroma[pc] / max;
    if (tones.has(pc)) {
      if (v >= PRESENT) present++;
    } else if (v > extra) extra = v;
  }
  const missing = present < tones.size;
  if (!missing && extra < EXTRA_MAX) return 'bersih';
  // Satu nada kuat saja (mis. vokal orang berbicara) bisa lolos TONAL_MIN: 'kurang' butuh ≥ 2 nada kunci.
  if (missing) return present >= MIN_PRESENT_FOR_KURANG ? 'kurang' : 'tidakYakin';
  return 'tidakYakin';
}

/** Selisih skor minimum antara kunci terbaik dan kedua; lebih dekat dari ini = ragu, layar diam. */
const DETECT_MARGIN = 0.05;

/**
 * Kunci yang nadanya sama persis (mis. Asus2 = Esus4, D#sus4 = G#sus2) tidak bisa dibedakan mikrofon. Sisakan satu
 * kunci per himpunan nada; `prefer` (kunci yang sedang dipelajari) didahulukan supaya genjrengannya tetap cocok.
 */
export function distinctChords(chords: readonly ChordShape[], prefer?: ChordShape): ChordShape[] {
  const key = (c: ChordShape) => [...chordPitchClasses(c)].sort((a, b) => a - b).join(',');
  const kept = new Map<string, ChordShape>();
  if (prefer) kept.set(key(prefer), prefer);
  for (const c of chords) if (!kept.has(key(c))) kept.set(key(c), c);
  return [...kept.values()];
}

/**
 * Kunci mana yang terdengar dari chroma satu genjrengan, di antara `chords`. Hanya kunci yang 'bersih' (semua nadanya
 * ada, nada lain lemah) yang dihitung; skornya = nada kunci terlemah − nada lain terkuat. Tidak ada yang bersih, atau
 * dua kunci hampir sama kuat → null (layar diam: masukan mikrofon adalah info, bukan nilai).
 */
export function detectChord(chroma: Float64Array, chords: readonly ChordShape[]): ChordShape | null {
  let max = 0;
  for (let i = 0; i < 12; i++) if (chroma[i] > max) max = chroma[i];
  if (!(max > 0)) return null;
  let best: ChordShape | null = null;
  let bestScore = -Infinity;
  let second = -Infinity;
  for (const c of chords) {
    if (judgeStrum(chroma, c) !== 'bersih') continue;
    const tones = chordPitchClasses(c);
    let weakest = Infinity;
    let extra = 0;
    for (let pc = 0; pc < 12; pc++) {
      const v = chroma[pc] / max;
      if (tones.has(pc)) weakest = Math.min(weakest, v);
      else extra = Math.max(extra, v);
    }
    const score = weakest - extra;
    if (score > bestScore) {
      second = bestScore;
      bestScore = score;
      best = c;
    } else if (score > second) second = score;
  }
  if (!best || bestScore - second < DETECT_MARGIN) return null;
  return best;
}

const WINDOW_START_S = 0.08;
const WINDOW_END_S = 0.8;

/** Menunggu satu genjrengan, merata-ratakan chroma 0,08–0,8 s setelahnya, lalu mengenali kuncinya sekali. */
export class StrumListener {
  private readonly onset = new OnsetDetector();
  private onsetT: number | null = null;
  private readonly sum = new Float64Array(12);
  private frames = 0;

  /** `chords`: kunci yang mungkin terdengar (semua kunci di aplikasi). */
  constructor(private readonly chords: readonly ChordShape[]) {}

  /** Apakah frame pada waktu `t` masuk jendela penilaian (layar boleh melewatkan hitungan chroma kalau tidak). */
  wantsChroma(t: number): boolean {
    if (this.onsetT === null) return false;
    const dt = t - this.onsetT;
    return dt >= WINDOW_START_S && dt <= WINDOW_END_S;
  }

  /** true sejak genjrengan terdeteksi sampai dinilai. */
  get triggered(): boolean {
    return this.onsetT !== null;
  }

  /** Mengembalikan kunci yang terdengar sekali per genjrengan; selain itu null (termasuk saat tidak yakin). */
  push(f: { t: number; rms: number; chroma: Float64Array }): ChordShape | null {
    const isOnset = this.onset.push(f.t, f.rms);
    if (this.onsetT === null) {
      if (isOnset) {
        this.onsetT = f.t;
        this.sum.fill(0);
        this.frames = 0;
      }
      return null;
    }
    if (this.wantsChroma(f.t)) {
      for (let i = 0; i < 12; i++) this.sum[i] += f.chroma[i];
      this.frames++;
    }
    if (f.t - this.onsetT < WINDOW_END_S) return null;
    this.onsetT = null;
    if (this.frames === 0) return null;
    return detectChord(this.sum, this.chords);
  }
}
