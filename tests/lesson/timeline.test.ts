import { cellInfo, COUNT_IN_BEATS } from '../../src/lesson/timeline';
import { PATTERNS } from '../../src/music/patterns';

const single = { chords: ['Em'] as const, pattern: PATTERNS.turun };

test('turun cells', () => {
  expect(cellInfo(single, 0)).toMatchObject({ stroke: 'D', tick: true, accent: true, beat: 0 });
  expect(cellInfo(single, 1)).toMatchObject({ stroke: '', tick: false });
  expect(cellInfo(single, 2)).toMatchObject({ stroke: 'D', tick: true, accent: false, beat: 1 });
  expect(cellInfo(single, 6).showNext).toBe(false);
});

test('pop cells (D-DU-UDU)', () =>
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((c) => cellInfo({ chords: ['G'], pattern: PATTERNS.pop }, c).stroke)).toEqual([
    'D', '', 'D', 'U', '', 'U', 'D', 'U',
  ]));

test('multi-chord: one bar per chord, showNext on beat 4, wraps around', () => {
  const spec = { chords: ['G', 'D'] as const, pattern: PATTERNS.pop };
  expect(cellInfo(spec, 0)).toMatchObject({ chord: 'G', nextChord: 'D', bar: 0, showNext: false });
  expect(cellInfo(spec, 6)).toMatchObject({ beat: 3, showNext: true });
  expect(cellInfo(spec, 8)).toMatchObject({ chord: 'D', nextChord: 'G', bar: 1 });
  expect(cellInfo(spec, 16).chord).toBe('G');
  expect(COUNT_IN_BEATS).toBe(3);
});

const seq = { chords: ['G', 'D', 'Em', 'C'] as const, pattern: PATTERNS.pop };
test('chord per bar with next-chord hint on beat 4', () => {
  expect(cellInfo(seq, 6)).toMatchObject({ chord: 'G', beat: 3, showNext: true, nextChord: 'D' });
  expect(cellInfo(seq, 8)).toMatchObject({ chord: 'D', bar: 1, accent: true });
  expect(cellInfo(seq, 31)).toMatchObject({ chord: 'C', nextChord: 'G' });
  expect(cellInfo(seq, 32).chord).toBe('G');
});
test('pair alternates', () =>
  expect([0, 8, 16].map((c) => cellInfo({ chords: ['Em', 'Am'], pattern: PATTERNS.turun }, c).chord)).toEqual(['Em', 'Am', 'Em']));

test('waltz: 3 beats, 6 cells per bar; the next-chord hint comes on beat 3', () => {
  const w = { chords: ['G', 'D'] as const, pattern: PATTERNS.waltz };
  expect([0, 1, 2, 3, 4, 5].map((c) => cellInfo(w, c).stroke)).toEqual(['D', '', 'D', 'U', 'D', 'U']);
  expect(cellInfo(w, 4)).toMatchObject({ beat: 2, showNext: true, tick: true, accent: false });
  expect(cellInfo(w, 6)).toMatchObject({ chord: 'D', bar: 1, beat: 0, accent: true });
  expect(cellInfo(w, 2).showNext).toBe(false);
});
