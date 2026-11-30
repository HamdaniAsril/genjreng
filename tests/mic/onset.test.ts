import { OnsetDetector } from '../../src/mic/onset';
import { slidingRms } from '../helpers/signals';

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

test('a real pluck seen through an 85 ms rms window gives exactly one onset at 40–50 ms frames', () => {
  for (const step of [0.05, 1 / 24, 0.04]) {
    for (const peak of [0.05, 0.1, 0.3]) {
      for (const tau of [0.4, 1.5]) {
        for (let k = 0; k < 25; k++) {
          const t0 = 1 + (step * k) / 25; // fase frame berbeda-beda terhadap serangan
          const d = new OnsetDetector();
          let hits = 0;
          for (let t = 0; t < 4; t += step) if (d.push(t, slidingRms(t, [t0], peak, tau))) hits++;
          expect({ step, peak, tau, k, hits }).toEqual({ step, peak, tau, k, hits: 1 });
        }
      }
    }
  }
});

test('re-plucking a string that is still ringing (window rms) gives a second onset', () => {
  for (let k = 0; k < 10; k++) {
    const plucks = [1 + 0.005 * k, 3 + 0.004 * k];
    const d = new OnsetDetector();
    let hits = 0;
    for (let t = 0; t < 5; t += 0.05) if (d.push(t, slidingRms(t, plucks, 0.2, 1.5))) hits++;
    expect(hits).toBe(2);
  }
});

test('no onset during the first 0.3 s after start (noise floor warm-up)', () => {
  const d = new OnsetDetector();
  expect(feed(d, 0, 0.28, 0.1)).toEqual([]);
  expect(feed(d, 0.28, 1, 0.1)).toEqual([]); // bunyi yang sudah ada sejak mulai tidak dihitung
  expect(feed(d, 1.28, 0.3, 0.001)).toEqual([]);
  expect(feed(d, 1.58, 0.3, 0.1)).toHaveLength(1);
});
