import { AudioEngine } from '../../src/audio/engine';
import { GuitarVoice } from '../../src/audio/guitarVoice';
import { SampleBank, type LoadedSample } from '../../src/audio/samples';
import { SynthBank } from '../../src/audio/synth';
import { CHORDS } from '../../src/music/chords';
import type { StrIdx } from '../../src/music/theory';
import { FakeAudioContext, FakeBuffer, type FakeParam, type FakeSource } from '../helpers/fakeAudio';

const SAMPLE: LoadedSample = {
  file: 'E2.mp3', hz: 82.36, midi: 40,
  buffer: new FakeBuffer(1, 10, 48000) as unknown as AudioBuffer,
  onsetS: 0.03, norm: 2,
};

async function setup(opts: { bank?: boolean; rand?: () => number } = {}) {
  const c = new FakeAudioContext();
  const e = new AudioEngine({ createContext: () => c as unknown as AudioContext });
  await e.unlock();
  const v = new GuitarVoice(e, new SynthBank(e.ctx), opts.rand ?? (() => 0.5));
  if (opts.bank !== false) v.setSampleBank(new SampleBank([SAMPLE]));
  return { c, e, v };
}
const starts = (c: FakeAudioContext) => c.sources.map(s => s.starts[0].when);
const gainOf = (s: FakeSource) => (s.connections[0] as { params: { gain: FakeParam } }).params.gain;

test('sample path uses measured pitch and onset', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 1, 1);
  const s = c.sources[0];
  expect((s.params.playbackRate.value)).toBeCloseTo(82.407 / 82.36, 6);
  expect(s.starts).toEqual([{ when: 1, offset: 0.03 }]);
  expect(gainOf(s).value).toBeCloseTo(2, 6);
});

test('synth fallback is used without a bank: rate ~1, offset 0', async () => {
  const { c, v } = await setup({ bank: false });
  v.pluck(0, 0, 1, 0.7);
  const s = c.sources[0];
  expect(s.params.playbackRate.value).toBeCloseTo(1, 2);
  expect(s.starts).toEqual([{ when: 1, offset: 0 }]);
  expect(gainOf(s).value).toBeCloseTo(0.7, 6);
});

test('same string damps previous voice', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 1, 1);
  v.pluck(0, 2, 2, 1);
  const first = gainOf(c.sources[0]);
  const ramps = first.calls.filter(k => k.fn === 'linearRampToValueAtTime' && k.args[0] === 0);
  expect(ramps).toHaveLength(1);
  expect(ramps[0].args[1]).toBeLessThanOrEqual(2.04 + 1e-9);
  expect(c.sources[0].stops[0]).toBeGreaterThanOrEqual(2.04);
  expect(gainOf(c.sources[1]).calls.filter(k => k.fn === 'linearRampToValueAtTime')).toHaveLength(0);
});

test('down strum Em: 6 starts, gaps 0.0128–0.0192', async () => {
  const { c, v } = await setup();
  v.strum(CHORDS.Em, 'D', 1);
  const t = starts(c);
  expect(t).toHaveLength(6);
  for (let i = 1; i < 6; i++) expect(t[i] - t[i - 1]).toBeCloseTo(0.016, 9);
});

test('strum gaps stay within +-20% for random extremes', async () => {
  for (const r of [0, 0.999999]) {
    const { c, v } = await setup({ rand: () => r });
    v.strum(CHORDS.Em, 'D', 1);
    const t = starts(c);
    for (let i = 1; i < 6; i++) {
      expect(t[i] - t[i - 1]).toBeGreaterThanOrEqual(0.0128 - 1e-9);
      expect(t[i] - t[i - 1]).toBeLessThanOrEqual(0.0192 + 1e-9);
    }
  }
});

test('up strum plays idx 5,4,3,2 only', async () => {
  const { c, v } = await setup();
  v.strum(CHORDS.Em, 'U', 1);
  expect(c.sources).toHaveLength(4);
  // sumber 0..3 = idx 5,4,3,2; pan senar 6 -0.25 + 0.1*idx
  const pans = c.sources.map(s => (s.connections[0] as { connections: { params: { pan: { value: number } } }[] }).connections[0].params.pan.value);
  expect(pans.map(p => Math.round((p + 0.25) / 0.1))).toEqual([5, 4, 3, 2]);
  const t = starts(c);
  expect(t[0]).toBe(1);
  expect(t[1]).toBeGreaterThan(t[0]);
  // naik lebih pelan dari turun: velocity dasar 0.55
  expect(gainOf(c.sources[0]).value).toBeCloseTo(0.55 * 0.78 * 2, 6);
});

test('C down strum damps muted string 6, starts 5', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 0.5, 1);
  const earlier = c.sources[0];
  v.strum(CHORDS.C, 'D', 1);
  const ramps = gainOf(earlier).calls.filter(k => k.fn === 'linearRampToValueAtTime' && k.args[0] === 0);
  expect(ramps).toHaveLength(1);
  expect(c.sources).toHaveLength(1 + 5);
  expect(c.sources.slice(1).every(s => s.starts.length === 1)).toBe(true);
});

