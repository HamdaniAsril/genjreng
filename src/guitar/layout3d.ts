import type { StrIdx } from '../music/theory';
import type { GuitarCalibration, Vec3 } from './calibration';
import { fretDistance, pointOnString, stringLine, stringSpacingAtNut } from './geometry';
import type { CameraPreset } from './view';

// Hitungan murni untuk tampilan 3D (tanpa Three.js), supaya orientasi dan pembingkaian bisa dites.

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const norm = (a: Vec3): Vec3 => scale(a, 1 / length(a));
const mid = (a: Vec3, b: Vec3): Vec3 => scale({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }, 0.5);

export const CAMERA_TILT_DEG = 12;
export const DOT_MIN_PX = 22;
const DOT_DIAMETER = 0.9;
const NECK_BEFORE_NUT = 0.8;
/** Bingkai leher berakhir di fret 3 + setengah jarak ke fret 4: semua kunci v1 ada di fret 1–3. */
const NECK_LAST_FRET = 3;
const NECK_PAST_LAST = 0.5;
const NECK_MARGIN = 1.15;
const BODY_WIDTH_RADII = 4.4;
/** Bingkai 'hole': berpusat di tengah keenam senar di atas lubang; lebar minimal diameter lubang; tinggi = rentang senar + 0.7 jarak antarsenar di tiap sisi (tinggi yang menentukan di layar 3:2). */
const HOLE_HALF_WIDTH_RADII = 1;
const HOLE_SPACINGS_OUTSIDE = 0.7;
const ARROW_BESIDE_HOLE = 1.4;
const ARROW_LIFT = 1.5;
const VIB_AMPLITUDE = 0.35;
const VIB_DECAY_S = 0.9;
export const VIB_DURATION_S = 4;

/**
 * Basis ortonormal tangan-kanan di ruang kalibrasi:
 * axis = nut → saddle, up = normal papan fret (dibuat tegak lurus axis), across = up × axis (arah senar 6 → senar 1).
 */
export function guitarBasis(c: GuitarCalibration): { origin: Vec3; axis: Vec3; across: Vec3; up: Vec3 } {
  const origin = mid(c.nut.bass, c.nut.treble);
  const axis = norm(sub(mid(c.saddle.bass, c.saddle.treble), origin));
  const up = norm(sub(c.up, scale(axis, dot(c.up, axis))));
  return { origin, axis, across: cross(up, axis), up };
}

/**
 * Bingkai tampilan (koordinat dunia Three.js): x ke kanan layar, y ke atas layar, z ke arah kamera.
 * Asal di tengah nut. Mode kanan: nut → saddle = +x (kepala gitar di kiri), senar 6 di atas (+y),
 * papan fret menghadap +z. Pemetaan ini cermin (determinan −1): dari depan, kepala di kiri dan senar 6
 * di atas hanya bisa didapat dengan mencerminkan model. Mode kidal: x dibalik lagi (determinan +1).
 * Baris matriks 3×3 (dikalikan dengan p − origin).
 */
export function displayRows(c: GuitarCalibration, leftHanded: boolean): [Vec3, Vec3, Vec3] {
  const b = guitarBasis(c);
  return [scale(b.axis, leftHanded ? -1 : 1), scale(b.across, -1), b.up];
}

export function toDisplay(c: GuitarCalibration, p: Vec3, leftHanded: boolean): Vec3 {
  const [rx, ry, rz] = displayRows(c, leftHanded);
  const d = sub(p, guitarBasis(c).origin);
  return { x: dot(rx, d), y: dot(ry, d), z: dot(rz, d) };
}

function neckEnd(c: GuitarCalibration): number {
  const last = fretDistance(c, NECK_LAST_FRET);
  return last + NECK_PAST_LAST * (fretDistance(c, NECK_LAST_FRET + 1) - last);
}

/** Lebar papan fret di ujung bingkai leher: rentang senar + satu jarak antarsenar. */
function fretboardWidth(c: GuitarCalibration): number {
  const d = neckEnd(c);
  return length(sub(pointOnString(c, 5, d), pointOnString(c, 0, d))) + stringSpacingAtNut(c);
}

/** Pusat dan setengah ukuran yang harus terlihat, di bidang senar (koordinat tampilan). */
export function presetFrame(
  c: GuitarCalibration,
  preset: CameraPreset,
  leftHanded: boolean,
): { target: Vec3; halfWidth: number; halfHeight: number } {
  if (preset === 'neck') {
    const from = -NECK_BEFORE_NUT * fretDistance(c, 1);
    const to = neckEnd(c);
    const center = (from + to) / 2;
    return {
      target: { x: leftHanded ? -center : center, y: 0, z: 0 },
      halfWidth: (to - from) / 2,
      halfHeight: (fretboardWidth(c) * NECK_MARGIN) / 2,
    };
  }
  if (preset === 'hole') {
    const bass = holeLabelPoint(c, 0);
    const treble = holeLabelPoint(c, 5);
    const span = length(sub(treble, bass));
    return {
      target: toDisplay(c, mid(bass, treble), leftHanded),
      halfWidth: HOLE_HALF_WIDTH_RADII * c.soundhole.radius,
      halfHeight: span / 2 + (HOLE_SPACINGS_OUTSIDE * span) / 5,
    };
  }
  return {
    target: toDisplay(c, c.soundhole.center, leftHanded),
    halfWidth: (BODY_WIDTH_RADII * c.soundhole.radius) / 2,
    halfHeight: 0,
  };
}

