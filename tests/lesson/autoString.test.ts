import { AUTO_STABLE_FRAMES, AutoStringPicker, nearestString } from '../../src/lesson/autoString';
import { tuningById, tuningHz } from '../../src/music/tunings';

const std = tuningById('standar');
const T = ([0, 1, 2, 3, 4, 5] as const).map((i) => tuningHz(std, i));
const cents = (hz: number, c: number) => hz * 2 ** (c / 1200);

test('nearestString picks the closest open string, even when it is out of tune', () => {
  expect(nearestString(cents(T[3], -120), T)).toMatchObject({ i: 3 }); // G kendur
  expect(nearestString(cents(T[4], 80), T).i).toBe(4);
  expect(nearestString(T[0], T)).toEqual({ i: 0, cents: 0 });
});

test('switches only after the same other string is heard for several frames', () => {
  const p = new AutoStringPicker();
  for (let k = 1; k < AUTO_STABLE_FRAMES; k++) expect(p.push(T[2], 0, T)).toBeNull();
  expect(p.push(T[2], 0, T)).toBe(2);
});

test('the current string never triggers a switch; a different string restarts the count', () => {
  const p = new AutoStringPicker();
  for (let k = 0; k < 20; k++) expect(p.push(cents(T[0], 30), 0, T)).toBeNull();
  for (let k = 1; k < AUTO_STABLE_FRAMES; k++) p.push(T[2], 0, T);
  expect(p.push(T[3], 0, T)).toBeNull(); // nada lain: hitung ulang
  for (let k = 2; k < AUTO_STABLE_FRAMES; k++) expect(p.push(T[3], 0, T)).toBeNull();
  expect(p.push(T[3], 0, T)).toBe(3);
});

test('unclear frames neither switch nor break a run; far-off pitches are ignored', () => {
  const p = new AutoStringPicker();
  for (let k = 1; k < AUTO_STABLE_FRAMES; k++) {
    p.push(T[5], 0, T);
    expect(p.push(null, 0, T)).toBeNull();
  }
  expect(p.push(T[5], 0, T)).toBe(5);
  const q = new AutoStringPicker();
  for (let k = 0; k < 20; k++) expect(q.push(T[5] * 2.2, 0, T)).toBeNull(); // jauh di atas senar 1
});

test('works with other tunings (drop D: 73 Hz goes to string 6)', () => {
  const d = tuningById('dropD');
  const DT = ([0, 1, 2, 3, 4, 5] as const).map((i) => tuningHz(d, i));
  expect(nearestString(73.4, DT).i).toBe(0);
});
