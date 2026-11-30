import { fretHz, midiFromHz, noteName, centsBetween, pitchClassOfHz, stringNo, stringLabel } from '../../src/music/theory';

test('open and fretted pitches', () => {
  expect(fretHz(0, 0)).toBeCloseTo(82.407, 3);
  expect(fretHz(5, 12)).toBeCloseTo(659.256, 2);
  expect(noteName(Math.round(midiFromHz(fretHz(4, 4))))).toBe('D#4');
});
test('cents and pitch class', () => {
  expect(centsBetween(440 * 2 ** (7 / 1200), 440)).toBeCloseTo(7, 6);
  expect(pitchClassOfHz(261.63)).toBe(0);
});
test('string labels', () => {
  expect(stringNo(0)).toBe(6);
  expect(stringLabel(0)).toBe('Senar 6 (E, paling tebal)');
  expect(stringLabel(5)).toBe('Senar 1 (E, paling tipis)');
  expect(stringLabel(2)).toBe('Senar 4 (D)');
});
