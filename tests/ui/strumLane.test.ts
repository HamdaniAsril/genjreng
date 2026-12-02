import { LANE_AMP, LANE_CELL_W, LANE_MID, lanePoint, laneWidth, wavePath } from '../../src/ui/strumLane';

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
