import { shouldShowSilentHint } from '../../src/audio/silentHint';
import { VoiceProvider } from '../../src/audio/voiceProvider';
import { AudioEngine } from '../../src/audio/engine';
import { SampleBank } from '../../src/audio/samples';
import { FakeAudioContext } from '../helpers/fakeAudio';

const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X)' };

test('iPhone without audioSession and not yet seen shows hint', () => {
  expect(shouldShowSilentHint(IPHONE, false)).toBe(true);
});
test('no hint once seen, with audioSession, or on non-iOS', () => {
  expect(shouldShowSilentHint(IPHONE, true)).toBe(false);
  expect(shouldShowSilentHint({ ...IPHONE, audioSession: { type: 'auto' } }, false)).toBe(false);
  expect(shouldShowSilentHint({ userAgent: 'Mozilla/5.0 (Linux; Android 13) Chrome/120' }, false)).toBe(false);
  expect(shouldShowSilentHint({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 }, false)).toBe(false);
});
test('iPad posing as Mac counts as iOS', () => {
  expect(shouldShowSilentHint({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 }, false)).toBe(true);
});

async function engine() {
  const e = new AudioEngine({ createContext: () => new FakeAudioContext() as unknown as AudioContext });
  await e.unlock();
  return e;
}

test('VoiceProvider returns one voice, loads from audio/nilon/ and reports progress', async () => {
  const e = await engine();
  const calls: string[] = [];
  const p = new VoiceProvider(e, 'audio/nilon/', async (_c, url, table, onProgress) => {
    calls.push(url);
    onProgress?.(3, table.length);
    return new SampleBank([]);
  });
  const seen: number[] = [];
  p.onSampleStatus(s => seen.push(s.done));
  expect(p.getVoice()).toBe(p.getVoice());
  expect(calls).toEqual(['audio/nilon/']);
  await Promise.resolve();
  await Promise.resolve();
  expect(seen).toContain(3);
  expect(p.sampleStatus()).toMatchObject({ state: 'ready', total: 27 });
});

test('VoiceProvider keeps the synth voice silently when loading fails', async () => {
  const e = await engine();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const p = new VoiceProvider(e, 'x/', () => Promise.reject(new Error('Rekaman E2.mp3 gagal dimuat: HTTP 404')));
  const v = p.getVoice();
  await new Promise(r => setTimeout(r, 0));
  expect(p.sampleStatus().state).toBe('failed');
  expect(warn).toHaveBeenCalledTimes(1);
  expect(v.pluck(0, 0, 0, 1)).toBe(true);
  warn.mockRestore();
});
