import { StepScheduler, VisualQueue } from '../../src/audio/scheduler';
import { scheduleTick } from '../../src/audio/metronome';
import { AudioEngine } from '../../src/audio/engine';
import { FakeAudioContext, FakeOscillator } from '../helpers/fakeAudio';

const setup = () => {
  let now = 10;
  const calls: [number, number][] = [];
  const timers = { setInterval: (() => 1) as any, clearInterval: vi.fn() as any };
  const s = new StepScheduler(() => now, timers);
  return { s, calls, timers, set: (t: number) => { now = t; } };
};

test('60 bpm eighth steps every 0.5 s within lookahead', () => {
  const { s, calls, set } = setup();
  s.start(60, 10, (n, t) => calls.push([n, t]));
  s.tick();
  expect(calls).toEqual([[0, 10]]);
  set(10.45);
  s.tick();
  expect(calls.at(-1)).toEqual([1, 10.5]);
});
test('setBpm affects the next step', () => {
  const { s, calls, set } = setup();
  s.start(60, 10, (n, t) => calls.push([n, t]));
  s.tick();
  s.setBpm(120);
  set(10.45); s.tick();
  set(10.7); s.tick();
  expect(calls.map(c => c[1])).toEqual([10, 10.5, 10.75]);
});
test('time jump skips missed steps, no burst, step numbers keep counting', () => {
  const { s, calls, set } = setup();
  s.start(60, 10, (n, t) => calls.push([n, t]));
  s.tick();
  set(20); s.tick();
  expect(calls.slice(1).every(([, t]) => t >= 19.95)).toBe(true);
  expect(calls.length).toBeLessThanOrEqual(3);
  expect(calls.at(-1)![0]).toBe(20);
});
test('stop clears interval and schedules nothing more', () => {
  const { s, calls, timers, set } = setup();
  s.start(60, 10, (n, t) => calls.push([n, t]));
  expect(s.running).toBe(true);
  s.stop();
  set(11); s.tick();
  expect(calls).toHaveLength(0);
  expect(s.running).toBe(false);
  expect(timers.clearInterval).toHaveBeenCalled();
});
test('visual queue fires once at its time', () => {
  const q = new VisualQueue();
  const fn = vi.fn();
  q.push(1, fn);
  q.flush(0.99);
  expect(fn).not.toHaveBeenCalled();
  q.flush(1); q.flush(2);
  expect(fn).toHaveBeenCalledTimes(1);
});

async function engine() {
  const fake = new FakeAudioContext();
  const e = new AudioEngine({ createContext: () => fake as unknown as AudioContext });
  await e.unlock();
  return { e, fake };
}
const oscs = (fake: FakeAudioContext) => fake.nodes.filter((n): n is FakeOscillator => n instanceof FakeOscillator);

test('tick sound: triangle, accent 1760 Hz, start/stop times, through envelope into output', async () => {
  const { e, fake } = await engine();
  scheduleTick(e, 3, true);
  const [osc] = oscs(fake);
  expect(osc.type).toBe('triangle');
  expect(osc.params.frequency.value).toBe(1760);
  expect(osc.starts).toEqual([3]);
  expect(osc.stops).toEqual([3.06]);
  const env = osc.connections[0] as any;
  expect(env.connections).toContain(e.output);
  scheduleTick(e, 4, false);
  expect(oscs(fake)[1].params.frequency.value).toBe(1320);
});
test('tick calls ensureRunning and noteSound', async () => {
  const { e, fake } = await engine();
  fake.state = 'interrupted';
  const heard = vi.fn();
  e.onFirstSound(heard);
  scheduleTick(e, 1, false);
  expect(fake.resumeCalls).toBe(1);
  expect(heard).toHaveBeenCalledTimes(1);
});
test('no tick while mic is active', async () => {
  const { e, fake } = await engine();
  e.setMicActive(true);
  scheduleTick(e, 1, true);
  expect(oscs(fake)).toHaveLength(0);
});
