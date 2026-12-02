import type { ChordName } from './chords';

export type StrumCell = 'D' | 'U' | '';
export type PatternId = 'turun' | 'turunNaik' | 'pop' | 'folk' | 'waltz';

/**
 * Pola genjreng: satu birama, dua sel per ketukan (ketukan dan "dan"). D = turun, U = naik, '' = tangan tetap
 * bergerak tapi tidak menyentuh senar. 4 ketukan = 8 sel; Waltz 3 ketukan = 6 sel.
 */
export interface StrumPattern {
  id: PatternId;
  cells: readonly StrumCell[];
}

export const PATTERNS: Record<PatternId, StrumPattern> = {
  /** D-D-D-D */
  turun: { id: 'turun', cells: ['D', '', 'D', '', 'D', '', 'D', ''] },
  /** DU-DU-DU-DU */
  turunNaik: { id: 'turunNaik', cells: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'] },
  /** D-DU-UDU (juga ditulis D-D-U-U-D-U): pola paling umum di lagu pop. */
  pop: { id: 'pop', cells: ['D', '', 'D', 'U', '', 'U', 'D', 'U'] },
  /** D-DU-D-DU */
  folk: { id: 'folk', cells: ['D', '', 'D', 'U', 'D', '', 'D', 'U'] },
  /** D-DU-DU, 3 ketukan. */
  waltz: { id: 'waltz', cells: ['D', '', 'D', 'U', 'D', 'U'] },
};

/** Urutan di layar: dari yang paling mudah. */
export const PATTERN_ORDER: readonly PatternId[] = ['turun', 'turunNaik', 'pop', 'folk', 'waltz'];

export function isPatternId(v: unknown): v is PatternId {
  return typeof v === 'string' && (PATTERN_ORDER as readonly string[]).includes(v);
}

/** Jumlah ketukan per birama (2 sel per ketukan). */
export function beatsPerBar(p: StrumPattern): number {
  return p.cells.length / 2;
}

/** Urutan pukulan tanpa jeda, mis. pop → 'DDUUDU'. */
export function strokes(p: StrumPattern): string {
  return p.cells.join('');
}

export const PAIRS: readonly (readonly [ChordName, ChordName])[] = [
  ['Em', 'Am'],
  ['Am', 'C'],
  ['C', 'G'],
  ['G', 'D'],
];

export const RANGKAIAN: readonly ChordName[] = ['G', 'D', 'Em', 'C'];
