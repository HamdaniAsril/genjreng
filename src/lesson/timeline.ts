import type { ChordName } from '../music/chords';
import type { StrumCell, StrumPattern } from '../music/patterns';

/** Satu birama (8 sel) untuk tiap kunci, lalu berulang. */
export interface PracticeSpec {
  chords: readonly ChordName[];
  pattern: StrumPattern;
}

export interface CellInfo {
  cell: number;
  bar: number;
  beat: 0 | 1 | 2 | 3;
  half: 0 | 1;
  chord: ChordName;
  nextChord: ChordName;
  stroke: StrumCell;
  tick: boolean;
  accent: boolean;
  showNext: boolean;
}

export const COUNT_IN_BEATS = 3;
export const CELLS_PER_BAR = 8;

export function cellInfo(spec: PracticeSpec, cell: number): CellInfo {
  const bar = Math.floor(cell / CELLS_PER_BAR);
  const inBar = cell % CELLS_PER_BAR;
  const beat = (inBar >> 1) as 0 | 1 | 2 | 3;
  const half = (inBar & 1) as 0 | 1;
  const n = spec.chords.length;
  return {
    cell,
    bar,
    beat,
    half,
    chord: spec.chords[bar % n],
    nextChord: spec.chords[(bar + 1) % n],
    stroke: spec.pattern.cells[inBar],
    tick: half === 0,
    accent: beat === 0 && half === 0,
    showNext: beat === 3 && n > 1,
  };
}
