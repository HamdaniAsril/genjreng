import { fretHz, pitchClassOfHz, type StrIdx } from './theory';

/** Nada dasar untuk slider pertama di Belajar Chord (urut abjad, kres sesudah huruf aslinya). */
export const CHORD_ROOTS = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'] as const;
export type ChordRoot = (typeof CHORD_ROOTS)[number];

/** Variasi untuk slider kedua, dengan akhiran nama kuncinya. Variasi baru cukup ditambah di sini + bentuknya di CHORDS. */
export const CHORD_KINDS = [
  { id: 'mayor', suffix: '' },
  { id: 'minor', suffix: 'm' },
  { id: '7', suffix: '7' },
  { id: 'm7', suffix: 'm7' },
  { id: 'sus2', suffix: 'sus2' },
  { id: 'sus4', suffix: 'sus4' },
] as const;
export type ChordKind = (typeof CHORD_KINDS)[number]['id'];
type ChordSuffix = (typeof CHORD_KINDS)[number]['suffix'];

export type ChordName = `${ChordRoot}${ChordSuffix}`;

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
  /** A# (= Bb): barre di fret 1 (senar 5–1), tiga jari di fret 3. */
  'A#': { name: 'A#', frets: [null, 1, 3, 3, 3, 1], fingers: [null, 1, 2, 3, 4, 1] },
  /** A#m (= Bbm): barre di fret 1 (senar 5–1). */
  'A#m': { name: 'A#m', frets: [null, 1, 3, 3, 2, 1], fingers: [null, 1, 3, 4, 2, 1] },
  /** Barre di fret 2 (senar 5–1), tiga jari di fret 4. */
  B: { name: 'B', frets: [null, 2, 4, 4, 4, 2], fingers: [null, 1, 2, 3, 4, 1] },
  /** Barre di fret 2 (senar 5–1). */
  Bm: { name: 'Bm', frets: [null, 2, 4, 4, 3, 2], fingers: [null, 1, 3, 4, 2, 1] },
  C: { name: 'C', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  /** Cm tanpa barre: senar 1 jangan dipetik. */
  Cm: { name: 'Cm', frets: [null, 3, 1, 0, 1, null], fingers: [null, 3, 1, null, 2, null] },
  /** C# (= Db): bentuk C digeser, telunjuk menekan senar 3 dan 1 di fret 1. */
  'C#': { name: 'C#', frets: [null, 4, 3, 1, 2, 1], fingers: [null, 4, 3, 1, 2, 1] },
  /** C#m tanpa barre. */
  'C#m': { name: 'C#m', frets: [null, 4, 2, 1, 2, 0], fingers: [null, 4, 2, 1, 3, null] },
  D: { name: 'D', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  Dm: { name: 'Dm', frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  /** D# (= Eb), 4 senar. */
  'D#': { name: 'D#', frets: [null, null, 1, 3, 4, 3], fingers: [null, null, 1, 3, 4, 2] },
  /** D#m (= Ebm), 4 senar. */
  'D#m': { name: 'D#m', frets: [null, null, 1, 3, 4, 2], fingers: [null, null, 1, 3, 4, 2] },
  E: { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  Em: { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  /** F versi mudah (4 senar): telunjuk menekan senar 2 dan 1 sekaligus. */
  F: { name: 'F', frets: [null, null, 3, 2, 1, 1], fingers: [null, null, 3, 2, 1, 1] },
  /** Fm versi mudah (4 senar): telunjuk menekan senar 3, 2, 1 sekaligus. */
  Fm: { name: 'Fm', frets: [null, null, 3, 1, 1, 1], fingers: [null, null, 3, 1, 1, 1] },
  /** F# versi mudah (4 senar): bentuk F mudah digeser satu fret. */
  'F#': { name: 'F#', frets: [null, null, 4, 3, 2, 2], fingers: [null, null, 3, 2, 1, 1] },
  /** F#m versi mudah (4 senar): bentuk Fm mudah digeser satu fret. */
  'F#m': { name: 'F#m', frets: [null, null, 4, 2, 2, 2], fingers: [null, null, 3, 1, 1, 1] },
  G: { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  /** Gm versi mudah (4 senar): telunjuk menekan senar 3, 2, 1 di fret 3. */
  Gm: { name: 'Gm', frets: [null, null, 0, 3, 3, 3], fingers: [null, null, null, 1, 1, 1] },
  /** G# (= Ab), 4 senar: telunjuk menekan senar 4, 3, 2 di fret 1, kelingking di fret 4. */
  'G#': { name: 'G#', frets: [null, null, 1, 1, 1, 4], fingers: [null, null, 1, 1, 1, 4] },
  /** G#m (= Abm), 4 senar: senar 2 dipetik lepas. */
  'G#m': { name: 'G#m', frets: [null, null, 1, 1, 0, 4], fingers: [null, null, 1, 1, null, 4] },
  // ---- 7 (dominan): 1 3 5 b7 ----
  A7: { name: 'A7', frets: [null, 0, 2, 0, 2, 0], fingers: [null, null, 2, null, 3, null] },
  /** A#7 (= Bb7): barre di fret 1. */
  'A#7': { name: 'A#7', frets: [null, 1, 3, 1, 3, 1], fingers: [null, 1, 3, 1, 4, 1] },
  B7: { name: 'B7', frets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4] },
  C7: { name: 'C7', frets: [null, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null] },
  /** C#7 (= Db7) tanpa barre, senar 2 dipetik lepas. */
  'C#7': { name: 'C#7', frets: [null, 4, 3, 4, 0, 4], fingers: [null, 2, 1, 3, null, 4] },
  D7: { name: 'D7', frets: [null, null, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3] },
  /** D#7 (= Eb7), 4 senar. */
  'D#7': { name: 'D#7', frets: [null, null, 1, 3, 2, 3], fingers: [null, null, 1, 3, 2, 4] },
  E7: { name: 'E7', frets: [0, 2, 0, 1, 0, 0], fingers: [null, 2, null, 1, null, null] },
  /** F7 versi mudah (4 senar): telunjuk menekan senar 4, 2, 1 di fret 1. */
  F7: { name: 'F7', frets: [null, null, 1, 2, 1, 1], fingers: [null, null, 1, 2, 1, 1] },
  /** F#7 versi mudah (4 senar), senar 1 dipetik lepas. */
  'F#7': { name: 'F#7', frets: [null, null, 4, 3, 2, 0], fingers: [null, null, 3, 2, 1, null] },
  G7: { name: 'G7', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1] },
  /** G#7 (= Ab7), 4 senar: telunjuk menekan senar 4, 3, 2 di fret 1. */
  'G#7': { name: 'G#7', frets: [null, null, 1, 1, 1, 2], fingers: [null, null, 1, 1, 1, 2] },

  // ---- m7 (minor 7): 1 b3 5 b7 ----
  Am7: { name: 'Am7', frets: [null, 0, 2, 0, 1, 0], fingers: [null, null, 2, null, 1, null] },
  /** A#m7 (= Bbm7): barre di fret 1. */
  'A#m7': { name: 'A#m7', frets: [null, 1, 3, 1, 2, 1], fingers: [null, 1, 3, 1, 2, 1] },
  Bm7: { name: 'Bm7', frets: [null, 2, 0, 2, 0, 2], fingers: [null, 1, null, 2, null, 3] },
  /** Cm7 versi mudah: senar 1 jangan dipetik. */
  Cm7: { name: 'Cm7', frets: [null, 3, 1, 3, 1, null], fingers: [null, 3, 1, 4, 1, null] },
  /** C#m7 tanpa barre, senar 2 dan 1 dipetik lepas. */
  'C#m7': { name: 'C#m7', frets: [null, 4, 2, 1, 0, 0], fingers: [null, 3, 2, 1, null, null] },
  Dm7: { name: 'Dm7', frets: [null, null, 0, 2, 1, 1], fingers: [null, null, null, 2, 1, 1] },
  /** D#m7 (= Ebm7), 4 senar. */
  'D#m7': { name: 'D#m7', frets: [null, null, 1, 3, 2, 2], fingers: [null, null, 1, 3, 2, 2] },
  /** Em7 paling mudah: satu jari. */
  Em7: { name: 'Em7', frets: [0, 2, 0, 0, 0, 0], fingers: [null, 2, null, null, null, null] },
  /** Fm7 (4 senar): telunjuk menekan senar 4–1 di fret 1. */
  Fm7: { name: 'Fm7', frets: [null, null, 1, 1, 1, 1], fingers: [null, null, 1, 1, 1, 1] },
  /** F#m7 (4 senar): telunjuk menekan senar 4–1 di fret 2. */
  'F#m7': { name: 'F#m7', frets: [null, null, 2, 2, 2, 2], fingers: [null, null, 1, 1, 1, 1] },
  /** Gm7 (4 senar): telunjuk menekan senar 4–1 di fret 3. */
  Gm7: { name: 'Gm7', frets: [null, null, 3, 3, 3, 3], fingers: [null, null, 1, 1, 1, 1] },
  /** G#m7 (= Abm7), 4 senar, senar 2 dipetik lepas. */
  'G#m7': { name: 'G#m7', frets: [null, null, 1, 1, 0, 2], fingers: [null, null, 1, 1, null, 2] },

  // ---- sus2: 1 2 5 ----
  Asus2: { name: 'Asus2', frets: [null, 0, 2, 2, 0, 0], fingers: [null, null, 1, 2, null, null] },
  /** A#sus2 (= Bbsus2): barre di fret 1. */
  'A#sus2': { name: 'A#sus2', frets: [null, 1, 3, 3, 1, 1], fingers: [null, 1, 3, 4, 1, 1] },
  /** Bsus2: barre di fret 2. */
  Bsus2: { name: 'Bsus2', frets: [null, 2, 4, 4, 2, 2], fingers: [null, 1, 3, 4, 1, 1] },
  Csus2: { name: 'Csus2', frets: [null, 3, 0, 0, 1, 3], fingers: [null, 3, null, null, 1, 4] },
  /** C#sus2 (= Dbsus2), 4 senar. */
  'C#sus2': { name: 'C#sus2', frets: [null, null, 1, 1, 2, 4], fingers: [null, null, 1, 1, 2, 4] },
  Dsus2: { name: 'Dsus2', frets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 3, null] },
  /** D#sus2 (= Ebsus2), 4 senar: telunjuk di fret 1. */
  'D#sus2': { name: 'D#sus2', frets: [null, null, 1, 3, 4, 1], fingers: [null, null, 1, 3, 4, 1] },
  Esus2: { name: 'Esus2', frets: [0, 2, 4, 4, 0, 0], fingers: [null, 1, 3, 4, null, null] },
  /** Fsus2 (4 senar), senar 3 dipetik lepas. */
  Fsus2: { name: 'Fsus2', frets: [null, null, 3, 0, 1, 1], fingers: [null, null, 3, null, 1, 1] },
  /** F#sus2 (4 senar). */
  'F#sus2': { name: 'F#sus2', frets: [null, null, 4, 1, 2, 4], fingers: [null, null, 3, 1, 2, 4] },
  Gsus2: { name: 'Gsus2', frets: [3, 0, 0, 0, 3, 3], fingers: [2, null, null, null, 3, 4] },
  /** G#sus2 (= Absus2), 4 senar. */
  'G#sus2': { name: 'G#sus2', frets: [null, null, 1, 3, 4, 4], fingers: [null, null, 1, 2, 3, 4] },

  // ---- sus4: 1 4 5 ----
  Asus4: { name: 'Asus4', frets: [null, 0, 2, 2, 3, 0], fingers: [null, null, 1, 2, 3, null] },
  /** A#sus4 (= Bbsus4): barre di fret 1. */
  'A#sus4': { name: 'A#sus4', frets: [null, 1, 3, 3, 4, 1], fingers: [null, 1, 2, 3, 4, 1] },
  /** Bsus4 versi mudah (4 senar), senar 2 dan 1 dipetik lepas. */
  Bsus4: { name: 'Bsus4', frets: [null, null, 4, 4, 0, 0], fingers: [null, null, 3, 4, null, null] },
  Csus4: { name: 'Csus4', frets: [null, 3, 3, 0, 1, 1], fingers: [null, 3, 4, null, 1, 1] },
  /** C#sus4 (= Dbsus4), 4 senar. */
  'C#sus4': { name: 'C#sus4', frets: [null, null, 4, 1, 2, 2], fingers: [null, null, 4, 1, 2, 3] },
  Dsus4: { name: 'Dsus4', frets: [null, null, 0, 2, 3, 3], fingers: [null, null, null, 1, 2, 3] },
  /** D#sus4 (= Ebsus4), 4 senar. */
  'D#sus4': { name: 'D#sus4', frets: [null, null, 1, 3, 4, 4], fingers: [null, null, 1, 2, 3, 4] },
  Esus4: { name: 'Esus4', frets: [0, 2, 2, 2, 0, 0], fingers: [null, 2, 3, 4, null, null] },
  /** Fsus4 versi mudah (4 senar). */
  Fsus4: { name: 'Fsus4', frets: [null, null, 3, 3, 1, 1], fingers: [null, null, 3, 4, 1, 1] },
  /** F#sus4 versi mudah (4 senar). */
  'F#sus4': { name: 'F#sus4', frets: [null, null, 4, 4, 2, 2], fingers: [null, null, 3, 4, 1, 1] },
  Gsus4: { name: 'Gsus4', frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, null, null, 1, 4] },
  /** G#sus4 (= Absus4), 4 senar. */
  'G#sus4': { name: 'G#sus4', frets: [null, null, 1, 1, 2, 4], fingers: [null, null, 1, 1, 2, 4] },
};

/** Urutan tampil (Buku Chord): per nada dasar (A, A#, B, …), tiap nada dasar dengan semua variasinya. */
export const CHORD_ORDER: readonly ChordName[] = CHORD_ROOTS.flatMap((r) => CHORD_KINDS.map((k) => `${r}${k.suffix}` as ChordName));

/** Kunci dasar (mayor dan minor, A, Am, A#, A#m, …): pilihan kunci di Belajar Genjreng. */
export const BASIC_CHORD_ORDER: readonly ChordName[] = CHORD_ROOTS.flatMap((r) => [r, `${r}m`] as ChordName[]);

/** Gabungan nada dasar + variasi → nama kunci (A + minor → Am). */
export function chordOf(root: ChordRoot, kind: ChordKind): ChordName {
  const suffix = CHORD_KINDS.find((k) => k.id === kind)!.suffix;
  return `${root}${suffix}` as ChordName;
}

/** Kebalikan chordOf: Am → A + minor, A#m7 → A# + m7, A# → A# + mayor. */
export function splitChord(name: ChordName): { root: ChordRoot; kind: ChordKind } {
  const byLength = [...CHORD_KINDS].sort((a, b) => b.suffix.length - a.suffix.length);
  for (const k of byLength) {
    const root = name.slice(0, name.length - k.suffix.length);
    if (name.endsWith(k.suffix) && (CHORD_ROOTS as readonly string[]).includes(root)) return { root: root as ChordRoot, kind: k.id };
  }
  return { root: name as ChordRoot, kind: 'mayor' };
}

/** Alamat halaman pelajaran kunci (# di nama kunci di-encode: A# → A%23). */
export function chordHash(name: ChordName): string {
  return `#/chord/${encodeURIComponent(name)}`;
}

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

