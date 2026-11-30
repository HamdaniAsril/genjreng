import { OnsetDetector } from '../../src/mic/onset';

const STEP = 0.04;
/** Mendorong rms konstan selama `dur` detik mulai t0; mengembalikan waktu onset yang terdeteksi. */
const feed = (d: OnsetDetector, t0: number, dur: number, rms: number | ((dt: number) => number)) => {
  const hits: number[] = [];
  for (let t = t0; t < t0 + dur - 1e-9; t += STEP) {
    const v = typeof rms === 'number' ? rms : rms(t - t0);
    if (d.push(t, v)) hits.push(t);
  }
  return hits;
};

test('one onset per attack, re-armed after the sound falls quiet', () => {
  const d = new OnsetDetector();
  expect(feed(d, 0, 1, 0.001)).toEqual([]);
  const first = feed(d, 1, 1, 0.1);
  expect(first).toHaveLength(1);
  expect(first[0]).toBeCloseTo(1, 6);
  expect(feed(d, 2, 0.5, 0.001)).toEqual([]);
  expect(feed(d, 2.5, 0.5, 0.1)).toHaveLength(1);
});

test('threshold is never below 0.02', () => {
  const d = new OnsetDetector();
  expect(feed(d, 0, 2, 0.0001)).toEqual([]);
  expect(feed(d, 2, STEP, 0.019)).toEqual([]); // satu frame: lantai hampir tidak naik
  expect(feed(d, 2.04, 0.2, 0.0001)).toEqual([]);
  expect(feed(d, 2.24, 0.5, 0.021)).toHaveLength(1);
});

test('threshold follows 3 x the quiet noise floor', () => {
  const d = new OnsetDetector();
  expect(feed(d, 0, 4, 0.012)).toEqual([]); // ruangan agak ramai: lantai ≈ 0.012 → ambang ≈ 0.036
  expect(feed(d, 4, 0.5, 0.03)).toEqual([]);
  expect(feed(d, 4.5, 0.5, 0.012)).toEqual([]);
  expect(feed(d, 5, 0.5, 0.05)).toHaveLength(1);
});

test('a fresh pluck on a still-ringing string counts, a smooth decay does not', () => {
  const d = new OnsetDetector();
  feed(d, 0, 1, 0.001);
  expect(feed(d, 1, 2, (dt) => 0.2 * Math.exp(-dt))).toHaveLength(1); // meluruh ke ≈ 0.027, masih di atas ambang
  expect(feed(d, 3, 0.5, 0.15)).toHaveLength(1);
});
