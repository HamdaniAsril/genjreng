import { chromaFromSpectrum } from '../../src/mic/chroma';
import { detectChord, distinctChords, judgeStrum, StrumListener } from '../../src/mic/chordCheck';
import { CHORDS, CHORD_ORDER, soundingNotes, type ChordName, type ChordShape } from '../../src/music/chords';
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
test('one strong tone matching a single chord note (a held vowel) is unsure, not kurang', () => {
  expect(judge([164.81], 'Em')).toBe('tidakYakin');
  expect(judge([196], 'C')).toBe('tidakYakin');
  expect(judge([130.81], 'C')).toBe('tidakYakin');
});
test('noise and silence are unsure', () => {
  expect(judgeStrum(chromaFromSpectrum(noiseDb(3), 48000, 8192), CHORDS.Em)).toBe('tidakYakin');
  expect(judgeStrum(chromaFromSpectrum(new Float32Array(4096).fill(-100), 48000, 8192), CHORDS.Em)).toBe('tidakYakin');
});

const ALL = CHORD_ORDER.map((n) => CHORDS[n]);
const heard = (freqs: number[], among: readonly ChordShape[] = distinctChords(ALL)) =>
  detectChord(chromaFromSpectrum(spectrumDb(freqs), 48000, 8192), among)?.name ?? null;

test('every chord strummed is recognised as itself among all 72 (chords that sound the same: the one being learned)', () => {
  for (const name of CHORD_ORDER) expect(heard(hz(name), distinctChords(ALL, CHORDS[name])), name).toBe(name);
});
test('chords with exactly the same notes keep only one, preferring the chord being learned', () => {
  const kept = distinctChords(ALL);
  expect(kept.length).toBeLessThan(ALL.length);
  expect(kept.map((c) => c.name)).toContain('Asus2');
  expect(kept.map((c) => c.name)).not.toContain('Esus4'); // Esus4 = E A B = Asus2
  expect(distinctChords(ALL, CHORDS.Esus4).map((c) => c.name)).toContain('Esus4');
});
test('a different chord is recognised as that chord (Em page, E strummed → E)', () => {
  expect(heard(hz('E'))).toBe('E');
  expect(heard(hz('Am'))).toBe('Am');
});
test('unclear sounds are not recognised (screen stays quiet)', () => {
  expect(heard([164.81])).toBeNull(); // satu nada / vokal
  expect(detectChord(chromaFromSpectrum(noiseDb(3), 48000, 8192), ALL)).toBeNull();
  expect(detectChord(new Float64Array(12), ALL)).toBeNull();
  expect(heard(hz('Em').filter((f) => Math.abs(f - 196) > 1))).toBeNull(); // Em tanpa G
});

const STEP = 0.02;
test('strum listener recognises once after the window', () => {
  const em = chromaFromSpectrum(spectrumDb(hz('Em')), 48000, 8192);
  const quiet = chromaFromSpectrum(noiseDb(7), 48000, 8192);
  const l = new StrumListener(ALL);
  const out: { t: number; name: ChordName }[] = [];
  for (let t = 0; t < 4; t += STEP) {
    const onset = t >= 1 - 1e-9;
    const c = l.push({ t, rms: onset ? 0.2 * Math.exp(-(t - 1)) : 0.001, chroma: onset ? em : quiet });
    if (c !== null) out.push({ t, name: c.name });
  }
  expect(out).toHaveLength(1);
  expect(out[0].name).toBe('Em');
  expect(out[0].t).toBeGreaterThanOrEqual(1.8 - 1e-9);
  expect(out[0].t).toBeLessThan(1.8 + 2 * STEP);

  // Tanpa onset: chroma kunci yang sempurna pun tidak pernah dinilai.
  const silent = new StrumListener(ALL);
  for (let t = 0; t < 4; t += STEP) expect(silent.push({ t, rms: 0.001, chroma: em })).toBeNull();
});
test('strum listener stays silent when the strum is unclear', () => {
  const noise = chromaFromSpectrum(noiseDb(11), 48000, 8192);
  const l = new StrumListener(ALL);
  for (let t = 0; t < 3; t += STEP) {
    expect(l.push({ t, rms: t >= 1 ? 0.2 * Math.exp(-(t - 1)) : 0.001, chroma: noise })).toBeNull();
  }
});
test('strum listener tells the screen when chroma is needed', () => {
  const em = chromaFromSpectrum(spectrumDb(hz('Em')), 48000, 8192);
  const l = new StrumListener(ALL);
  expect(l.wantsChroma(0)).toBe(false);
  l.push({ t: 0, rms: 0.001, chroma: em });
  l.push({ t: 1, rms: 0.2, chroma: em });
  expect(l.wantsChroma(1.04)).toBe(false);
  expect(l.wantsChroma(1.1)).toBe(true);
  expect(l.wantsChroma(1.79)).toBe(true);
  expect(l.wantsChroma(1.85)).toBe(false);
});
