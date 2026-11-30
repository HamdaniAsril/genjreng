import { chromaFromSpectrum } from '../../src/mic/chroma';
import { judgeStrum, PluckChecker, StrumListener, type PluckStatus, type StrumVerdict } from '../../src/mic/chordCheck';
import { CHORDS, soundingNotes, type ChordName } from '../../src/music/chords';
import type { StrIdx } from '../../src/music/theory';
import { mulberry32 } from '../helpers/signals';
import { noiseDb, spectrumDb } from '../helpers/spectrum';

const hz = (n: ChordName) => soundingNotes(CHORDS[n]).map((s) => s.hz);
const judge = (freqs: number[], n: ChordName) => judgeStrum(chromaFromSpectrum(spectrumDb(freqs), 48000, 8192), CHORDS[n]);

test('chroma is 12 values normalised to max 1', () => {
  const c = chromaFromSpectrum(spectrumDb([110]), 48000, 8192);
  expect(c).toHaveLength(12);
  expect(Math.max(...c)).toBeCloseTo(1, 9);
  expect(c.indexOf(1)).toBe(9); // A
});
test('chroma of an all-silent spectrum is all zeros, not NaN', () => {
  const c = chromaFromSpectrum(new Float32Array(4096).fill(-Infinity), 48000, 8192);
  expect([...c]).toEqual(new Array(12).fill(0));
  expect(judgeStrum(c, CHORDS.Em)).toBe('tidakYakin');
});

test('clean Em', () => expect(judge(hz('Em'), 'Em')).toBe('bersih'));
test('clean C despite harmonics', () => expect(judge(hz('C'), 'C')).toBe('bersih'));
test('Em without G is missing a note', () => expect(judge(hz('Em').filter((f) => Math.abs(f - 196) > 1), 'Em')).toBe('kurang'));
test('Am played for C is not clean', () => expect(judge(hz('Am'), 'C')).not.toBe('bersih'));
test('noise and silence are unsure', () => {
  expect(judgeStrum(chromaFromSpectrum(noiseDb(3), 48000, 8192), CHORDS.Em)).toBe('tidakYakin');
  expect(judgeStrum(chromaFromSpectrum(new Float32Array(4096).fill(-100), 48000, 8192), CHORDS.Em)).toBe('tidakYakin');
});

const STEP = 0.02;
test('strum listener judges once after the window', () => {
  const em = chromaFromSpectrum(spectrumDb(hz('Em')), 48000, 8192);
  const quiet = chromaFromSpectrum(noiseDb(7), 48000, 8192);
  const l = new StrumListener(CHORDS.Em);
  const out: { t: number; v: StrumVerdict }[] = [];
  for (let t = 0; t < 4; t += STEP) {
    const onset = t >= 1 - 1e-9;
    const v = l.push({ t, rms: onset ? 0.2 * Math.exp(-(t - 1)) : 0.001, chroma: onset ? em : quiet });
    if (v !== null) out.push({ t, v });
  }
  expect(out).toHaveLength(1);
  expect(out[0].v).toBe('bersih');
  expect(out[0].t).toBeGreaterThanOrEqual(1.8 - 1e-9);
  expect(out[0].t).toBeLessThan(1.8 + 2 * STEP);

  // Tanpa onset: chroma kunci yang sempurna pun tidak pernah dinilai.
  const silent = new StrumListener(CHORDS.Em);
  for (let t = 0; t < 4; t += STEP) expect(silent.push({ t, rms: 0.001, chroma: em })).toBeNull();
});
test('strum listener stays silent when the strum is unclear', () => {
  const noise = chromaFromSpectrum(noiseDb(11), 48000, 8192);
  const l = new StrumListener(CHORDS.Em);
  for (let t = 0; t < 3; t += STEP) {
    expect(l.push({ t, rms: t >= 1 ? 0.2 * Math.exp(-(t - 1)) : 0.001, chroma: noise })).toBeNull();
  }
});
test('strum listener tells the screen when chroma is needed', () => {
  const em = chromaFromSpectrum(spectrumDb(hz('Em')), 48000, 8192);
  const l = new StrumListener(CHORDS.Em);
  expect(l.wantsChroma(0)).toBe(false);
  l.push({ t: 0, rms: 0.001, chroma: em });
  l.push({ t: 1, rms: 0.2, chroma: em });
  expect(l.wantsChroma(1.04)).toBe(false);
  expect(l.wantsChroma(1.1)).toBe(true);
  expect(l.wantsChroma(1.79)).toBe(true);
  expect(l.wantsChroma(1.85)).toBe(false);
});