test('voice cap 18', async () => {
  const { c, v } = await setup();
  for (let k = 0; k < 20; k++) {
    v.pluck((k % 6) as StrIdx, k % 4, k * 0.001, 1);
    expect(v.activeCount()).toBeLessThanOrEqual(18);
  }
  // pemberhentian karena batas jatuh di when+0.03; peredaman senar sama di when+0.06
  const evicted = c.sources
    .map((s, n) => ({ n, hit: s.stops.some(t => [18, 19].some(k => Math.abs(t - (k * 0.001 + 0.03)) < 1e-9)) }))
    .filter(x => x.hit).map(x => x.n);
  expect(evicted).toEqual([0, 1]);
});

test.each(['pluck', 'strum', 'arpeggio'] as const)('%s calls ensureRunning (iOS interrupted)', async (name) => {
  const { c, v } = await setup();
  c.state = 'interrupted';
  c.resumeCalls = 0;
  if (name === 'pluck') v.pluck(0, 0, 0, 1);
  else if (name === 'strum') v.strum(CHORDS.Em, 'D', 0);
  else v.arpeggio(CHORDS.Em, 0);
  expect(c.resumeCalls).toBe(1);
});

test('arpeggio steps 0.38 by default and damps muted strings', async () => {
  const { c, v } = await setup();
  v.arpeggio(CHORDS.Am, 1);
  expect(starts(c)).toEqual([1, 1.38, 1.76, 2.14, 2.52].map(x => expect.closeTo(x, 9)));
  const { c: c2, v: v2 } = await setup();
  v2.arpeggio(CHORDS.Em, 1, 0.2);
  expect(starts(c2)[5]).toBeCloseTo(2, 9);
});

test('mic active: strum and arpeggio are silent', async () => {
  const { c, e, v } = await setup();
  e.setMicActive(true);
  v.strum(CHORDS.Em, 'D', 0);
  v.arpeggio(CHORDS.Em, 0);
  expect(c.sources).toHaveLength(0);
});

test('stopAll silences every voice', async () => {
  const { c, v } = await setup();
  v.strum(CHORDS.Em, 'D', 0);
  v.stopAll();
  expect(c.sources.every(s => s.stops.length > 0)).toBe(true);
  expect(v.activeCount()).toBe(0);
});

function lowpassOf(src: FakeSource): number {
  let n: any = src;
  while (n && n.type !== 'lowpass') n = n.connections[0];
  return n.params.frequency.value;
}

test('sample voices use the sample chain (16000 Hz), fallback the synth chain (4200 Hz)', async () => {
  const a = await setup();
  const b = await setup({ bank: false });
  a.v.pluck(0, 0, 0, 1);
  b.v.pluck(0, 0, 0, 1);
  expect(lowpassOf(a.c.sources[0])).toBe(16000);
  expect(lowpassOf(b.c.sources[0])).toBe(4200);
});

test('stopAll inside the damp window does not bring a damped voice back up', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 1, 1);
  v.pluck(0, 2, 2, 1);
  c.currentTime = 2.01;
  const first = c.sources[0];
  const g = gainOf(first);
  const before = g.calls.length;
  const lastStop = first.stops[first.stops.length - 1];
  v.stopAll();
  expect(g.calls.length).toBe(before);
  expect(Math.min(...first.stops)).toBeLessThanOrEqual(lastStop); // stop hanya dimajukan
  expect(first.stops.every(t => t <= lastStop)).toBe(true);
  // suara kedua (belum meredup) tetap diredam dengan ramp
  expect(gainOf(c.sources[1]).rampsTo(0).length).toBe(1);
});

test('stopAll before the scheduled damp starts gives a fresh ramp to 0 from now', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 1, 1);
  v.pluck(0, 2, 2, 1); // meredam suara pertama pada t=2 (terjadwal ke depan)
  c.currentTime = 1.5;
  const first = c.sources[0];
  const g = gainOf(first);
  v.stopAll();
  const calls = g.calls.slice(-3);
  expect(calls.map(k => k.fn)).toEqual(['cancelScheduledValues', 'setValueAtTime', 'linearRampToValueAtTime']);
  expect(calls[0].args[0]).toBeCloseTo(1.5, 9);
  expect(calls[2].args[0]).toBe(0);
  expect(calls[2].args[1]).toBeCloseTo(1.52, 9);
  expect(first.stops[first.stops.length - 1]).toBeCloseTo(1.53, 9);
});

test('stop is never pulled before an already running damp ramp reaches 0', async () => {
  const { c, v } = await setup();
  v.pluck(0, 0, 1, 1);
  v.pluck(0, 2, 2, 1); // ramp 2.00 -> 2.04
  c.currentTime = 2.001;
  v.stopAll(); // t+0.03 = 2.031 < 2.04
  expect(Math.min(...c.sources[0].stops.slice(1))).toBeGreaterThanOrEqual(2.04 - 1e-9);
});
