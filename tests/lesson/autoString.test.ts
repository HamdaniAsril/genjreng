import { AUTO_OCTAVE_FRAME_FACTOR, AUTO_STABLE_FRAMES, AutoStringPicker, nearestString, neighbourGap } from '../../src/lesson/autoString';
import { tuningById, tuningHz, type TuningId } from '../../src/music/tunings';

const hzOf = (id: TuningId) => ([0, 1, 2, 3, 4, 5] as const).map((i) => tuningHz(tuningById(id), i));
const T = hzOf('standar');
const at = (hz: number, cents: number) => hz * 2 ** (cents / 1200);

/** Dorong nada yang sama `n` kali; kembalikan hasil terakhir. */
function feed(p: AutoStringPicker, hz: number, current: 0 | 1 | 2 | 3 | 4 | 5, targets: number[], n = AUTO_STABLE_FRAMES) {
  let r = p.push(hz, current, targets);
  for (let k = 1; k < n; k++) r = p.push(hz, current, targets);
  return r;
}

test('nearestString and neighbour gaps', () => {
  expect(nearestString(at(T[3], -40), T)).toMatchObject({ i: 3 });
  expect(nearestString(T[0], T)).toEqual({ i: 0, cents: 0 });
  expect(neighbourGap(0, T)).toBeCloseTo(500, 3);
  expect(neighbourGap(3, T)).toBeCloseTo(400, 3); // G–B
  expect(neighbourGap(3, hzOf('dadgad'))).toBeCloseTo(200, 3); // G–A
});

test('switches to a string that is clearly heard for the required frames, not before', () => {
  const p = new AutoStringPicker();
  for (let k = 1; k < AUTO_STABLE_FRAMES; k++) expect(p.push(T[2], 0, T)).toEqual({ switchTo: null, fits: false });
  expect(p.push(T[2], 0, T)).toEqual({ switchTo: 2, fits: true });
});

test('the current string stays while it is within 150 cents, even when out of tune', () => {
  const p = new AutoStringPicker();
  expect(feed(p, at(T[1], -140), 1, T, 30)).toEqual({ switchTo: null, fits: true });
  expect(feed(p, at(T[1], 140), 1, T, 30)).toEqual({ switchTo: null, fits: true });
});

test('a badly detuned string is not assigned to its neighbour and is not judged (stays quiet)', () => {
  // Senar A 3 semitone di bawah = 92.5 Hz, dekat E2 (+200). Target saat ini D.
  const p = new AutoStringPicker();
  expect(feed(p, at(T[1], -300), 2, T, 40)).toEqual({ switchTo: null, fits: false });
});

test('octave-up misreads never move the target to another string', () => {
  const p = new AutoStringPicker();
  expect(feed(p, T[0] * 2, 0, T, 40)).toEqual({ switchTo: null, fits: false }); // E2 terbaca E3
  expect(feed(p, T[1] * 2, 1, T, 40)).toEqual({ switchTo: null, fits: false }); // A2 terbaca A3
  expect(feed(p, T[2] * 2, 2, T, 40)).toEqual({ switchTo: null, fits: false }); // D3 terbaca D4
});

test('a real string one octave above the target is reachable, but only after a much longer run', () => {
  const dadgad = hzOf('dadgad');
  const p = new AutoStringPicker();
  // A2 (senar 5) → A3 (senar 2): sesaat (mis. salah baca oktaf) tidak memindahkan target.
  expect(feed(p, dadgad[4], 1, dadgad, AUTO_STABLE_FRAMES * 2)).toEqual({ switchTo: null, fits: false });
  p.reset();
  expect(feed(p, dadgad[4], 1, dadgad, AUTO_STABLE_FRAMES * AUTO_OCTAVE_FRAME_FACTOR).switchTo).toBe(4);
  // Drop D: mulai di senar 6 (D2), petik senar 4 (D3).
  const d = hzOf('dropD');
  expect(feed(new AutoStringPicker(), d[2], 0, d, AUTO_STABLE_FRAMES * AUTO_OCTAVE_FRAME_FACTOR).switchTo).toBe(2);
});

test('near a boundary there is no flapping: in-between pitches neither switch nor get judged', () => {
  const p = new AutoStringPicker();
  // Tengah-tengah G dan B (±200 sen dari keduanya).
  const mid = at(T[3], 200);
  expect(feed(p, mid, 3, T, 40)).toEqual({ switchTo: null, fits: false });
  expect(feed(p, mid, 4, T, 40)).toEqual({ switchTo: null, fits: false });
});

test('close strings (DADGAD G–A, 200 cents) still switch when the pitch is clearly the other string', () => {
  const d = hzOf('dadgad');
  const p = new AutoStringPicker();
  expect(feed(p, at(d[4], 20), 3, d)).toEqual({ switchTo: 4, fits: true }); // A3 sedikit tinggi, target G3
  expect(feed(p, at(d[3], 120), 3, d, 30)).toEqual({ switchTo: null, fits: true }); // G3 +120 tetap G
});

test('a different string mid-run restarts the count; unclear frames do not break it', () => {
  const p = new AutoStringPicker();
  for (let k = 1; k < AUTO_STABLE_FRAMES; k++) {
    p.push(T[5], 0, T);
    expect(p.push(null, 0, T)).toEqual({ switchTo: null, fits: true });
  }
  expect(p.push(T[4], 0, T).switchTo).toBeNull(); // senar lain: mulai lagi
  expect(feed(p, T[4], 0, T, AUTO_STABLE_FRAMES - 1).switchTo).toBe(4);
});

test('drop D: low D goes to string 6', () => {
  const d = hzOf('dropD');
  expect(feed(new AutoStringPicker(), 73.5, 2, d).switchTo).toBe(0);
});
