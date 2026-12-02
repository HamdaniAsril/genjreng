import { BASIC_CHORD_ORDER, CHORDS, CHORD_ORDER, barres, chordHash, maxFret, chordPitchClasses, soundingNotes, splitChord, type ChordName } from '../../src/music/chords';

// tests/music/chords.test.ts
const pcs = (n: ChordName) => [...chordPitchClasses(CHORDS[n])].sort((a, b) => a - b);
test('pitch classes: every chord has exactly the notes its name says (the 5th may be left out)', () => {
  const ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const STEPS: Record<string, number[]> = { mayor: [0, 4, 7], minor: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7] };
  for (const name of CHORD_ORDER) {
    const { root, kind } = splitChord(name);
    const r = (ROOT[root[0]] + (root[1] === '#' ? 1 : 0)) % 12;
    const want = STEPS[kind].map((d) => (r + d) % 12);
    const must = STEPS[kind].filter((d) => d !== 7).map((d) => (r + d) % 12);
    const got = pcs(name);
    for (const pc of got) expect(want, `${name} has an extra note`).toContain(pc);
    for (const pc of must) expect(got, `${name} misses a note`).toContain(pc);
  }
  expect(pcs('Em')).toEqual([4, 7, 11]); expect(pcs('Am')).toEqual([0, 4, 9]);
  expect(pcs('C')).toEqual([0, 4, 7]); expect(pcs('G')).toEqual([2, 7, 11]); expect(pcs('D')).toEqual([2, 6, 9]);
  expect(pcs('E7')).toEqual([2, 4, 8, 11]); expect(pcs('Asus2')).toEqual([4, 9, 11]);
});
test('display order: by root (A, A#, …, G#), each root with all its variations; covers every chord once', () => {
  expect(CHORD_ORDER.slice(0, 7)).toEqual(['A', 'Am', 'A7', 'Am7', 'Asus2', 'Asus4', 'A#']);
  expect(CHORD_ORDER).toHaveLength(72);
  // Tidak ada B# atau E#: B# = C dan E# = F.
  expect(CHORD_ORDER.some((n) => n.startsWith('B#') || n.startsWith('E#'))).toBe(false);
  expect([...CHORD_ORDER].sort()).toEqual(Object.keys(CHORDS).sort());
  // Belajar Genjreng memakai kunci dasar saja, urut seperti dulu.
  expect([...BASIC_CHORD_ORDER]).toEqual([
    'A', 'Am', 'A#', 'A#m', 'B', 'Bm', 'C', 'Cm', 'C#', 'C#m', 'D', 'Dm', 'D#', 'D#m',
    'E', 'Em', 'F', 'Fm', 'F#', 'F#m', 'G', 'Gm', 'G#', 'G#m',
  ]);
});
test('every chord stays within frets 1-4 (the 3D neck widens to fret 4½ only for those that need it)', () => {
  for (const name of CHORD_ORDER) expect(maxFret(CHORDS[name]), name).toBeLessThanOrEqual(4);
  expect(BASIC_CHORD_ORDER.filter((n) => maxFret(CHORDS[n]) === 4)).toEqual(['B', 'Bm', 'C#', 'C#m', 'D#', 'D#m', 'F#', 'F#m', 'G#', 'G#m']);
});
test('chord page address encodes the sharp sign', () => {
  expect(chordHash('A#m')).toBe('#/chord/A%23m');
  expect(chordHash('Em')).toBe('#/chord/Em');
});
test('barres: one finger on several strings at one fret', () => {
  expect(barres(CHORDS.F)).toEqual([{ finger: 1, fret: 1, from: 4, to: 5 }]);
  expect(barres(CHORDS.B)).toEqual([{ finger: 1, fret: 2, from: 1, to: 5 }]);
  expect(barres(CHORDS.Gm)).toEqual([{ finger: 1, fret: 3, from: 3, to: 5 }]);
  expect(BASIC_CHORD_ORDER.filter((n) => barres(CHORDS[n]).length > 0)).toEqual(['A#', 'A#m', 'B', 'Bm', 'C#', 'F', 'Fm', 'F#', 'F#m', 'Gm', 'G#', 'G#m']);
});
test('fingers exactly where pressed', () => {
  for (const c of Object.values(CHORDS)) c.frets.forEach((f, i) => expect(c.fingers[i] !== null).toBe((f ?? 0) > 0));
});
test('sounding notes skip muted strings', () => {
  expect(soundingNotes(CHORDS.D).map(n => n.idx)).toEqual([2, 3, 4, 5]);
  expect(soundingNotes(CHORDS.Cm).map(n => n.idx)).toEqual([1, 2, 3, 4]);
});

test('two sliders cover every chord: 12 roots × 6 variations = the 72 chords, and back again', async () => {
  const { CHORD_ROOTS, CHORD_KINDS, chordOf, splitChord, CHORDS: all } = await import('../../src/music/chords');
  const names = CHORD_ROOTS.flatMap((r) => CHORD_KINDS.map((k) => chordOf(r, k.id)));
  expect(new Set(names).size).toBe(72);
  for (const n of names) {
    expect(all[n], n).toBeDefined();
    const { root, kind } = splitChord(n);
    expect(chordOf(root, kind)).toBe(n);
  }
  expect(splitChord('A#m')).toEqual({ root: 'A#', kind: 'minor' });
  expect(splitChord('A#')).toEqual({ root: 'A#', kind: 'mayor' });
  expect(splitChord('A#m7')).toEqual({ root: 'A#', kind: 'm7' });
  expect(splitChord('G#sus4')).toEqual({ root: 'G#', kind: 'sus4' });
  expect(splitChord('E7')).toEqual({ root: 'E', kind: '7' });
});