/** Titik di senar i tepat di atas pusat lubang suara (ruang kalibrasi): tempat tombol nama nada. */
export function holeLabelPoint(c: GuitarCalibration, i: StrIdx): Vec3 {
  const b = guitarBasis(c);
  return pointOnString(c, i, dot(sub(c.soundhole.center, b.origin), b.axis));
}

/** Jarak kamera supaya bingkai muat di layar dengan fov vertikal dan rasio lebar/tinggi tertentu. */
export function frameDistance(frame: { halfWidth: number; halfHeight: number }, fovDeg: number, aspect: number): number {
  const t = Math.tan((fovDeg * Math.PI) / 360);
  return Math.max(frame.halfWidth / (t * aspect), frame.halfHeight / t);
}

/** Diameter bulatan jari (unit dunia): 0.9 × jarak antarsenar, minimal DOT_MIN_PX di layar. */
export function dotDiameter(c: GuitarCalibration, pxPerUnit: number): number {
  return Math.max(DOT_DIAMETER * stringSpacingAtNut(c), DOT_MIN_PX / pxPerUnit);
}

export interface CodeString {
  start: Vec3;
  end: Vec3;
  length: number;
  radius: number;
  /** Arah geser getaran: tegak lurus senar, di bidang papan fret. */
  across: Vec3;
  up: Vec3;
  color: string;
}

/** Senar buatan kode di ruang kalibrasi. */
export function codeStrings(c: GuitarCalibration): CodeString[] {
  const b = guitarBasis(c);
  const spacing = stringSpacingAtNut(c);
  return ([0, 1, 2, 3, 4, 5] as const).map((i) => {
    const line = stringLine(c, i);
    const radius = spacing * (0.06 + ((0.035 - 0.06) * i) / 5);
    const lift = c.stringsMerged ? scale(b.up, 0.3 * radius) : { x: 0, y: 0, z: 0 };
    const start = { x: line.start.x + lift.x, y: line.start.y + lift.y, z: line.start.z + lift.z };
    const end = { x: line.end.x + lift.x, y: line.end.y + lift.y, z: line.end.z + lift.z };
    const along = norm(sub(end, start));
    return {
      start,
      end,
      length: length(sub(end, start)),
      radius,
      across: norm(cross(b.up, along)),
      up: b.up,
      color: i <= 2 ? '#b08d57' : '#d9d9d9',
    };
  });
}

/** Bagian senar (0 = nut, 1 = saddle) tempat fret yang ditekan. Fret 0 = 0. */
export function fretFraction(c: GuitarCalibration, i: StrIdx, fret: number): number {
  if (fret <= 0) return 0;
  const line = stringLine(c, i);
  const p = pointOnString(c, i, fretDistance(c, fret));
  return length(sub(p, line.start)) / length(sub(line.end, line.start));
}

/**
 * Simpangan getaran di titik s (0 = nut, 1 = saddle) senar i, t detik setelah dipetik.
 * Hanya bagian dari fret yang ditekan sampai saddle yang bergetar.
 */
export function stringDisplacement(c: GuitarCalibration, i: StrIdx, fretFrac: number, s: number, t: number): number {
  if (s <= fretFrac || s >= 1 || t < 0) return 0;
  const u = (s - fretFrac) / (1 - fretFrac);
  const a = VIB_AMPLITUDE * stringSpacingAtNut(c);
  const f = 18 + 2 * i;
  return a * Math.sin(Math.PI * u) * Math.cos(2 * Math.PI * f * t) * Math.exp(-t / VIB_DECAY_S);
}

/** Jalur panah genjreng di samping lubang suara (koordinat tampilan): dari senar 6 ke senar 1. */
export function strumArrowPath(c: GuitarCalibration, leftHanded: boolean): { from: Vec3; to: Vec3 } {
  const b = guitarBasis(c);
  const along = dot(sub(c.soundhole.center, b.origin), b.axis) + ARROW_BESIDE_HOLE * c.soundhole.radius;
  const lift = scale(b.up, ARROW_LIFT * stringSpacingAtNut(c));
  const at = (i: StrIdx) => {
    const p = pointOnString(c, i, along);
    return toDisplay(c, { x: p.x + lift.x, y: p.y + lift.y, z: p.z + lift.z }, leftHanded);
  };
  return { from: at(0), to: at(5) };
}
