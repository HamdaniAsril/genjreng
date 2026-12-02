import type { ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';

// Antarmuka tampilan gitar. Sejak revamp 2026-12-03 satu-satunya pelaksananya gitar lucu 2D (src/guitar/cuteView.ts).

/**
 * 'neck' = leher sampai fret 3½ (4½ untuk kunci sampai fret 4), 'body' = badan (Belajar Genjreng), 'head' = kepala
 * gitar tegak (setem), 'upright' = badan gitar tegak dilihat dari depan (layar utama).
 */
export type CameraPreset = 'neck' | 'body' | 'head' | 'upright';

export interface StringLabelOptions {
  /** Dipanggil saat tombol nama nada senar i diketuk. */
  onTap(i: StrIdx): void;
  /** Senar yang sudah selesai (diberi tanda). */
  done: readonly StrIdx[];
  /** Nama nada tiap senar (urut StrIdx), sesuai jenis setem. */
  letters: readonly string[];
}

export interface GuitarView {
  /** Memindahkan gambar ke `el` (satu tampilan sepanjang umur aplikasi). */
  mount(el: HTMLElement): void;
  unmount(): void;
  setPreset(p: CameraPreset): void;
  showChord(c: ChordShape | null): void;
  /**
   * Menampilkan tombol nama nada di kenop penyetem kepala gitar (null = sembunyikan).
   * Senar yang disorot 'aktif' tombolnya ikut menyala.
   */
  showStringLabels(opts: StringLabelOptions | null): void;
  setLeftHanded(on: boolean): void;
  /** `when` memakai jam audio (AudioContext.currentTime). */
  vibrate(i: StrIdx, fret: number, when: number): void;
  strumArrow(dir: 'D' | 'U', when: number): void;
  highlightString(i: StrIdx | null, tone?: 'aktif' | 'masalah'): void;
  dispose(): void;
}
