import { AudioEngine } from '../../src/audio/engine';
import { MicInput } from '../../src/mic/input';
import { FakeAnalyser, FakeAudioContext, FakeNode, unlockedEngine } from '../helpers/fakeAudio';

test.each([['NotAllowedError', 'ditolak'], ['SecurityError', 'ditolak'], ['NotFoundError', 'tidakAda'], ['OverconstrainedError', 'tidakAda'], ['TypeError', 'lainnya']])('maps %s', async (name, err) => {
  const e = await unlockedEngine();
  const mic = new MicInput(e, () => Promise.reject(Object.assign(new Error(), { name })));
  expect(await mic.start()).toMatchObject({ ok: false, error: err });
  expect(e.micActive).toBe(false);
  expect(mic.active).toBe(false);
});

test('no getUserMedia is unsupported', async () =>
  expect(await new MicInput(await unlockedEngine(), undefined).start()).toEqual({ ok: false, error: 'tidakDidukung' }));

test('success gates audio and passes raw constraints; stop releases', async () => {
  const c = new FakeAudioContext();
  const e = await unlockedEngine(c);
  let seen: MediaStreamConstraints | null = null;
  let stopped = 0;
  const stream = { getTracks: () => [{ stop: () => stopped++ }] } as unknown as MediaStream;
  const mic = new MicInput(e, (k) => { seen = k; return Promise.resolve(stream); });
  expect(await mic.start()).toEqual({ ok: true });
  expect(seen).toEqual({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  expect(e.micActive).toBe(true);
  expect(mic.active).toBe(true);
  expect(mic.sampleRate).toBe(48000);
  const analysers = c.nodes.filter((n): n is FakeAnalyser => n instanceof FakeAnalyser);
  expect(analysers.map((a) => a.fftSize).sort()).toEqual([4096, 8192]);
  const src = c.nodes.find((n) => n.kind === 'mediaStreamSource') as FakeNode;
  expect(src.connections).toHaveLength(2);
  mic.stop();
  expect(stopped).toBe(1);
  expect(e.micActive).toBe(false);
  expect(mic.active).toBe(false);
  mic.stop();
  expect(stopped).toBe(1);
});

test('readTimeDomain and readSpectrumDb read from the analysers', async () => {
  const c = new FakeAudioContext();
  const mic = new MicInput(await unlockedEngine(c), () => Promise.resolve({ getTracks: () => [] } as unknown as MediaStream));
  await mic.start();
  const [time, freq] = c.nodes.filter((n): n is FakeAnalyser => n instanceof FakeAnalyser).sort((a, b) => a.fftSize - b.fftSize);
  time.timeData = new Float32Array(4096).fill(0.25);
  const buf = new Float32Array(4096);
  mic.readTimeDomain(buf);
  expect(buf[10]).toBe(0.25);
  freq.freqData = new Float32Array(4096).fill(-42);
  const sp = new Float32Array(4096);
  mic.readSpectrumDb(sp);
  expect(sp[5]).toBe(-42);
});

test('start while active does not request a second stream', async () => {
  let calls = 0;
  const mic = new MicInput(await unlockedEngine(), () => (calls++, Promise.resolve({ getTracks: () => [] } as unknown as MediaStream)));
  await mic.start();
  expect(await mic.start()).toEqual({ ok: true });
  expect(calls).toBe(1);
});

test('stop while start pending: not active, tracks stopped, cancelled result', async () => {
  const e = await unlockedEngine();
  let stopped = 0;
  let resolve!: (s: MediaStream) => void;
  const stream = { getTracks: () => [{ stop: () => stopped++ }] } as unknown as MediaStream;
  const mic = new MicInput(e, () => new Promise<MediaStream>((r) => (resolve = r)));
  const p = mic.start();
  mic.stop();
  resolve(stream);
  expect(await p).toEqual({ ok: false, error: 'dibatalkan' });
  expect(stopped).toBe(1);
  expect(mic.active).toBe(false);
  expect(e.micActive).toBe(false);
});

test('start after stop reopens instead of reusing the stale promise', async () => {
  const e = await unlockedEngine();
  const resolvers: Array<(s: MediaStream) => void> = [];
  let stopped = 0;
  const mk = () => ({ getTracks: () => [{ stop: () => stopped++ }] }) as unknown as MediaStream;
  const mic = new MicInput(e, () => new Promise<MediaStream>((r) => resolvers.push(r)));
  const first = mic.start();
  mic.stop();
  const second = mic.start();
  expect(resolvers).toHaveLength(2);
  resolvers[0](mk());
  resolvers[1](mk());
  expect(await first).toEqual({ ok: false, error: 'dibatalkan' });
  expect(await second).toEqual({ ok: true });
  expect(mic.active).toBe(true);
  expect(e.micActive).toBe(true);
  expect(stopped).toBe(1);
});

test('two quick start() calls share one open', async () => {
  const e = await unlockedEngine();
  let calls = 0;
  const mic = new MicInput(e, () => { calls++; return Promise.resolve({ getTracks: () => [] } as unknown as MediaStream); });
  const [a, b] = await Promise.all([mic.start(), mic.start()]);
  expect(a).toEqual({ ok: true });
  expect(b).toEqual({ ok: true });
  expect(calls).toBe(1);
});

test('other failures keep the browser error name so the message can show it', async () => {
  const mic = new MicInput(await unlockedEngine(), () => Promise.reject(Object.assign(new Error(), { name: 'NotReadableError' })));
  expect(await mic.start()).toEqual({ ok: false, error: 'lainnya', code: 'NotReadableError' });
});

test('iPhone audio session: switched to play-and-record before getUserMedia, back to playback if it fails', async () => {
  const nav = { audioSession: { type: 'auto' } };
  const e = new AudioEngine({ createContext: () => new FakeAudioContext() as unknown as AudioContext, nav });
  await e.unlock();
  expect(nav.audioSession.type).toBe('playback');
  let typeAtCall = '';
  const mic = new MicInput(e, () => {
    typeAtCall = nav.audioSession.type;
    return Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }));
  });
  await mic.start();
  expect(typeAtCall).toBe('play-and-record');
  expect(nav.audioSession.type).toBe('playback');
});

test('InvalidStateError: retried once with the automatic audio session (browsers like Arc)', async () => {
  const nav = { audioSession: { type: 'auto' } };
  const e = new AudioEngine({ createContext: () => new FakeAudioContext() as unknown as AudioContext, nav });
  await e.unlock();
  const types: string[] = [];
  const mic = new MicInput(e, () => {
    types.push(nav.audioSession.type);
    return types.length === 1
      ? Promise.reject(Object.assign(new Error(), { name: 'InvalidStateError' }))
      : Promise.resolve({ getTracks: () => [] } as unknown as MediaStream);
  });
  expect(await mic.start()).toEqual({ ok: true });
  expect(types).toEqual(['play-and-record', 'auto']);
  expect(nav.audioSession.type).toBe('play-and-record');
});
