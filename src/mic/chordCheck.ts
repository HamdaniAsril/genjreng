import { chordPitchClasses, soundingNotes, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { OnsetDetector } from './onset';
import type { PitchResult } from './yin';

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

const WINDOW_START_S = 0.08;
const WINDOW_END_S = 0.8;

/** Menunggu satu genjrengan, merata-ratakan chroma 0,08–0,8 s setelahnya, lalu menilai sekali. */
export class StrumListener {
  private readonly onset = new OnsetDetector();
  private onsetT: number | null = null;
  private readonly sum = new Float64Array(12);
  private frames = 0;

  constructor(private readonly chord: ChordShape) {}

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

  /** Mengembalikan 'bersih' atau 'kurang' sekali per genjrengan; selain itu null (termasuk saat tidak yakin). */
  push(f: { t: number; rms: number; chroma: Float64Array }): StrumVerdict | null {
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
    const verdict = judgeStrum(this.sum, this.chord);
    return verdict === 'tidakYakin' ? null : verdict;
  }
}

// ---- Petik satu-satu: dinilai dari nada ----

export type PluckStatus = 'bunyi' | 'belumPas' | 'teredam';

const STABLE_CLARITY = 0.85;
const STABLE_S = 0.15;
const GOOD_CENTS = 60;
const OCTAVE_CENTS = 1200;
const MUFFLED_AFTER_S = 1.5;
const REPEATS = 2;

/** Memeriksa senar yang dibunyikan satu per satu, dari senar 6 ke senar 1. Tanpa petikan, tidak ada keluaran. */
export class PluckChecker {
  readonly order: StrIdx[];
  private readonly expectedHz = new Map<StrIdx, number>();
  private readonly onset = new OnsetDetector();
  private readonly res = new Map<StrIdx, PluckStatus>();
  private pos = 0;
  private pluckT: number | null = null;
  private stableSince: number | null = null;
  private stableHz: number[] = [];
  private misses = 0;
  private muffles = 0;

  constructor(c: ChordShape) {
    const notes = soundingNotes(c);
    this.order = notes.map((n) => n.idx);
    for (const n of notes) this.expectedHz.set(n.idx, n.hz);
  }

  current(): StrIdx | null {
    return this.order[this.pos] ?? null;
  }

  push(f: { t: number } & PitchResult): { i: StrIdx; status: PluckStatus } | null {
    const isOnset = this.onset.push(f.t, f.rms);
    const i = this.current();
    if (i === null) return null;
    if (isOnset) {
      // Petikan baru memulai ulang jendela; petikan sebelumnya tidak dinilai (teredam hanya lewat batas 1,5 s).
      this.pluckT = f.t;
      this.stableSince = null;
    }
    if (this.pluckT === null) return null;

    if (f.hz !== null && f.clarity >= STABLE_CLARITY) {
      if (this.stableSince === null) {
        this.stableSince = f.t;
        this.stableHz = [];
      }
      this.stableHz.push(f.hz);
      if (f.t - this.stableSince >= STABLE_S) return this.judge(i, median(this.stableHz));
    } else {
      this.stableSince = null;
    }
    if (f.t - this.pluckT > MUFFLED_AFTER_S) return this.muffled(i);
    return null;
  }

  skip(): void {
    if (this.current() === null) return;
    this.pos++;
    this.resetPluck();
    this.misses = this.muffles = 0;
  }

  results(): ReadonlyMap<StrIdx, PluckStatus> {
    return this.res;
  }

  private judge(i: StrIdx, hz: number): { i: StrIdx; status: PluckStatus } | null {
    this.resetPluck();
    this.muffles = 0;
    const cents = Math.abs(1200 * Math.log2(hz / this.expectedHz.get(i)!));
    if (cents <= GOOD_CENTS || Math.abs(cents - OCTAVE_CENTS) <= GOOD_CENTS) {
      this.res.set(i, 'bunyi');
      this.pos++;
      this.misses = 0;
      return { i, status: 'bunyi' };
    }
    if (++this.misses < REPEATS) return null;
    this.misses = 0;
    this.res.set(i, 'belumPas');
    return { i, status: 'belumPas' };
  }

  private muffled(i: StrIdx): { i: StrIdx; status: PluckStatus } | null {
    this.resetPluck();
    this.misses = 0;
    if (++this.muffles < REPEATS) return null;
    this.muffles = 0;
    this.res.set(i, 'teredam');
    return { i, status: 'teredam' };
  }

  private resetPluck(): void {
    this.pluckT = null;
    this.stableSince = null;
  }
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
}
