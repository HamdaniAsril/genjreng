import type { AudioEngine } from '../audio/engine';

export type MicError = 'ditolak' | 'tidakAda' | 'tidakDidukung' | 'lainnya';
/** `code`: nama galat asli dari browser (mis. NotReadableError), untuk ditampilkan kecil sebagai bantuan diagnosis. */
export type MicResult = { ok: true } | { ok: false; error: MicError | 'dibatalkan'; code?: string };
type Gum = (c: MediaStreamConstraints) => Promise<MediaStream>;

const RAW_AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

function mapError(e: unknown): MicError {
  const name = (e as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'ditolak';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'tidakAda';
  return 'lainnya';
}

/**
 * Masukan mikrofon mentah (tanpa pembatal gema/derau/AGC) ke dua analyser: gelombang (4096) dan spektrum (8192).
 * `start()` harus dipanggil di dalam ketukan, setelah `engine.unlock()` mulai dipanggil di ketukan yang sama.
 */
export class MicInput {
  private stream: MediaStream | null = null;
  private source: AudioNode | null = null;
  private timeAn: AnalyserNode | null = null;
  private freqAn: AnalyserNode | null = null;
  private pending: Promise<MicResult> | null = null;
  private pendingGen = -1;
  private gen = 0; // naik setiap stop(): start yang belum selesai menjadi basi dan dibatalkan
  sampleRate = 48000;

  constructor(
    private readonly engine: AudioEngine,
    private readonly gum?: Gum,
  ) {}

  get active(): boolean {
    return this.stream !== null;
  }

  start(): Promise<MicResult> {
    if (this.stream) return Promise.resolve({ ok: true });
    if (!this.pending || this.pendingGen !== this.gen) {
      const gen = this.gen;
      const p: Promise<MicResult> = this.open(gen).finally(() => {
        if (this.pending === p) this.pending = null;
      });
      this.pending = p;
      this.pendingGen = gen;
    }
    return this.pending;
  }

  private async open(gen: number): Promise<MicResult> {
    if (!this.gum) return { ok: false, error: 'tidakDidukung' };
    let stream: MediaStream | null = null;
    try {
      // Sesi audio iPhone harus bisa merekam dulu, kalau tidak getUserMedia ditolak (InvalidStateError).
      this.engine.prepareCapture(true);
      // getUserMedia dipanggil sebelum await apa pun supaya iOS menganggapnya dari ketukan pemakai.
      const asked = this.gum({ audio: RAW_AUDIO });
      const ctx = this.engine.ctx;
      try {
        stream = await asked;
      } catch (e) {
        // Cadangan untuk browser iPhone yang mengatur sesi audionya sendiri (mis. Arc): sesi 'auto', coba sekali lagi.
        if ((e as { name?: string } | null)?.name !== 'InvalidStateError') throw e;
        this.engine.prepareCapture('auto');
        stream = await this.gum({ audio: RAW_AUDIO });
      }
      if (gen !== this.gen) {
        stream.getTracks().forEach((t) => t.stop());
        this.engine.prepareCapture(false);
        return { ok: false, error: 'dibatalkan' };
      }
      const source = ctx.createMediaStreamSource(stream);
      const timeAn = ctx.createAnalyser();
      timeAn.fftSize = 4096;
      timeAn.smoothingTimeConstant = 0;
      const freqAn = ctx.createAnalyser();
      freqAn.fftSize = 8192;
      freqAn.smoothingTimeConstant = 0.5;
      source.connect(timeAn);
      source.connect(freqAn);
      this.stream = stream;
      this.source = source;
      this.timeAn = timeAn;
      this.freqAn = freqAn;
      this.sampleRate = ctx.sampleRate;
      this.engine.setMicActive(true);
      return { ok: true };
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      this.engine.prepareCapture(false);
      const error = mapError(e);
      const code = (e as { name?: string } | null)?.name;
      return error === 'lainnya' && code ? { ok: false, error, code } : { ok: false, error };
    }
  }

  stop(): void {
    this.gen++;
    const stream = this.stream;
    if (!stream) return;
    this.stream = null;
    this.source?.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    this.source = this.timeAn = this.freqAn = null;
    this.engine.setMicActive(false);
  }

  readTimeDomain(buf: Float32Array): void {
    this.timeAn?.getFloatTimeDomainData(buf as Float32Array<ArrayBuffer>);
  }

  readSpectrumDb(buf: Float32Array): void {
    this.freqAn?.getFloatFrequencyData(buf as Float32Array<ArrayBuffer>);
  }
}
