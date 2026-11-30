import { FLAVOR_C, renderPluck, SynthBank } from '../../src/audio/synth';
import { detectPitch } from '../../src/mic/yin';
import { fretHz } from '../../src/music/theory';
import { FakeAudioContext } from '../helpers/fakeAudio';
import { mulberry32 } from '../helpers/signals';

test('synth pitch accurate', () => {
  const x = renderPluck(fretHz(0, 0), 32000, FLAVOR_C, mulberry32(1));
  expect(x.length).toBe(Math.floor(32000 * 2.8));
  const r = detectPitch(x.subarray(6400, 6400 + 4096), 32000);
  expect(Math.abs(1200 * Math.log2(r.hz! / 82.407))).toBeLessThan(3);
  expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-3);
});

test('synth pitch accurate on a high fretted note', () => {
  const hz = fretHz(5, 12);
  const x = renderPluck(hz, 32000, FLAVOR_C, mulberry32(2));
  const r = detectPitch(x.subarray(3200, 3200 + 2048), 32000);
  expect(Math.abs(1200 * Math.log2(r.hz! / hz))).toBeLessThan(3);
});

test('SynthBank rate 32000 and caches buffers', () => {
  const ctx = new FakeAudioContext();
  const bank = new SynthBank(ctx as unknown as BaseAudioContext);
  const a = bank.buffer(1, 2);
  expect(a.sampleRate).toBe(32000);
  expect(bank.buffer(1, 2)).toBe(a);
  expect(bank.buffer(1, 3)).not.toBe(a);
});
