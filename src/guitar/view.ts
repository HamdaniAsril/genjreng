import type { ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';

// Antarmuka tampilan gitar. Sengaja tanpa impor Three.js: diagram 2D (Tugas 11) memakai antarmuka yang sama.

/** 'neck' = leher sampai fret 3½, 'body' = lubang suara beserta ruang panah genjreng, 'head' = kepala gitar dari depan, ujungnya ke atas. */
export type CameraPreset = 'neck' | 'body' | 'head';

export interface StringLabelOptions {
  /** Dipanggil saat tombol nama nada senar i diketuk. */
  onTap(i: StrIdx): void;
  /** Senar yang sudah selesai (diberi tanda). */
  done: readonly StrIdx[];
  /** Nama nada tiap senar (urut StrIdx), sesuai jenis setem. */
  letters: readonly string[];
}

export interface GuitarView {
  readonly kind: '3d' | '2d';
  /** Memindahkan kanvas ke `el` (satu kanvas sepanjang umur aplikasi). Selalu mulai dari sudut awal preset, tanpa putaran. */
  mount(el: HTMLElement): void;
  unmount(): void;
  setPreset(p: CameraPreset): void;
  showChord(c: ChordShape | null): void;
  /**
   * Menampilkan tombol nama nada senar terbuka di tengah lubang suara (null = sembunyikan).
   * Selama menyala, tanda chord ✕/○ disembunyikan. Senar yang disorot 'aktif' tombolnya ikut menyala.
   */
  showStringLabels(opts: StringLabelOptions | null): void;
  setLeftHanded(on: boolean): void;
  /** `when` memakai jam audio (AudioContext.currentTime). */
  vibrate(i: StrIdx, fret: number, when: number): void;
  strumArrow(dir: 'D' | 'U', when: number): void;
  highlightString(i: StrIdx | null, tone?: 'aktif' | 'masalah'): void;
  dispose(): void;
}

export type ViewMode = 'otomatis' | '3d' | '2d';

/**
 * Pilihan tampilan. `avgFps` null berarti belum diukur. Pada peluncuran, `autoFellBack: true`
 * (hasil uji FPS sebelumnya) menang atas hitungan ini: pemanggil langsung memilih 2D tanpa memanggilnya.
 */
export function decideView(mode: ViewMode, webgl: boolean, avgFps: number | null): '3d' | '2d' {
  if (mode !== 'otomatis') return mode;
  if (!webgl) return '2d';
  if (avgFps !== null && avgFps < 24) return '2d';
  return '3d';
}

/** Pengaturan yang ditulis saat pemakai memilih "Tampilan gitar": pilihan baru selalu mereset jatuh-otomatis. */
export function viewChoicePatch(mode: ViewMode): { view: ViewMode; autoFellBack: false } {
  return { view: mode, autoFellBack: false };
}

interface ProbeCanvas {
  getContext(id: string): unknown;
}

/** Mencoba membuat konteks WebGL di kanvas buangan. `create` bisa diganti di tes. */
export function detectWebGL(create: () => ProbeCanvas = () => document.createElement('canvas')): boolean {
  try {
    const canvas = create();
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    (gl as { getExtension?(n: string): { loseContext(): void } | null }).getExtension?.('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
