import { statSync, readdirSync } from 'node:fs';
import { SAMPLE_TABLE } from '../../src/audio/sampleTable';
import { analyzeBuffer, nearestSample, SampleBank, loadSampleBank, type LoadedSample } from '../../src/audio/samples';
import { fretHz, type StrIdx } from '../../src/music/theory';

test('table has 27 notes from E2, with D#5 renamed', () => {
  expect(SAMPLE_TABLE).toHaveLength(27);
  expect(SAMPLE_TABLE[0]).toMatchObject({ file: 'E2.mp3', hz: 82.36 });
  expect(SAMPLE_TABLE.find(s => s.file === 'Ds5.mp3')?.hz).toBe(622.17);
  const hzs = SAMPLE_TABLE.map(s => s.hz);
  expect([...hzs].sort((a, b) => a - b)).toEqual(hzs);
});
test('every string, frets 0–19, shifts at most ~1 fret', () => {
  for (let i = 0; i < 6; i++) for (let f = 0; f <= 19; f++) {
    const t = fretHz(i as StrIdx, f);
    expect(Math.abs(12 * Math.log2(t / nearestSample(SAMPLE_TABLE, t).hz))).toBeLessThanOrEqual(1.12);
  }
});
test('trimmed files exist and total ≤ 1.2 MB', () => {
  const dir = 'public/audio/nilon';
  const files = readdirSync(dir).filter(f => f.endsWith('.mp3'));
  expect(files.sort()).toEqual(SAMPLE_TABLE.map(s => s.file).sort());
  const total = files.reduce((a, f) => a + statSync(`${dir}/${f}`).size, 0);
  console.log(`total rekaman: ${total} byte`);
  expect(total).toBeLessThanOrEqual(1_200_000);
});
test('analyzeBuffer finds onset and norm', () => {
  const sr = 48000, d = new Float32Array(sr);
  for (let i = 960; i < sr; i++) d[i] = 0.5 * Math.sin(i / 10);
  const r = analyzeBuffer(d, sr);
  expect(r.onsetS).toBeCloseTo(0.016, 3);
  expect(r.norm).toBeCloseTo(1.6, 2);
});
test('analyzeBuffer on silence', () => {
  expect(analyzeBuffer(new Float32Array(100), 44100)).toEqual({ onsetS: 0, norm: 1 });
});

const fake = (file: string, hz: number): LoadedSample =>
  ({ file, hz, midi: 0, buffer: {} as AudioBuffer, onsetS: 0, norm: 1 });

test('SampleBank.pick chooses by log distance and returns rate', () => {
  const bank = new SampleBank([fake('a', 100), fake('b', 200), fake('c', 400)]);
  // 100 vs 200: titik tengah geometris 141.4 Hz
  expect(bank.pick(140).sample.file).toBe('a');
  expect(bank.pick(143).sample.file).toBe('b');
  const p = bank.pick(220);
  expect(p.sample.file).toBe('b');
  expect(p.rate).toBeCloseTo(1.1, 10);
  expect(bank.pick(50).rate).toBeCloseTo(0.5, 10);
});

function fakeCtx(promiseForm: boolean) {
  const buf = { sampleRate: 1000, getChannelData: () => Float32Array.from([0, 0, 0.5, 0.25]) } as unknown as AudioBuffer;
  return {
    decodeAudioData: (_d: ArrayBuffer, ok?: (b: AudioBuffer) => void) => {
      if (promiseForm) return Promise.resolve(buf);
      ok!(buf);
      return undefined;
    },
  } as unknown as BaseAudioContext;
}

describe('loadSampleBank', () => {
  afterEach(() => vi.unstubAllGlobals());
  const table = [{ file: 'x.mp3', hz: 100, midi: 1 }, { file: 'y.mp3', hz: 200, midi: 2 }];

  for (const promiseForm of [true, false]) {
    test(`loads, analyzes and reports progress (${promiseForm ? 'promise' : 'callback'} decode)`, async () => {
      const urls: string[] = [];
      vi.stubGlobal('fetch', async (u: string) => { urls.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; });
      const prog: Array<[number, number]> = [];
      const bank = await loadSampleBank(fakeCtx(promiseForm), 'base/', table, (d, t) => prog.push([d, t]));
      expect(urls.sort()).toEqual(['base/x.mp3', 'base/y.mp3']);
      expect(prog).toEqual([[1, 2], [2, 2]]);
      const { sample } = bank.pick(200);
      expect(sample.file).toBe('y.mp3');
      expect(sample.norm).toBeCloseTo(1.6, 10);
      expect(sample.onsetS).toBe(0);
    });
  }

  test('rejects with clear error when a file fails', async () => {
    vi.stubGlobal('fetch', async (u: string) => ({ ok: !u.endsWith('y.mp3'), status: 404, arrayBuffer: async () => new ArrayBuffer(4) }));
    await expect(loadSampleBank(fakeCtx(true), 'b/', table)).rejects.toThrow(/y\.mp3.*HTTP 404/);
  });
});
