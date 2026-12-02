import { crossedStrings, nearestString, pluckVelocity } from '../../src/ui/neckStrum';

const YS = [10, 20, 30, 40, 50, 60]; // senar 6 di atas

test('swiping down crosses strings top to bottom, up crosses them bottom to top', () => {
  expect(crossedStrings(0, 70, YS)).toEqual([0, 1, 2, 3, 4, 5]);
  expect(crossedStrings(70, 0, YS)).toEqual([5, 4, 3, 2, 1, 0]);
  expect(crossedStrings(15, 35, YS)).toEqual([1, 2]);
});

test('a string is counted once when the finger moves in small steps across it', () => {
  const steps = [5, 8, 10, 12, 19, 20, 21];
  const hits = steps.slice(1).flatMap((y, k) => crossedStrings(steps[k], y, YS));
  expect(hits).toEqual([0, 1]);
});

test('no movement, no string', () => {
  expect(crossedStrings(25, 25, YS)).toEqual([]);
  expect(crossedStrings(22, 28, YS)).toEqual([]);
});

test('a tap plucks the nearest string only when it is close enough', () => {
  expect(nearestString(21, YS)).toBe(1);
  expect(nearestString(54, YS)).toBe(4);
  expect(nearestString(0, YS)).toBe(null); // di atas senar 6, terlalu jauh
  expect(nearestString(90, YS)).toBe(null);
});

test('velocity grows with speed and stays within 0.35–1', () => {
  expect(pluckVelocity(0)).toBe(0.35);
  expect(pluckVelocity(1)).toBeCloseTo(0.6);
  expect(pluckVelocity(100)).toBe(1);
});

test('muted string thud: thick strings sound lower ("dug"), thin strings higher ("cek")', async () => {
  const { mutedNoiseHz } = await import('../../src/audio/mutedString');
  for (let i = 0; i < 5; i++) expect(mutedNoiseHz(i as 0)).toBeLessThan(mutedNoiseHz((i + 1) as 0));
});
