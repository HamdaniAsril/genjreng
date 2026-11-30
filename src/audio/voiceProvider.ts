import type { AudioEngine } from './engine';
import { GuitarVoice } from './guitarVoice';
import { SAMPLE_TABLE, loadSampleBank, type SampleBank, type SampleInfo } from './samples';
import { SynthBank } from './synth';

export interface SampleStatus {
  state: 'idle' | 'loading' | 'ready' | 'failed';
  done: number;
  total: number;
}

type Loader = (
  ctx: BaseAudioContext,
  baseUrl: string,
  table: readonly SampleInfo[],
  onProgress?: (done: number, total: number) => void,
) => Promise<SampleBank>;

/**
 * Membuat GuitarVoice sekali (setelah unlock), langsung bisa bunyi lewat SynthBank,
 * sementara rekaman nilon dimuat di latar. Kalau pemuatan gagal, tetap SynthBank: diam-diam, hanya console.warn.
 */
export class VoiceProvider {
  private voice: GuitarVoice | null = null;
  private status: SampleStatus = { state: 'idle', done: 0, total: SAMPLE_TABLE.length };
  private listeners = new Set<(s: SampleStatus) => void>();

  constructor(
    private readonly engine: AudioEngine,
    private readonly baseUrl = 'audio/nilon/',
    private readonly load: Loader = loadSampleBank,
  ) {}

  getVoice(): GuitarVoice {
    if (this.voice) return this.voice;
    const ctx = this.engine.ctx;
    const voice = new GuitarVoice(this.engine, new SynthBank(ctx));
    this.voice = voice;
    this.set({ state: 'loading', done: 0 });
    this.load(ctx, this.baseUrl, SAMPLE_TABLE, (done) => this.set({ done }))
      .then((bank) => {
        voice.setSampleBank(bank);
        this.set({ state: 'ready', done: this.status.total });
      })
      .catch((err) => {
        console.warn('Rekaman nilon tidak termuat, memakai bunyi cadangan.', err);
        this.set({ state: 'failed' });
      });
    return voice;
  }

  sampleStatus(): SampleStatus {
    return { ...this.status };
  }

  onSampleStatus(fn: (s: SampleStatus) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private set(p: Partial<SampleStatus>): void {
    this.status = { ...this.status, ...p };
    for (const fn of [...this.listeners]) fn({ ...this.status });
  }
}
