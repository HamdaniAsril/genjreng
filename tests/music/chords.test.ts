import { CHORDS, CHORD_ORDER, chordPitchClasses, soundingNotes, neighborChord, type ChordName } from '../../src/music/chords';
import { PATTERNS, RANGKAIAN } from '../../src/music/patterns';

// tests/music/chords.test.ts
const pcs = (n: ChordName) => [...chordPitchClasses(CHORDS[n])].sort((a, b) => a - b);
test('pitch classes', () => {
  expect(pcs('Em')).toEqual([4, 7, 11]); expect(pcs('Am')).toEqual([0, 4, 9]);
  expect(pcs('C')).toEqual([0, 4, 7]); expect(pcs('G')).toEqual([2, 7, 11]); expect(pcs('D')).toEqual([2, 6, 9]);
  expect(pcs('E')).toEqual([4, 8, 11]); expect(pcs('A')).toEqual([1, 4, 9]);
  expect(pcs('Dm')).toEqual([2, 5, 9]); expect(pcs('F')).toEqual([0, 5, 9]);
});
test('every chord is in the learning order exactly once, the first five unchanged', () => {
  expect([...CHORD_ORDER].sort()).toEqual(Object.keys(CHORDS).sort());
  expect(CHORD_ORDER.slice(0, 5)).toEqual(['Em', 'Am', 'C', 'G', 'D']);
});
test('beginner chords stay within frets 1-3 (what the 3D neck frames)', () => {
  for (const c of Object.values(CHORDS)) for (const f of c.frets) if (f !== null) expect(f).toBeLessThanOrEqual(3);
});
test('fingers exactly where pressed', () => {
  for (const c of Object.values(CHORDS)) c.frets.forEach((f, i) => expect(c.fingers[i] !== null).toBe((f ?? 0) > 0));
});
test('sounding notes skip muted strings', () => expect(soundingNotes(CHORDS.D).map(n => n.idx)).toEqual([2, 3, 4, 5]));
test('neighbor wraps', () => { expect(neighborChord('D', 1)).toBe('E'); expect(neighborChord('F', 1)).toBe('Em'); expect(neighborChord('Em', -1)).toBe('F'); });
test('patterns', () => { expect(PATTERNS.pola.cells).toEqual(['D','','D','U','','U','D','U']); expect(RANGKAIAN).toEqual(['G','D','Em','C']); });
