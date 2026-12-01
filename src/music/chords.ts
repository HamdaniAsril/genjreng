import { fretHz, pitchClassOfHz, type StrIdx } from './theory';

export type ChordName = 'Em' | 'Am' | 'C' | 'G' | 'D' | 'E' | 'A' | 'Dm' | 'F';

export interface ChordShape {
  name: ChordName;
  frets: readonly (number | null)[];
  fingers: readonly (1 | 2 | 3 | 4 | null)[];
}

export const CHORDS: Record<ChordName, ChordShape> = {
  Em: { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  Am: { name: 'Am', frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  C: { name: 'C', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  G: { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  D: { name: 'D', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  E: { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  A: { name: 'A', frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
  Dm: { name: 'Dm', frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  /** F versi mudah (4 senar): telunjuk menekan senar 2 dan 1 sekaligus. */
  F: { name: 'F', frets: [null, null, 3, 2, 1, 1], fingers: [null, null, 3, 2, 1, 1] },
};

/** Urutan belajar: lima kunci pertama, lalu kunci terbuka lain (makin ke belakang makin sulit). */
export const CHORD_ORDER = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'F'] as const;

export function chordPitchClasses(c: ChordShape): Set<number> {
  const set = new Set<number>();
  for (const n of soundingNotes(c)) set.add(pitchClassOfHz(n.hz));
  return set;
}

export function soundingNotes(c: ChordShape): { idx: StrIdx; fret: number; hz: number }[] {
  const out: { idx: StrIdx; fret: number; hz: number }[] = [];
  c.frets.forEach((fret, i) => {
    if (fret === null) return;
    const idx = i as StrIdx;
    out.push({ idx, fret, hz: fretHz(idx, fret) });
  });
  return out;
}

export function neighborChord(name: ChordName, dir: 1 | -1): ChordName {
  const n = CHORD_ORDER.length;
  const i = CHORD_ORDER.indexOf(name);
  return CHORD_ORDER[(((i + dir) % n) + n) % n];
}
