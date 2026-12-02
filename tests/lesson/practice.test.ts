import { PracticeController, type PracticeDeps } from '../../src/lesson/practice';
import { PATTERNS } from '../../src/music/patterns';
import { VisualQueue } from '../../src/audio/scheduler';
import type { CellInfo } from '../../src/lesson/timeline';

const setup = (chords: ('Em' | 'G')[] = ['Em']) => {
  let now = 0;
  const ticks: [number, boolean][] = [];
  const strums: [string, string, number][] = [];
  const countIns: number[] = [];
  const cells: CellInfo[] = [];
  const bars: number[] = [];
  const queue = new VisualQueue();
  const release = vi.fn();
  const acquire = vi.fn(() => Promise.resolve());
  const deps: PracticeDeps = {
    clock: () => now,
    timers: { setInterval: (() => 1) as any, clearInterval: vi.fn() as any },
    strum: (c, d, w) => strums.push([c, d, w]),
    tick: (w, a) => ticks.push([w, a]),
    atVisual: (w, fn) => queue.push(w, fn),
    wakeLock: { acquire, release },
  };
  const p = new PracticeController({ chords, pattern: PATTERNS.turun }, deps, {
    onCountIn: (n) => countIns.push(n),
    onCell: (i) => cells.push(i),
    onBarsCompleted: (b) => bars.push(b),
  });
  // Majukan jam dan jalankan tick penjadwal; deps.timers.setInterval palsu, jadi penjadwal dipanggil lewat clock.
  const advance = (to: number) => {
    now = to;
    (p as any).scheduler.tick();
    queue.flush(to);
  };
  return { p, ticks, strums, countIns, cells, bars, release, acquire, advance };
};

test('count-in then first strum on the 4th beat at 60 bpm', () => {
  const s = setup();
  s.p.start(60, true);
  for (let t = 0; t <= 3.2; t += 0.05) s.advance(t);
  expect(s.ticks.slice(0, 4)).toEqual([[0.1, false], [1.1, false], [2.1, false], [3.1, true]]);
  expect(s.countIns).toEqual([3, 2, 1]);
  expect(s.strums[0]).toEqual(['Em', 'D', 3.1]);
  expect(s.strums).toHaveLength(1);
  expect(s.cells[0]).toMatchObject({ cell: 0 });
  expect(s.acquire).toHaveBeenCalledTimes(1);
});

test('count-in scales with tempo (120 bpm: beat 0.5 s)', () => {
  const s = setup();
  s.p.start(120, true);
  for (let t = 0; t <= 1.7; t += 0.05) s.advance(t);
  expect(s.ticks.slice(0, 4).map(([w]) => +w.toFixed(3))).toEqual([0.1, 0.6, 1.1, 1.6]);
  expect(s.strums[0][2]).toBeCloseTo(1.6);
});

test('example sound off → ticks only', () => {
  const s = setup();
  s.p.start(60, false);
  for (let t = 0; t <= 5; t += 0.05) s.advance(t);
  expect(s.strums).toHaveLength(0);
  expect(s.ticks.map(([w]) => +w.toFixed(3))).toEqual([0.1, 1.1, 2.1, 3.1, 4.1, 5.1]);
});

test('setExampleSound toggles strums while running', () => {
  const s = setup();
  s.p.start(60, false);
  for (let t = 0; t <= 3.2; t += 0.05) s.advance(t);
  expect(s.strums).toHaveLength(0);
  s.p.setExampleSound(true);
  for (let t = 3.25; t <= 4.2; t += 0.05) s.advance(t);
  expect(s.strums.map((x) => x[2])).toEqual([4.1]);
});

test('stop releases wake lock once and schedules nothing more', () => {
  const s = setup();
  s.p.start(60, true);
  s.advance(0);
  s.p.stop();
  s.p.stop();
  expect(s.release).toHaveBeenCalledTimes(1);
  expect(s.p.running).toBe(false);
  const n = s.ticks.length;
  for (let t = 0.5; t <= 6; t += 0.1) s.advance(t);
  expect(s.ticks).toHaveLength(n);
  expect(s.strums).toHaveLength(0);
});

test('bars completed reported after 8 cells, counted per start', () => {
  const s = setup();
  s.p.start(60, false);
  // sel 7 jatuh di 6.6; birama selesai setengah ketukan sesudahnya (7.1)
  for (let t = 0; t <= 7.0; t += 0.05) s.advance(t);
  expect(s.bars).toEqual([]);
  for (let t = 7.05; t <= 7.2; t += 0.05) s.advance(t);
  expect(s.bars).toEqual([1]);
  s.p.stop();
  s.p.start(60, false);
  for (let t = 8; t <= 8 + 7.2; t += 0.05) s.advance(t);
  expect(s.bars).toEqual([1, 1]);
});

test('invalid bpm is ignored, valid is clamped', () => {
  const s = setup();
  for (const bad of [0, -5, NaN, Infinity]) {
    s.p.start(bad, true);
    expect(s.p.running).toBe(false);
  }
  expect(s.acquire).not.toHaveBeenCalled();
  s.p.start(300, false);
  for (let t = 0; t <= 1.2; t += 0.05) s.advance(t);
  expect(s.ticks.slice(0, 2).map(([w]) => +w.toFixed(3))).toEqual([0.1, 0.6]);
  s.p.setBpm(NaN);
  s.p.setBpm(-1);
  s.p.setBpm(10);
  expect((s.p as any).bpm).toBe(50);
});

test('setChords swaps the chord mid-run: no new count-in, beat keeps going', () => {
  const s = setup();
  s.p.start(60, true);
  for (let t = 0; t <= 4.2; t += 0.05) s.advance(t);
  expect(s.strums.map((x) => x[0])).toEqual(['Em', 'Em']);
  s.p.setChords(['G']);
  for (let t = 4.25; t <= 6.2; t += 0.05) s.advance(t);
  expect(s.countIns).toEqual([3, 2, 1]);
  expect(s.strums.map((x) => x[0])).toEqual(['Em', 'Em', 'G', 'G']);
  expect(s.strums.map((x) => +x[2].toFixed(3))).toEqual([3.1, 4.1, 5.1, 6.1]);
  expect(s.p.running).toBe(true);
});
