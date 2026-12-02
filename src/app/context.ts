import type { AudioEngine } from '../audio/engine';
import type { GuitarVoice } from '../audio/guitarVoice';
import type { MicInput } from '../mic/input';
import type { SampleStatus } from '../audio/voiceProvider';
import type { GuitarView } from '../guitar/view';
import type { ProgressStore, SettingsStore } from './storage';

export interface AppContext {
  navigate(hash: string): void;
  progress: ProgressStore;
  settings: SettingsStore;
  engine: AudioEngine;
  mic: MicInput;
  /** Hanya boleh dipanggil setelah engine.unlock(). Pertama kali memulai memuat rekaman; selama itu bunyi cadangan. */
  getVoice(): GuitarVoice;
  sampleStatus(): SampleStatus;
  onSampleStatus(fn: (s: SampleStatus) => void): () => void;
  /**
   * Satu GuitarView untuk seluruh aplikasi: gitar lucu 2D (src/guitar/cuteView.ts), mengikuti mode kidal.
   * Tidak pernah gagal. Layar cukup mount/unmount,
   * jangan dispose.
   */
  getView(): Promise<GuitarView>;
}
