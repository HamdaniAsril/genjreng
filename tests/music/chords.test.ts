import { CHORDS, CHORD_ORDER, LEARN_ORDER, barres, maxFret, chordPitchClasses, soundingNotes, neighborChord, type ChordName } from '../../src/music/chords';
import { PATTERNS, RANGKAIAN } from '../../src/music/patterns';

// tests/music/chords.test.ts
const pcs = (n: ChordName) => [...chordPitchClasses(CHORDS[n])].sort((a, b) => a - b);
test('pitch classes: every chord is the major or minor triad its name says', () => {
  const ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const name of CHORD_ORDER) {
    const root = ROOT[name[0]];
    const third = name.endsWith('m') ? 3 : 4;
    const want = [root, (root + third) % 12, (root + 7) % 12].sort((a, b) => a - b);
    expect(pcs(name), name).toEqual(want);
  }
  expect(pcs('Em')).toEqual([4, 7, 11]); expect(pcs('Am')).toEqual([0, 4, 9]);
  expect(pcs('C')).toEqual([0, 4, 7]); expect(pcs('G')).toEqual([2, 7, 11]); expect(pcs('D')).toEqual([2, 6, 9]);
});
test('display order is alphabetical, major then minor, and covers every chord once', () => {
  expect([...CHORD_ORDER]).toEqual(['A', 'Am', 'B', 'Bm', 'C', 'Cm', 'D', 'Dm', 'E', 'Em', 'F', 'Fm', 'G', 'Gm']);
  expect([...CHORD_ORDER].sort()).toEqual(Object.keys(CHORDS).sort());
});
test('learning order covers every chord once and starts with the first five', () => {
  expect([...LEARN_ORDER].sort()).toEqual(Object.keys(CHORDS).sort());
  expect(LEARN_ORDER.slice(0, 5)).toEqual(['Em', 'Am', 'C', 'G', 'D']);
});
test('every chord stays within frets 1-4; only B and Bm reach fret 4', () => {
  for (const name of CHORD_ORDER) expect(maxFret(CHORDS[name]), name).toBeLessThanOrEqual(name === 'B' || name === 'Bm' ? 4 : 3);
  expect(maxFret(CHORDS.B)).toBe(4);
});
test('barres: one finger on several strings at one fret', () => {
  expect(barres(CHORDS.F)).toEqual([{ finger: 1, fret: 1, from: 4, to: 5 }]);
  expect(barres(CHORDS.B)).toEqual([{ finger: 1, fret: 2, from: 1, to: 5 }]);
  expect(barres(CHORDS.Gm)).toEqual([{ finger: 1, fret: 3, from: 3, to: 5 }]);
  expect(CHORD_ORDER.filter((n) => barres(CHORDS[n]).length > 0)).toEqual(['B', 'Bm', 'F', 'Fm', 'Gm']);
});
test('fingers exactly where pressed', () => {
  for (const c of Object.values(CHORDS)) c.frets.forEach((f, i) => expect(c.fingers[i] !== null).toBe((f ?? 0) > 0));
});
test('sounding notes skip muted strings', () => {
  expect(soundingNotes(CHORDS.D).map(n => n.idx)).toEqual([2, 3, 4, 5]);
  expect(soundingNotes(CHORDS.Cm).map(n => n.idx)).toEqual([1, 2, 3, 4]);
});
test('neighbor follows the alphabetical order and wraps', () => { expect(neighborChord('A', 1)).toBe('Am'); expect(neighborChord('Am', 1)).toBe('B'); expect(neighborChord('Gm', 1)).toBe('A'); expect(neighborChord('A', -1)).toBe('Gm'); });
test('patterns', () => { expect(PATTERNS.pola.cells).toEqual(['D','','D','U','','U','D','U']); expect(RANGKAIAN).toEqual(['G','D','Em','C']); });
