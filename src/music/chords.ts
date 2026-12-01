import { fretHz, pitchClassOfHz, type StrIdx } from './theory';

export type ChordName =
  | 'A' | 'Am' | 'B' | 'Bm' | 'C' | 'Cm' | 'D' | 'Dm' | 'E' | 'Em' | 'F' | 'Fm' | 'G' | 'Gm';

export interface ChordShape {
  name: ChordName;
  frets: readonly (number | null)[];
  fingers: readonly (1 | 2 | 3 | 4 | null)[];
}

// Bentuk yang paling mudah untuk pemula, semuanya di fret 1–4. Jari yang sama di fret yang sama pada beberapa senar
// = telunjuk menekan beberapa senar sekaligus (barre). Indeks 0 = senar 6 (paling tebal).
export const CHORDS: Record<ChordName, ChordShape> = {
  A: { name: 'A', frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
  Am: { name: 'Am', frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  /** Barre di fret 2 (senar 5–1), tiga jari di fret 4. */
  B: { name: 'B', frets: [null, 2, 4, 4, 4, 2], fingers: [null, 1, 2, 3, 4, 1] },
  /** Barre di fret 2 (senar 5–1). */
  Bm: { name: 'Bm', frets: [null, 2, 4, 4, 3, 2], fingers: [null, 1, 3, 4, 2, 1] },
  C: { name: 'C', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  /** Cm tanpa barre: senar 1 jangan dipetik. */
  Cm: { name: 'Cm', frets: [null, 3, 1, 0, 1, null], fingers: [null, 3, 1, null, 2, null] },
  D: { name: 'D', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  Dm: { name: 'Dm', frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  E: { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  Em: { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  /** F versi mudah (4 senar): telunjuk menekan senar 2 dan 1 sekaligus. */
  F: { name: 'F', frets: [null, null, 3, 2, 1, 1], fingers: [null, null, 3, 2, 1, 1] },
  /** Fm versi mudah (4 senar): telunjuk menekan senar 3, 2, 1 sekaligus. */
  Fm: { name: 'Fm', frets: [null, null, 3, 1, 1, 1], fingers: [null, null, 3, 1, 1, 1] },
  G: { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  /** Gm versi mudah (4 senar): telunjuk menekan senar 3, 2, 1 di fret 3. */
  Gm: { name: 'Gm', frets: [null, null, 0, 3, 3, 3], fingers: [null, null, null, 1, 1, 1] },
};

/** Urutan tampil dan jelajah: abjad, mayor lalu minor (A, Am, B, Bm, …). */
export const CHORD_ORDER = ['A', 'Am', 'B', 'Bm', 'C', 'Cm', 'D', 'Dm', 'E', 'Em', 'F', 'Fm', 'G', 'Gm'] as const;

/** Urutan belajar yang disarankan (kunci "berikutnya" di grid): lima kunci awal, lalu makin ke belakang makin sulit. */
export const LEARN_ORDER: readonly ChordName[] = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'F', 'Gm', 'Fm', 'Cm', 'Bm', 'B'];

/** Fret tertinggi yang ditekan (0 kalau semua senar lepas). */
export function maxFret(c: ChordShape): number {
  return Math.max(0, ...c.frets.map((f) => f ?? 0));
}

/** Batang barre: jari sama, fret sama, di lebih dari satu senar (from/to = indeks senar). */
export function barres(c: ChordShape): { finger: number; fret: number; from: number; to: number }[] {
  const groups = new Map<string, number[]>();
  c.frets.forEach((fret, i) => {
    const finger = c.fingers[i];
    if (!fret || !finger) return;
    const key = `${finger}:${fret}`;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  return [...groups.entries()]
    .filter(([, idx]) => idx.length > 1)
    .map(([key, idx]) => {
      const [finger, fret] = key.split(':').map(Number);
      return { finger, fret, from: Math.min(...idx), to: Math.max(...idx) };
    });
}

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