type Out = { i: StrIdx; status: PluckStatus };
const pf = (t: number, hz: number | null, clarity = 0.95, rms = 0.1) => ({ t, hz, clarity, rms });
/** Mendorong frame ke pemeriksa; `frame(dt)` memberi frame untuk waktu relatif. Mengembalikan keluaran bukan-null. */
const run = (c: PluckChecker, t0: number, dur: number, frame: (t: number) => ReturnType<typeof pf>): Out[] => {
  const outs: Out[] = [];
  for (let t = t0; t < t0 + dur - 1e-9; t += STEP) {
    const r = c.push(frame(t));
    if (r) outs.push(r);
  }
  return outs;
};
const quiet = (c: PluckChecker, t0: number, dur = 0.5) => run(c, t0, dur, (t) => pf(t, null, 0, 0.001));
const pluckAt = (c: PluckChecker, t0: number, hz: number, dur = 0.3) => run(c, t0, dur, (t) => pf(t, hz));

test('pluck checker order is the sounding strings from string 6 to 1', () => {
  expect(new PluckChecker(CHORDS.Em).order).toEqual([0, 1, 2, 3, 4, 5]);
  expect(new PluckChecker(CHORDS.C).order).toEqual([1, 2, 3, 4, 5]);
  expect(new PluckChecker(CHORDS.D).order).toEqual([2, 3, 4, 5]);
});
test('pluck checker: good, wrong twice, then fixed', () => {
  const c = new PluckChecker(CHORDS.Em);
  expect(c.current()).toBe(0);
  expect(quiet(c, 0)).toEqual([]);
  expect(pluckAt(c, 0.5, 82.4)).toEqual([{ i: 0, status: 'bunyi' }]);
  expect(c.current()).toBe(1);
  expect(quiet(c, 0.8)).toEqual([]);
  expect(pluckAt(c, 1.3, 110)).toEqual([]);
  expect(quiet(c, 1.6)).toEqual([]);
  expect(pluckAt(c, 2.1, 110)).toEqual([{ i: 1, status: 'belumPas' }]);
  expect(c.current()).toBe(1);
  expect(c.results().get(1)).toBe('belumPas');
  expect(quiet(c, 2.4)).toEqual([]);
  expect(pluckAt(c, 2.9, 123.5)).toEqual([{ i: 1, status: 'bunyi' }]);
  expect(c.current()).toBe(2);
  expect(c.results().get(0)).toBe('bunyi');
  expect(c.results().get(1)).toBe('bunyi');
});
test('pluck checker: one stable frame is not enough (needs 0.15 s)', () => {
  const c = new PluckChecker(CHORDS.Em);
  quiet(c, 0);
  expect(pluckAt(c, 0.5, 82.4, 0.1)).toEqual([]);
  expect(c.current()).toBe(0);
});
test('pluck checker: muffled twice → teredam', () => {
  const c = new PluckChecker(CHORDS.Em);
  quiet(c, 0);
  expect(run(c, 0.5, 1.6, (t) => pf(t, 82.4, 0.4))).toEqual([]);
  quiet(c, 2.1);
  expect(run(c, 2.6, 1.6, (t) => pf(t, 82.4, 0.4))).toEqual([{ i: 0, status: 'teredam' }]);
  expect(c.current()).toBe(0);
  expect(c.results().get(0)).toBe('teredam');
});
test('pluck checker: octave counts as good', () => {
  const c = new PluckChecker(CHORDS.Em);
  quiet(c, 0);
  expect(pluckAt(c, 0.5, 164.8)).toEqual([{ i: 0, status: 'bunyi' }]);
});
test('pluck checker: noise without onset emits nothing', () => {
  const c = new PluckChecker(CHORDS.Em);
  const rnd = mulberry32(5);
  for (let t = 0; t < 5; t += STEP) {
    expect(c.push(pf(t, 70 + rnd() * 400, rnd(), 0.005))).toBeNull();
  }
  expect(c.current()).toBe(0);
  expect(c.results().size).toBe(0);
});
test('pluck checker: skip moves on and ends after the last string', () => {
  const c = new PluckChecker(CHORDS.D);
  c.skip();
  expect(c.current()).toBe(3);
  c.skip();
  c.skip();
  c.skip();
  expect(c.current()).toBeNull();
  c.skip();
  expect(c.current()).toBeNull();
  expect(c.results().size).toBe(0);
  quiet(c, 0);
  expect(pluckAt(c, 0.5, 146.8)).toEqual([]);
});
