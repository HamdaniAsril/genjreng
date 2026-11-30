import { TunerModel, type TunerReading } from '../../src/mic/tuner';
import { tunerHint } from '../../src/copy';

const T = 82.407;
const fr = (t: number, c: number, clarity = 0.97) => ({ t, hz: T * 2 ** (c / 1200), clarity, rms: 0.1 });
const run = (m: TunerModel, c: number, t0: number, dur: number, step = 0.05) => {
  let r!: TunerReading;
  for (let t = t0; t <= t0 + dur; t += step) r = m.push(fr(t, c));
  return r;
};

test('in tune then tuned after 1 s', () => {
  const m = new TunerModel(T);
  expect(run(m, 2, 0, 0.3).state).toBe('pas');
  expect(run(m, 2, 0.35, 1.0).tuned).toBe(true);
});
test('not tuned before 1 s of pas', () => {
  const r = run(new TunerModel(T), 2, 0, 0.5);
  expect(r.state).toBe('pas');
  expect(r.tuned).toBe(false);
});
test('far below gives low with far hint', () => {
  const r = run(new TunerModel(T), -400, 0, 0.5);
  expect(r.state).toBe('rendah');
  expect(r.needle).toBe(-50);
  expect(tunerHint(r, 0)).toBe('Masih jauh di bawah, kencangkan');
});
test('slightly low and slightly high hints', () => {
  expect(tunerHint(run(new TunerModel(T), -30, 0, 0.5), 0)).toBe('Kencangkan sedikit');
  expect(tunerHint(run(new TunerModel(T), 30, 0, 0.5), 0)).toBe('Kendurkan sedikit');
});
test('over-high needs 0.6 s before warning', () => {
  const m = new TunerModel(T);
  expect(run(m, 150, 0, 0.3).state).toBe('tinggi');
  const r = run(m, 150, 0.35, 0.4);
  expect(r.state).toBe('terlaluTinggi');
  expect(tunerHint(r, 0)).toBe('Terlalu tinggi, kendurkan dulu');
});
test('octave error is ignored, never pas', () => {
  const r = run(new TunerModel(T), 1200, 0, 1);
  expect(r.state).toBe('menunggu');
  expect(r.needle).toBeNull();
});
test('low clarity stays waiting (noisy room)', () => {
  const m = new TunerModel(T);
  let r!: TunerReading;
  for (let t = 0; t < 1; t += 0.05) r = m.push(fr(t, 3, 0.5));
  expect(r.state).toBe('menunggu');
});
test('low rms and null hz are ignored', () => {
  const m = new TunerModel(T);
  expect(m.push({ t: 0, hz: T, clarity: 0.99, rms: 0.005 }).state).toBe('menunggu');
  expect(m.push({ t: 0.05, hz: null, clarity: 0, rms: 0.1 }).state).toBe('menunggu');
});
test('hysteresis', () => {
  const m = new TunerModel(T);
  run(m, 4, 0, 0.3);
  expect(run(m, 7, 0.35, 0.3).state).toBe('pas');
  expect(run(m, 9, 0.7, 0.3).state).toBe('tinggi');
});
test('single outlier does not break pas', () => {
  const m = new TunerModel(T);
  run(m, 2, 0, 0.3);
  m.push(fr(0.35, 300));
  expect(run(m, 2, 0.4, 0.1).state).toBe('pas');
});
test('returns to waiting after 0.5 s without valid frames', () => {
  const m = new TunerModel(T);
  run(m, 2, 0, 0.3);
  expect(m.push(fr(0.5, 2, 0.2)).state).toBe('pas');
  const r = m.push(fr(1.0, 2, 0.2));
  expect(r.state).toBe('menunggu');
  expect(r.needle).toBeNull();
});
test('setTarget resets the reading', () => {
  const m = new TunerModel(T);
  run(m, 2, 0, 0.3);
  m.setTarget(110);
  expect(m.push(fr(0.4, 2, 0.2)).state).toBe('menunggu');
});
test('hint texts for waiting, pas and tuned', () => {
  const w = { state: 'menunggu', cents: null, needle: null, tuned: false } as const;
  expect(tunerHint(w, 1)).toBe(''); // menunggu: tanpa pesan
  expect(tunerHint({ state: 'pas', cents: 1, needle: 1, tuned: false }, 1)).toBe('Pas!');
  expect(tunerHint({ state: 'pas', cents: 1, needle: 1, tuned: true }, 1)).toBe('Senar 5 sudah pas');
});
test('lastAccepted tells whether the frame was used (clear, plausible pitch)', () => {
  const m = new TunerModel(T);
  m.push({ t: 0, hz: T, clarity: 0.95, rms: 0.05 });
  expect(m.lastAccepted).toBe(true);
  m.push({ t: 0.04, hz: T, clarity: 0.5, rms: 0.05 });
  expect(m.lastAccepted).toBe(false);
  m.push({ t: 0.08, hz: T * 4, clarity: 0.95, rms: 0.05 }); // 2400 sen: salah baca, diabaikan
  expect(m.lastAccepted).toBe(false);
});
