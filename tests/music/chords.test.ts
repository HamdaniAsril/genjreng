import { CHORDS, chordPitchClasses, soundingNotes, neighborChord, type ChordName } from '../../src/music/chords';
import { PATTERNS, RANGKAIAN } from '../../src/music/patterns';

// tests/music/chords.test.ts
const pcs = (n: ChordName) => [...chordPitchClasses(CHORDS[n])].sort((a, b) => a - b);
test('pitch classes', () => {
  expect(pcs('Em')).toEqual([4, 7, 11]); expect(pcs('Am')).toEqual([0, 4, 9]);
  expect(pcs('C')).toEqual([0, 4, 7]); expect(pcs('G')).toEqual([2, 7, 11]); expect(pcs('D')).toEqual([2, 6, 9]);
});
test('fingers exactly where pressed', () => {
  for (const c of Object.values(CHORDS)) c.frets.forEach((f, i) => expect(c.fingers[i] !== null).toBe((f ?? 0) > 0));
});
test('sounding notes skip muted strings', () => expect(soundingNotes(CHORDS.D).map(n => n.idx)).toEqual([2, 3, 4, 5]));
test('neighbor wraps', () => { expect(neighborChord('D', 1)).toBe('Em'); expect(neighborChord('Em', -1)).toBe('D'); });
test('patterns', () => { expect(PATTERNS.pola.cells).toEqual(['D','','D','U','','U','D','U']); expect(RANGKAIAN).toEqual(['G','D','Em','C']); });
