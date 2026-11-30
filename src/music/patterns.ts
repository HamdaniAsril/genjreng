import type { ChordName } from './chords';

export type StrumCell = 'D' | 'U' | '';
export type PatternId = 'turun' | 'pola';

export interface StrumPattern {
  id: PatternId;
  cells: readonly StrumCell[]; // 8 sel: 4 ketukan x 2 (turun dan naik)
}

export const PATTERNS: Record<PatternId, StrumPattern> = {
  turun: { id: 'turun', cells: ['D', '', 'D', '', 'D', '', 'D', ''] },
  pola: { id: 'pola', cells: ['D', '', 'D', 'U', '', 'U', 'D', 'U'] },
};

export const PAIRS: readonly (readonly [ChordName, ChordName])[] = [
  ['Em', 'Am'],
  ['Am', 'C'],
  ['C', 'G'],
  ['G', 'D'],
];

export const RANGKAIAN: readonly ChordName[] = ['G', 'D', 'Em', 'C'];
