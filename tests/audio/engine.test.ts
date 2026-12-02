import { AudioEngine, RESUME_WAIT_MS } from '../../src/audio/engine';
import { GuitarVoice } from '../../src/audio/guitarVoice';
import { SynthBank } from '../../src/audio/synth';
import { FakeAudioContext } from '../helpers/fakeAudio';

const make = (c: FakeAudioContext, nav?: { audioSession?: { type: string } }) =>
  new AudioEngine({ createContext: () => c as unknown as AudioContext, nav });

test('unlock creates one context and sets playback session', async () => {
  const nav = { audioSession: { type: 'auto' } };
  let made = 0;
  const e = new AudioEngine({ createContext: () => (made++, new FakeAudioContext() as unknown as AudioContext), nav });
  await e.unlock();
  await e.unlock();
  expect(made).toBe(1);
  expect(nav.audioSession.type).toBe('playback');
});

test('ctx throws before unlock', () => {
  expect(() => make(new FakeAudioContext()).ctx).toThrow();
});

test.each(['suspended', 'interrupted'])('ensureRunning resumes when %s', async (st) => {
  const c = new FakeAudioContext();
  const e = make(c);
  await e.unlock();
  c.state = st;
  c.resumeCalls = 0;
  await e.ensureRunning();
  expect(c.resumeCalls).toBe(1);
});

test('ensureRunning does not resume or reject when running / resume fails', async () => {
  const c = new FakeAudioContext();
  const e = make(c);
  await e.unlock();
  c.resumeCalls = 0;
  await e.ensureRunning();
  expect(c.resumeCalls).toBe(0);
  c.state = 'interrupted';
  c.resume = () => Promise.reject(new Error('nope'));
  await expect(e.ensureRunning()).resolves.toBeUndefined();
});

test('mic gate stops sound and blocks playback', async () => {
  const nav = { audioSession: { type: 'auto' } };
  const c = new FakeAudioContext();
  const e = make(c, nav);
  await e.unlock();
  const v = new GuitarVoice(e, new SynthBank(e.ctx));
  v.pluck(0, 0, 0, 1);
  e.setMicActive(true);
  expect(e.micActive).toBe(true);
  expect(c.sources[0].stops.length).toBeGreaterThan(0);
  expect(nav.audioSession.type).toBe('play-and-record');
  expect(v.pluck(1, 0, 0, 1)).toBe(false);
  e.setMicActive(false);
  expect(nav.audioSession.type).toBe('playback');
  expect(v.pluck(1, 0, 0, 1)).toBe(true);
});

test('outputLatency adds output and base latency, missing counts as 0', async () => {
  const c = new FakeAudioContext();
  const e = make(c);
  await e.unlock();
  c.outputLatency = 0.02;
  c.baseLatency = 0.005;
  expect(e.outputLatency()).toBeCloseTo(0.025, 6);
  c.outputLatency = undefined as unknown as number;
  expect(e.outputLatency()).toBeCloseTo(0.005, 6);
});

test('onFirstSound fires once, also for late subscribers', async () => {
  const e = make(new FakeAudioContext());
  await e.unlock();
  let a = 0, b = 0;
  e.onFirstSound(() => a++);
  e.noteSound();
  e.noteSound();
  e.onFirstSound(() => b++);
  expect([a, b]).toEqual([1, 1]);
});

test('master path is connected to destination', async () => {
  const c = new FakeAudioContext();
  const e = make(c);
  await e.unlock();
  expect(e.output).toBeTruthy();
  expect(e.reverbSend).toBeTruthy();
});

test('ensureRunning gives up waiting when resume() hangs (iPhone after the mic), so taps still act', async () => {
  vi.useFakeTimers();
  try {
    const c = new FakeAudioContext();
    const e = make(c);
    await e.unlock();
    c.state = 'interrupted' as AudioContextState;
    c.resume = () => new Promise<void>(() => {});
    let done = false;
    void e.unlock().then(() => (done = true));
    await vi.advanceTimersByTimeAsync(RESUME_WAIT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
