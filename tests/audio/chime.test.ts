import { CHIME_GAP_S, CHIME_LENGTH_S, CHIME_NOTES_HZ, playTunedChime } from '../../src/audio/chime';
import { FakeAudioContext, FakeOscillator, unlockedEngine } from '../helpers/fakeAudio';

test('plays two rising notes, short and fading, into the master output', async () => {
  const c = new FakeAudioContext();
  const e = await unlockedEngine(c);
  c.currentTime = 10;
  playTunedChime(e);
  const osc = c.nodes.filter((n): n is FakeOscillator => n instanceof FakeOscillator);
  expect(osc.map((o) => o.params.frequency.value)).toEqual([...CHIME_NOTES_HZ]);
  expect(osc[1].starts[0] - osc[0].starts[0]).toBeCloseTo(CHIME_GAP_S, 9);
  for (const o of osc) {
    expect(o.starts[0]).toBeGreaterThanOrEqual(10);
    expect(o.stops[0] - o.starts[0]).toBeCloseTo(CHIME_LENGTH_S, 9);
    const g = o.connections[0] as { params: { gain: { calls: { fn: string; args: number[] }[] } }; connections: unknown[] };
    expect(g.params.gain.calls.map((x) => x.fn)).toEqual(['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime']);
    expect(g.params.gain.calls[2].args[0]).toBe(0); // meluruh ke senyap
    expect(g.connections[0]).toBe(e.output);
  }
});

test('stays silent while audio is still locked', async () => {
  const c = new FakeAudioContext();
  const e = await unlockedEngine(c);
  c.state = 'suspended';
  playTunedChime(e);
  expect(c.nodes.some((n) => n instanceof FakeOscillator)).toBe(false);
});
