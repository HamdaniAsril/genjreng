import { OPEN_STRING_HZ, OPEN_STRING_LETTER } from '../../src/music/theory';
import { TUNINGS, isTuningId, tuningById, tuningFretOffset, tuningHz, tuningLetters } from '../../src/music/tunings';

test('standar matches the open strings used everywhere else', () => {
  const t = tuningById('standar');
  ([0, 1, 2, 3, 4, 5] as const).forEach((i) => expect(tuningHz(t, i)).toBeCloseTo(OPEN_STRING_HZ[i], 2));
  expect(tuningLetters(t)).toEqual([...OPEN_STRING_LETTER]);
  ([0, 1, 2, 3, 4, 5] as const).forEach((i) => expect(tuningFretOffset(t, i)).toBeCloseTo(0, 3));
});
test.each([
  ['dropD', ['D', 'A', 'D', 'G', 'B', 'E']],
  ['turunSetengah', ['E♭', 'A♭', 'D♭', 'G♭', 'B♭', 'E♭']],
  ['openG', ['D', 'G', 'D', 'G', 'B', 'D']],
  ['openD', ['D', 'A', 'D', 'F♯', 'A', 'D']],
  ['dadgad', ['D', 'A', 'D', 'G', 'A', 'D']],
] as const)('%s letters', (id, letters) => expect(tuningLetters(tuningById(id))).toEqual(letters));
test('drop D lowers only string 6, by two semitones', () => {
  const t = tuningById('dropD');
  expect(tuningFretOffset(t, 0)).toBeCloseTo(-2, 3);
  ([1, 2, 3, 4, 5] as const).forEach((i) => expect(tuningFretOffset(t, i)).toBeCloseTo(0, 3));
});
test('no tuning raises a string more than standard (avoid snapping strings), none drops below 3 semitones', () => {
  for (const t of TUNINGS) ([0, 1, 2, 3, 4, 5] as const).forEach((i) => {
    expect(tuningFretOffset(t, i)).toBeLessThanOrEqual(1e-3);
    expect(tuningFretOffset(t, i)).toBeGreaterThanOrEqual(-3 - 1e-3);
  });
});
test('ids are unique and validated', () => {
  expect(new Set(TUNINGS.map((t) => t.id)).size).toBe(TUNINGS.length);
  expect(isTuningId('openG')).toBe(true);
  expect(isTuningId('openE')).toBe(false);
  expect(tuningById('nope' as never).id).toBe('standar');
});
