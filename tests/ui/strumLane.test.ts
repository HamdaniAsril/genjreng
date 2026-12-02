import { LANE_AMP, LANE_CELL_W, LANE_MID, laneBallU, lanePoint, laneWidth, wavePath } from '../../src/ui/strumLane';

test('the hand crosses the strings exactly at every half-beat (when the sound comes out)', () => {
  for (let i = 0; i <= 8; i++) expect(lanePoint(i).y).toBeCloseTo(LANE_MID, 9);
});

test('down on the beat, up on the "and": lowest mid-way through a beat cell, highest mid-way through an "and"', () => {
  expect(lanePoint(0.5).y).toBeCloseTo(LANE_MID + LANE_AMP, 9);
  expect(lanePoint(1.5).y).toBeCloseTo(LANE_MID - LANE_AMP, 9);
  // Baru lewat ketukan: bergerak turun (y naik). Baru lewat "dan": bergerak naik.
  expect(lanePoint(0.1).y).toBeGreaterThan(LANE_MID);
  expect(lanePoint(1.1).y).toBeLessThan(LANE_MID);
});

test('time moves the hand evenly from left to right', () => {
  expect(lanePoint(1).x - lanePoint(0).x).toBeCloseTo(LANE_CELL_W, 9);
  expect(lanePoint(2.5).x - lanePoint(2).x).toBeCloseTo(LANE_CELL_W / 2, 9);
});

test('the wave spans the whole lane for 8 cells and for the 6-cell waltz', () => {
  for (const n of [8, 6]) {
    const xs = [...wavePath(n).matchAll(/[ML]([\d.-]+) /g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(laneWidth(n));
  }
});

test('the wave is exactly one bar: it crosses the strings once per mark, no extra crossing', () => {
  for (const n of [8, 6]) {
    const ys = [...wavePath(n).matchAll(/[ML][\d.-]+ ([\d.-]+)/g)].map((m) => Number(m[1]) - LANE_MID);
    let crossings = 0;
    for (let k = 1; k < ys.length; k++) if (ys[k - 1] !== 0 && (ys[k] === 0 || Math.sign(ys[k]) !== Math.sign(ys[k - 1]))) crossings++;
    expect(crossings).toBe(n);
    // Mulai dan berakhir di puncak (setengah sel sebelum tanda pertama dan sesudah tanda terakhir).
    expect(Math.abs(ys[0])).toBeCloseTo(LANE_AMP, 6);
    expect(Math.abs(ys[ys.length - 1])).toBeCloseTo(LANE_AMP, 6);
  }
});

test('the ball leaving on the right comes back in from the left, at the same height', () => {
  expect(laneBallU(7.2, 8)).toBe(7.2);
  expect(laneBallU(7.6, 8)).toBeCloseTo(-0.4, 9);
  expect(lanePoint(laneBallU(7.6, 8)).y).toBeCloseTo(lanePoint(7.6).y, 9);
  expect(laneBallU(5.5, 6)).toBeCloseTo(-0.5, 9);
});

test('the wave fills the lane edge to edge (no empty strip at either side), the waltz too', () => {
  const xs = (d: string) => [...d.matchAll(/[ML]([\d.-]+) /g)].map((m) => Number(m[1]));
  for (const n of [8, 6]) {
    expect(Math.min(...xs(wavePath(n)))).toBeCloseTo(0, 6);
    expect(Math.max(...xs(wavePath(n)))).toBeCloseTo(laneWidth(n), 6);
  }
  // Waltz di kanvas selebar 8 sel: sel dilebarkan, lebar jalur sama dengan pola 4 ketukan.
  const wide = (LANE_CELL_W * 8) / 6;
  expect(laneWidth(6, wide)).toBeCloseTo(laneWidth(8), 6);
  expect(Math.max(...xs(wavePath(6, wide)))).toBeCloseTo(laneWidth(8), 6);
});
