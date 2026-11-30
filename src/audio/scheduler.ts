export interface SchedulerTimers {
  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;
}

/**
 * Penjadwal langkah seperdelapan nada dengan lookahead. `tick()` dipanggil oleh interval, dan menjadwalkan
 * langkah yang jatuh dalam `lookaheadS` ke depan. Langkah yang sudah lewat lebih dari 0.05 detik
 * (misalnya setelah layar terkunci) dilompati supaya tidak ada serbuan bunyi, tetap di atas grid ketukan.
 */
export class StepScheduler {
  private readonly lookaheadS: number;
  private readonly intervalMs: number;
  private bpm = 60;
  private nextTime = 0;
  private step = 0;
  private onStep: ((step: number, time: number) => void) | null = null;
  private handle: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly clock: () => number,
    private readonly timers: SchedulerTimers,
    opts: { lookaheadS?: number; intervalMs?: number } = {},
  ) {
    this.lookaheadS = opts.lookaheadS ?? 0.12;
    this.intervalMs = opts.intervalMs ?? 25;
  }

  get running(): boolean {
    return this.handle !== null;
  }

  start(bpm: number, startTime: number, onStep: (step: number, time: number) => void): void {
    this.stop();
    this.bpm = bpm;
    this.nextTime = startTime;
    this.step = 0;
    this.onStep = onStep;
    this.handle = this.timers.setInterval(() => this.tick(), this.intervalMs);
  }

  /** Berlaku mulai langkah berikutnya. */
  setBpm(bpm: number): void {
    this.bpm = bpm;
  }

  stop(): void {
    if (this.handle !== null) this.timers.clearInterval(this.handle);
    this.handle = null;
    this.onStep = null;
  }

  tick(): void {
    const onStep = this.onStep;
    if (!onStep) return;
    const now = this.clock();
    while (this.nextTime < now + this.lookaheadS) {
      if (this.nextTime >= now - 0.05) onStep(this.step, this.nextTime);
      this.step++;
      this.nextTime += 60 / this.bpm / 2;
    }
  }
}

/** Antrean gambar: dorong waktu audio, kosongkan dengan `now` = waktu audio yang sedang terdengar. */
export class VisualQueue {
  private items: { time: number; fn: () => void }[] = [];

  push(time: number, fn: () => void): void {
    this.items.push({ time, fn });
    this.items.sort((a, b) => a.time - b.time);
  }

  flush(now: number): void {
    while (this.items.length && this.items[0].time <= now) this.items.shift()!.fn();
  }
}
