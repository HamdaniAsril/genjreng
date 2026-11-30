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
   * Satu GuitarView untuk seluruh aplikasi (3D atau 2D, berganti sendiri menurut Pengaturan dan uji FPS).
   * Tidak pernah gagal: tanpa WebGL atau model tak termuat, hasilnya tampilan 2D. Layar cukup mount/unmount,
   * jangan dispose.
   */
  getView(): Promise<GuitarView>;
}
