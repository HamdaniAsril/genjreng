import { StepScheduler, type SchedulerTimers } from '../audio/scheduler';
import type { ChordName } from '../music/chords';
import { COUNT_IN_BEATS, cellInfo, cellsPerBar, type CellInfo, type PracticeSpec } from './timeline';

export const MIN_BPM = 50;
export const MAX_BPM = 120;

export interface PracticeDeps {
  clock: () => number;
  timers: SchedulerTimers;
  strum(c: ChordName, dir: 'D' | 'U', when: number): void;
  tick(when: number, accent: boolean): void;
  atVisual(when: number, fn: () => void): void;
  wakeLock: { acquire(): Promise<void>; release(): void };
}

export interface PracticeCallbacks {
  onCountIn(n: 3 | 2 | 1): void;
  onCell(info: CellInfo): void;
  onBarsCompleted(bars: number): void;
}

function sanitize(bpm: number): number | null {
  if (!Number.isFinite(bpm) || bpm <= 0) return null;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
}

/**
 * Model waktu: penjadwal berjalan per seperdelapan nada. Langkah 0..5 adalah hitung mundur: langkah genap
 * (0, 2, 4) berbunyi tik tanpa aksen di t0, t0+beat, t0+2*beat dan memanggil onCountIn(3, 2, 1); langkah ganjil diam.
 * Sel 0 = langkah 6 = t0 + 3*beat. beat = 60/bpm, t0 = clock() + 0.1. Sel n = langkah 6+n.
 * Kunci bisa diganti saat berjalan (setChords): berlaku mulai sel yang dijadwalkan berikutnya, tanpa hitung mundur baru.
 * Ganti pola = stop() lalu controller baru.
 */
export class PracticeController {
  private readonly scheduler: StepScheduler;
  private exampleSound = true;
  private held = false;
  private run = 0;
  private bpm = 60;

  constructor(
    private spec: PracticeSpec,
    private readonly deps: PracticeDeps,
    private readonly cb: PracticeCallbacks,
  ) {
    this.scheduler = new StepScheduler(deps.clock, deps.timers);
  }

  get running(): boolean {
    return this.scheduler.running;
  }

  start(bpm: number, exampleSound: boolean): void {
    const safe = sanitize(bpm);
    if (safe === null) return;
    this.stop();
    this.exampleSound = exampleSound;
    const run = ++this.run;
    this.held = true;
    this.deps.wakeLock.acquire().catch(() => {});
    this.bpm = safe;
    const t0 = this.deps.clock() + 0.1;
    const countSteps = COUNT_IN_BEATS * 2;
    this.scheduler.start(safe, t0, (step, time) => {
      if (run !== this.run) return;
      if (step < countSteps) {
        if (step % 2 !== 0) return;
        this.deps.tick(time, false);
        const n = (COUNT_IN_BEATS - step / 2) as 3 | 2 | 1;
        this.deps.atVisual(time, () => {
          if (run === this.run) this.cb.onCountIn(n);
        });
        return;
      }
      const cell = step - countSteps;
      const info = cellInfo(this.spec, cell);
      if (info.tick) this.deps.tick(time, info.accent);
      if (info.stroke !== '' && this.exampleSound) this.deps.strum(info.chord, info.stroke, time);
      this.deps.atVisual(time, () => {
        if (run === this.run) this.cb.onCell(info);
      });
      const per = cellsPerBar(this.spec);
      if (cell % per === per - 1) {
        const bars = (cell + 1) / per;
        this.deps.atVisual(time + 30 / this.bpm, () => {
          if (run === this.run) this.cb.onBarsCompleted(bars);
        });
      }
    });
  }

  /** Berlaku mulai langkah berikutnya. */
  setBpm(bpm: number): void {
    const safe = sanitize(bpm);
    if (safe === null) return;
    this.bpm = safe;
    this.scheduler.setBpm(safe);
  }

  /** Ganti kunci tanpa berhenti: ketukan dan hitungan birama berlanjut, sel berikutnya memakai kunci baru. */
  setChords(chords: PracticeSpec['chords']): void {
    this.spec = { ...this.spec, chords };
  }

  setExampleSound(on: boolean): void {
    this.exampleSound = on;
  }

  stop(): void {
    this.run++;
    this.scheduler.stop();
    if (this.held) {
      this.held = false;
      this.deps.wakeLock.release();
    }
  }
}
