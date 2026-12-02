import { CHORDS, CHORD_ORDER, barres, chordHash, maxFret, chordPitchClasses, soundingNotes, neighborChord, type ChordName } from '../../src/music/chords';
import { RANGKAIAN } from '../../src/music/patterns';

// tests/music/chords.test.ts
const pcs = (n: ChordName) => [...chordPitchClasses(CHORDS[n])].sort((a, b) => a - b);
test('pitch classes: every chord is the major or minor triad its name says', () => {
  const ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const name of CHORD_ORDER) {
    const root = (ROOT[name[0]] + (name[1] === '#' ? 1 : 0)) % 12;
    const third = name.endsWith('m') ? 3 : 4;
    const want = [root, (root + third) % 12, (root + 7) % 12].sort((a, b) => a - b);
    expect(pcs(name), name).toEqual(want);
  }
  expect(pcs('Em')).toEqual([4, 7, 11]); expect(pcs('Am')).toEqual([0, 4, 9]);
  expect(pcs('C')).toEqual([0, 4, 7]); expect(pcs('G')).toEqual([2, 7, 11]); expect(pcs('D')).toEqual([2, 6, 9]);
});
test('display order is alphabetical, major then minor, and covers every chord once', () => {
  expect([...CHORD_ORDER]).toEqual([
    'A', 'Am', 'A#', 'A#m', 'B', 'Bm', 'C', 'Cm', 'C#', 'C#m', 'D', 'Dm', 'D#', 'D#m',
    'E', 'Em', 'F', 'Fm', 'F#', 'F#m', 'G', 'Gm', 'G#', 'G#m',
  ]);
  // Tidak ada B# atau E#: B# = C dan E# = F.
  expect(CHORD_ORDER.some((n) => n.startsWith('B#') || n.startsWith('E#'))).toBe(false);
  expect([...CHORD_ORDER].sort()).toEqual(Object.keys(CHORDS).sort());
});
test('every chord stays within frets 1-4 (the 3D neck widens to fret 4½ only for those that need it)', () => {
  for (const name of CHORD_ORDER) expect(maxFret(CHORDS[name]), name).toBeLessThanOrEqual(4);
  expect(CHORD_ORDER.filter((n) => maxFret(CHORDS[n]) === 4)).toEqual(['B', 'Bm', 'C#', 'C#m', 'D#', 'D#m', 'F#', 'F#m', 'G#', 'G#m']);
});
test('chord page address encodes the sharp sign', () => {
  expect(chordHash('A#m')).toBe('#/chord/A%23m');
  expect(chordHash('Em')).toBe('#/chord/Em');
});
test('barres: one finger on several strings at one fret', () => {
  expect(barres(CHORDS.F)).toEqual([{ finger: 1, fret: 1, from: 4, to: 5 }]);
  expect(barres(CHORDS.B)).toEqual([{ finger: 1, fret: 2, from: 1, to: 5 }]);
  expect(barres(CHORDS.Gm)).toEqual([{ finger: 1, fret: 3, from: 3, to: 5 }]);
  expect(CHORD_ORDER.filter((n) => barres(CHORDS[n]).length > 0)).toEqual(['A#', 'A#m', 'B', 'Bm', 'C#', 'F', 'Fm', 'F#', 'F#m', 'Gm', 'G#', 'G#m']);
});
test('fingers exactly where pressed', () => {
  for (const c of Object.values(CHORDS)) c.frets.forEach((f, i) => expect(c.fingers[i] !== null).toBe((f ?? 0) > 0));
});
test('sounding notes skip muted strings', () => {
  expect(soundingNotes(CHORDS.D).map(n => n.idx)).toEqual([2, 3, 4, 5]);
  expect(soundingNotes(CHORDS.Cm).map(n => n.idx)).toEqual([1, 2, 3, 4]);
});
test('neighbor follows the alphabetical order and wraps', () => { expect(neighborChord('A', 1)).toBe('Am'); expect(neighborChord('Am', 1)).toBe('A#'); expect(neighborChord('A#m', 1)).toBe('B'); expect(neighborChord('G#m', 1)).toBe('A'); expect(neighborChord('A', -1)).toBe('G#m'); });
test('rangkaian', () => expect(RANGKAIAN).toEqual(['G','D','Em','C']));
