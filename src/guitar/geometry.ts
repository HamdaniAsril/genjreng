import type { StrIdx } from '../music/theory';
import type { GuitarCalibration, Vec3 } from './calibration';

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, scale(sub(b, a), t));
const midpoint = (a: Vec3, b: Vec3): Vec3 => lerp(a, b, 0.5);

const DOT_POSITION = 0.6;
const DOT_LIFT = 0.35;
/**
 * Tanda ✕/○ tepat di belakang sambungan (nut), di sisi kepala gitar: 0,3 × jarak nut→fret 1 (±11 mm) dari tepi nut
 * = tebal nut (±6 mm) + sedikit celah + jari-jari tanda (½ jarak antarsenar).
 */
export const MARKER_BEHIND_NUT = 0.3;

function neckAxis(c: GuitarCalibration): { origin: Vec3; dir: Vec3 } {
  const origin = midpoint(c.nut.bass, c.nut.treble);
  const span = sub(midpoint(c.saddle.bass, c.saddle.treble), origin);
  return { origin, dir: scale(span, 1 / length(span)) };
}

export function scaleLength(c: GuitarCalibration): number {
  return length(sub(midpoint(c.saddle.bass, c.saddle.treble), midpoint(c.nut.bass, c.nut.treble)));
}

export function fretDistance(c: GuitarCalibration, fret: number): number {
  if (fret <= 0) return 0;
  const measured = c.fretOffsets?.[fret - 1];
  if (measured !== undefined) return measured;
  return scaleLength(c) * (1 - 2 ** (-fret / 12));
}

export function stringLine(c: GuitarCalibration, i: StrIdx): { start: Vec3; end: Vec3 } {
  const t = i / 5;
  return { start: lerp(c.nut.bass, c.nut.treble, t), end: lerp(c.saddle.bass, c.saddle.treble, t) };
}

/** Titik di senar i yang berjarak distFromNut dari nut, diukur sepanjang sumbu leher seperti fret. */
export function pointOnString(c: GuitarCalibration, i: StrIdx, distFromNut: number): Vec3 {
  const { start, end } = stringLine(c, i);
  const axis = neckAxis(c);
  const startAlong = dot(sub(start, axis.origin), axis.dir);
  const t = (distFromNut - startAlong) / dot(sub(end, start), axis.dir);
  return lerp(start, end, t);
}

export function stringSpacingAtNut(c: GuitarCalibration): number {
  return length(sub(c.nut.treble, c.nut.bass)) / 5;
}

export function fingerDotPosition(c: GuitarCalibration, i: StrIdx, fret: number): Vec3 {
  const behind = fretDistance(c, fret - 1);
  const ahead = fretDistance(c, fret);
  const onString = pointOnString(c, i, behind + DOT_POSITION * (ahead - behind));
  const up = scale(c.up, 1 / length(c.up));
  return add(onString, scale(up, DOT_LIFT * stringSpacingAtNut(c)));
}

/** Tempat tanda ✕/○, di garis senar sebelum nut ke arah kepala gitar. */
export function markerPosition(c: GuitarCalibration, i: StrIdx): Vec3 {
  return pointOnString(c, i, -MARKER_BEHIND_NUT * fretDistance(c, 1));
}
