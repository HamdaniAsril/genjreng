import type { ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';

// Antarmuka tampilan gitar. Sengaja tanpa impor Three.js: diagram 2D (Tugas 11) memakai antarmuka yang sama.

export type CameraPreset = 'neck' | 'body';

export interface GuitarView {
  readonly kind: '3d' | '2d';
  /** Memindahkan kanvas ke `el` (satu kanvas sepanjang umur aplikasi). Selalu mulai dari sudut awal preset, tanpa putaran. */
  mount(el: HTMLElement): void;
  unmount(): void;
  setPreset(p: CameraPreset): void;
  showChord(c: ChordShape | null): void;
  setLeftHanded(on: boolean): void;
  /** `when` memakai jam audio (AudioContext.currentTime). */
  vibrate(i: StrIdx, fret: number, when: number): void;
  strumArrow(dir: 'D' | 'U', when: number): void;
  highlightString(i: StrIdx | null, tone?: 'aktif' | 'masalah'): void;
  dispose(): void;
}
