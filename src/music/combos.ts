import { BASIC_CHORD_ORDER, type ChordName } from './chords';

// Kombinasi kunci di Belajar Genjreng: beberapa kunci yang dimainkan berurutan, satu birama per kunci, lalu berulang
// (seperti mengiringi lagu, tanpa lirik). Urutan kunci seperti ini umum dipakai dan tidak dilindungi hak cipta.
// Daftar siap pakai disusun dari yang paling mudah. Tiap kunci di kartu bisa diganti pemakai dengan salah satu dari
// 24 kunci dasar; jumlah kunci per kartu tetap.

export type Combo = readonly ChordName[];

/** Kombinasi siap pakai, dari yang paling mudah. */
export const COMBO_PRESETS: readonly Combo[] = [
  /** Dua kunci termudah, jari hampir tidak berpindah. */
  ['Em', 'Am'],
  /** Tiga kunci utama nada G (I–IV–V). */
  ['G', 'C', 'D'],
  /** Urutan lagu pop paling umum, nada G. */
  ['G', 'D', 'Em', 'C'],
  /** Urutan yang sama, nada C. */
  ['C', 'G', 'Am', 'F'],
  /** Dimulai dari minor: terdengar lebih sendu. */
  ['Am', 'F', 'C', 'G'],
  /** Minor klasik (i–iv–V). */
  ['Am', 'Dm', 'E'],
  /** Urutan pop nada D, dengan Bm (barre fret 2). */
  ['D', 'A', 'Bm', 'G'],
];

const BASIC = new Set<string>(BASIC_CHORD_ORDER);

/**
 * Daftar kartu dari penyimpanan: kartu yang rusak (bukan daftar, panjangnya beda dengan kartu siap pakainya, atau
 * berisi kunci di luar 24 kunci dasar) kembali ke kartu siap pakai.
 */
export function sanitizeCombos(raw: unknown): ChordName[][] {
  const list = Array.isArray(raw) ? raw : [];
  return COMBO_PRESETS.map((preset, i) => {
    const c: unknown = list[i];
    const ok =
      Array.isArray(c) && c.length === preset.length && c.every((n) => typeof n === 'string' && BASIC.has(n));
    return ok ? [...(c as ChordName[])] : [...preset];
  });
}

/** Indeks kartu yang sah (kartu pertama kalau tidak sah). */
export function sanitizeComboIndex(raw: unknown): number {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < COMBO_PRESETS.length ? raw : 0;
}

/** Ganti kunci ke-`slot` di kartu `index` (kartu lain tidak berubah). */
export function replaceComboChord(combos: readonly Combo[], index: number, slot: number, chord: ChordName): ChordName[][] {
  return combos.map((c, i) => (i === index ? c.map((n, s) => (s === slot ? chord : n)) : [...c]));
}
