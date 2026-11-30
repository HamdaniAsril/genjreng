import type { PitchResult } from './yin';

export type TunerState = 'menunggu' | 'rendah' | 'pas' | 'tinggi' | 'terlaluTinggi';

export interface TunerReading {
  state: TunerState;
  cents: number | null;
  needle: number | null;
  tuned: boolean;
}

const MIN_CLARITY = 0.9;
const MIN_RMS = 0.01;
const MAX_ABS_CENTS = 900;
const WINDOW = 5;
const WAIT_AFTER_S = 0.5;
const PAS_IN = 5;
const PAS_OUT = 8;
const TOO_HIGH_CENTS = 80;
const TOO_HIGH_HOLD_S = 0.6;
const TUNED_HOLD_S = 1.0;
const NEEDLE_MAX = 50;

/** Frame nada yang cukup jelas untuk dipakai (sama dengan saringan TunerModel). */
export function isClearPitch(f: PitchResult): f is PitchResult & { hz: number } {
  return f.hz !== null && f.clarity >= MIN_CLARITY && f.rms >= MIN_RMS;
}

const WAITING: TunerReading = { state: 'menunggu', cents: null, needle: null, tuned: false };

/** Mengubah frame nada menjadi status setem. Frame yang meragukan diabaikan: lebih baik diam daripada menyalahkan. */
export class TunerModel {
  private recent: number[] = [];
  private lastValidT = -Infinity;
  private inPas = false;
  private pasSince = 0;
  private highSince: number | null = null;
  private last: TunerReading = WAITING;
  /** Apakah frame terakhir yang di-push dipakai (nada jelas dan masuk akal). */
  lastAccepted = false;

  constructor(private targetHz: number) {}

  setTarget(hz: number): void {
    this.targetHz = hz;
    this.recent = [];
    this.lastValidT = -Infinity;
    this.inPas = false;
    this.highSince = null;
    this.last = WAITING;
  }

  push(f: { t: number } & PitchResult): TunerReading {
    const cents = f.hz === null ? NaN : 1200 * Math.log2(f.hz / this.targetHz);
    const valid = isClearPitch(f) && Math.abs(cents) <= MAX_ABS_CENTS;
    this.lastAccepted = valid;
    if (!valid) {
      if (f.t - this.lastValidT > WAIT_AFTER_S) this.reset();
      return this.last;
    }
    this.lastValidT = f.t;
    this.recent.push(cents);
    if (this.recent.length > WINDOW) this.recent.shift();
    const c = median(this.recent);

    if (this.inPas && Math.abs(c) > PAS_OUT) this.inPas = false;
    else if (!this.inPas && Math.abs(c) <= PAS_IN) {
      this.inPas = true;
      this.pasSince = f.t;
    }
    if (c > TOO_HIGH_CENTS) this.highSince ??= f.t;
    else this.highSince = null;

    let state: TunerState;
    if (this.inPas) state = 'pas';
    else if (c < 0) state = 'rendah';
    else if (this.highSince !== null && f.t - this.highSince >= TOO_HIGH_HOLD_S) state = 'terlaluTinggi';
    else state = 'tinggi';

    this.last = {
      state,
      cents: c,
      needle: Math.max(-NEEDLE_MAX, Math.min(NEEDLE_MAX, c)),
      tuned: this.inPas && f.t - this.pasSince >= TUNED_HOLD_S,
    };
    return this.last;
  }

  private reset(): void {
    this.recent = [];
    this.inPas = false;
    this.highSince = null;
    this.last = WAITING;
  }
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
}
