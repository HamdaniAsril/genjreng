import { CALIBRATION, type GuitarCalibration } from '../../src/guitar/calibration';
import {
  fingerDotPosition,
  fretDistance,
  markerPosition,
  MARKER_BEHIND_NUT,
  pointOnString,
  scaleLength,
  stringLine,
  stringSpacingAtNut,
} from '../../src/guitar/geometry';

const v = (x: number, y = 0, z = 0) => ({ x, y, z });
const C: GuitarCalibration = {
  modelUrl: '',
  nut: { bass: v(0, 0, 21), treble: v(0, 0, -14) },
  saddle: { bass: v(650, 0, 31.5), treble: v(650, 0, -21) },
  fretOffsets: null,
  up: v(0, 1, 0),
  hideMeshNames: [],
  stringsMerged: false,
  stringFilter: null,
  soundhole: { center: v(450), radius: 50 },
  posts: [v(-60, 0, 20), v(-90, 0, 22), v(-120, 0, 24), v(-120, 0, -24), v(-90, 0, -22), v(-60, 0, -20)],
};
// Simetris: sumbu leher tepat di sumbu x, jadi jarak dari nut = x.
const S: GuitarCalibration = { ...C, nut: { bass: v(0, 0, 20), treble: v(0, 0, -20) }, saddle: { bass: v(650, 0, 30), treble: v(650, 0, -30) } };

test('equal-temperament frets', () => {
  expect(fretDistance(C, 12)).toBeCloseTo(325, 2);
  expect(fretDistance(C, 1)).toBeCloseTo(36.48, 2);
});

test('string lines run nut to saddle, bass first', () => {
  expect(stringLine(C, 0).start).toEqual(v(0, 0, 21));
  expect(stringLine(C, 5).end).toEqual(v(650, 0, -21));
});

test('finger dot sits 60% toward the fret, lifted', () => {
  const p = fingerDotPosition(C, 1, 2),
    a = fretDistance(C, 1),
    b = fretDistance(C, 2);
  expect(p.x).toBeCloseTo(a + 0.6 * (b - a), 1);
  expect(p.y).toBeCloseTo(0.35 * stringSpacingAtNut(C), 3);
});

test('markers sit just behind the nut: past its ±6 mm thickness, within two string spacings', () => {
  for (const i of [0, 5] as const) {
    const behind = -markerPosition(C, i).x;
    expect(behind - stringSpacingAtNut(C) / 2).toBeGreaterThan(6);
    expect(behind).toBeLessThan(2 * stringSpacingAtNut(C));
  }
});

test('measured offsets win', () => expect(fretDistance({ ...C, fretOffsets: [40, 76] }, 2)).toBe(76));

test('real calibration is sane', () => {
  const d = Array.from({ length: 12 }, (_, k) => fretDistance(CALIBRATION, k + 1));
  d.slice(1).forEach((x, k) => expect(x).toBeGreaterThan(d[k]));
  expect(d[11] / scaleLength(CALIBRATION)).toBeGreaterThan(0.45);
  expect(d[11] / scaleLength(CALIBRATION)).toBeLessThan(0.55);
});

test('fret 0 is the nut, short offsets fall back to equal temperament', () => {
  expect(fretDistance(C, 0)).toBe(0);
  const short = { ...S, fretOffsets: [40] };
  expect(fretDistance(short, 1)).toBe(40);
  expect(fretDistance(short, 2)).toBeCloseTo(650 * (1 - 2 ** (-2 / 12)), 6);
});

test('finger dot on fret 1 starts from the nut', () => {
  const p = fingerDotPosition(S, 0, 1);
  expect(p.x).toBeCloseTo(0.6 * fretDistance(S, 1), 6);
  expect(p.y).toBeCloseTo(0.35 * 8, 6);
});

test('points on a string stay on that string', () => {
  const p = pointOnString(S, 5, 325);
  expect(p.x).toBeCloseTo(325, 6);
  expect(p.z).toBeCloseTo(-25, 6);
  expect(markerPosition(S, 2).x).toBeCloseTo(-MARKER_BEHIND_NUT * fretDistance(S, 1), 6);
  expect(stringSpacingAtNut(C)).toBeCloseTo(7, 6);
});

test('real calibration: a fret-3 dot lands between frets 2 and 3', () => {
  const L = scaleLength(CALIBRATION);
  expect(L).toBeGreaterThan(600);
  expect(L).toBeLessThan(630);
  const { nut, saddle } = CALIBRATION;
  const mid = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
    v((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const n = mid(nut.bass, nut.treble), s = mid(saddle.bass, saddle.treble);
  const along = (p: { x: number; y: number; z: number }) =>
    ((p.x - n.x) * (s.x - n.x) + (p.y - n.y) * (s.y - n.y) + (p.z - n.z) * (s.z - n.z)) / L;
  for (const i of [0, 5] as const) {
    const d = along(fingerDotPosition(CALIBRATION, i, 3));
    expect(d).toBeGreaterThan(fretDistance(CALIBRATION, 2));
    expect(d).toBeLessThan(fretDistance(CALIBRATION, 3));
  }
});
