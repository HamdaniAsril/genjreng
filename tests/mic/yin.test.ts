import { detectPitch } from '../../src/mic/yin';
import { tone, whiteNoise } from '../helpers/signals';

const SR = 48000, N = 4096;
const cents = (hz: number | null, ref: number) => 1200 * Math.log2((hz ?? 0) / ref);
test('low E', () => { const r = detectPitch(tone(82.407, SR, N), SR); expect(Math.abs(cents(r.hz, 82.407))).toBeLessThan(2); expect(r.clarity).toBeGreaterThan(0.9); });
test('high E', () => expect(Math.abs(cents(detectPitch(tone(329.628, SR, N), SR).hz, 329.628))).toBeLessThan(2));
test('strong 2nd harmonic does not cause octave error', () => expect(Math.abs(cents(detectPitch(tone(110, SR, N, [1, 1.6, 0.6]), SR).hz, 110))).toBeLessThan(3));
test('noisy G still found', () => expect(Math.abs(cents(detectPitch(tone(196, SR, N, undefined, 0.05), SR).hz, 196))).toBeLessThan(5));
test('silence gives null', () => expect(detectPitch(new Float32Array(N), SR).hz).toBeNull());
test('white noise gives null or low clarity', () => { const r = detectPitch(whiteNoise(N, 0.3, 7), SR); expect(r.hz === null || r.clarity < 0.6).toBe(true); });
