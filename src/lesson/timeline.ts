import type { ChordName } from '../music/chords';
import type { PatternId, StrumCell, StrumPattern } from '../music/patterns';

/** Satu birama (8 sel untuk 4 ketukan, 6 sel untuk 3 ketukan) untuk tiap kunci, lalu berulang. */
export interface PracticeSpec {
  chords: readonly ChordName[];
  pattern: StrumPattern;
}

export interface CellInfo {
  /** Pola yang dimainkan sel ini (pola bisa diganti saat berjalan). */
  pattern: PatternId;
  /** Sel ke-berapa sejak pola ini mulai (birama pertama pola = sel 0–7, atau 0–5 untuk Waltz). */
  cell: number;
  bar: number;
  /** Ketukan dalam birama, mulai 0. */
  beat: number;
  half: 0 | 1;
  chord: ChordName;
  /** Kunci ke-berapa di kombinasi (kombinasi bisa berisi kunci yang sama dua kali). */
  chordIndex: number;
  nextChord: ChordName;
  stroke: StrumCell;
  tick: boolean;
  accent: boolean;
  showNext: boolean;
}

export const COUNT_IN_BEATS = 3;

/** Sel per birama untuk pola ini (2 per ketukan). */
export function cellsPerBar(spec: PracticeSpec): number {
  return spec.pattern.cells.length;
}

export function cellInfo(spec: PracticeSpec, cell: number): CellInfo {
  const per = cellsPerBar(spec);
  const bar = Math.floor(cell / per);
  const inBar = cell % per;
  const beat = inBar >> 1;
  const half = (inBar & 1) as 0 | 1;
  const n = spec.chords.length;
  return {
    pattern: spec.pattern.id,
    cell,
    bar,
    beat,
    half,
    chord: spec.chords[bar % n],
    chordIndex: bar % n,
    nextChord: spec.chords[(bar + 1) % n],
    stroke: spec.pattern.cells[inBar],
    tick: half === 0,
    accent: beat === 0 && half === 0,
    showNext: beat === per / 2 - 1 && n > 1,
  };
}
