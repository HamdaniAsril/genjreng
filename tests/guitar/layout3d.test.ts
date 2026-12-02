import { CALIBRATION as C, type Vec3 } from '../../src/guitar/calibration';
import { fingerDotPosition, fretDistance, markerPosition, stringSpacingAtNut } from '../../src/guitar/geometry';
import {
  codeStrings,
  displayRows,
  dotDiameter,
  fretFraction,
  frameDistance,
  guitarBasis,
  headBasis,
  headStrings,
  presetFlip,
  presetView,
  presetFrame,
  neckLastFret,
  pluckGlow,
  stringDisplacement,
  VIB_DURATION_S,
  strumArrowPath,
  toDisplay,
} from '../../src/guitar/layout3d';

const det = (r: ReturnType<typeof displayRows>) =>
  r[0].x * (r[1].y * r[2].z - r[1].z * r[2].y) - r[0].y * (r[1].x * r[2].z - r[1].z * r[2].x) + r[0].z * (r[1].x * r[2].y - r[1].y * r[2].x);

describe('orientasi layar (kalibrasi nyata)', () => {
  test('mode kanan: kepala gitar di kiri, senar 6 di atas, papan fret menghadap kamera', () => {
    const nut = toDisplay(C, C.nut.bass, false);
    const saddle = toDisplay(C, C.saddle.bass, false);
    expect(saddle.x).toBeGreaterThan(nut.x + 500);
    expect(toDisplay(C, C.nut.bass, false).y).toBeGreaterThan(toDisplay(C, C.nut.treble, false).y);
    expect(toDisplay(C, C.saddle.bass, false).y).toBeGreaterThan(toDisplay(C, C.saddle.treble, false).y);
    const dot = fingerDotPosition(C, 1, 2);
    expect(toDisplay(C, dot, false).z).toBeGreaterThan(0); // bulatan diangkat ke arah kamera
    expect(toDisplay(C, markerPosition(C, 0), false).x).toBeLessThan(0); // ✕/○ di kiri nut
  });
  test('mode kidal: kepala gitar di kanan, senar 6 tetap di atas', () => {
    expect(toDisplay(C, C.saddle.bass, true).x).toBeLessThan(toDisplay(C, C.nut.bass, true).x - 500);
    expect(toDisplay(C, C.nut.bass, true).y).toBeGreaterThan(toDisplay(C, C.nut.treble, true).y);
  });
  test('basis ortonormal; mode kanan cermin, mode kidal tidak', () => {
    const b = guitarBasis(C);
    const d = (a: typeof b.axis, c: typeof b.axis) => a.x * c.x + a.y * c.y + a.z * c.z;
    expect(d(b.axis, b.up)).toBeCloseTo(0, 9);
    expect(d(b.axis, b.across)).toBeCloseTo(0, 9);
    expect(d(b.up, b.up)).toBeCloseTo(1, 9);
    expect(det(displayRows(C, false))).toBeCloseTo(-1, 9);
    expect(det(displayRows(C, true))).toBeCloseTo(1, 9);
  });
  test('tengah nut di asal; senar tetap di garis lurus mendatar', () => {
    const o = toDisplay(C, { x: (C.nut.bass.x + C.nut.treble.x) / 2, y: (C.nut.bass.y + C.nut.treble.y) / 2, z: (C.nut.bass.z + C.nut.treble.z) / 2 }, false);
    expect(Math.hypot(o.x, o.y, o.z)).toBeCloseTo(0, 9);
  });
});

describe('preset kamera', () => {
  test("'neck': dari 0.8 × fret 1 sebelum nut sampai fret 3 + setengah jarak fret 3→4", () => {
    const f = presetFrame(C, 'neck', false);
    const from = -0.8 * fretDistance(C, 1);
    const to = fretDistance(C, 3) + 0.5 * (fretDistance(C, 4) - fretDistance(C, 3));
    expect(f.target.x - f.halfWidth).toBeCloseTo(from, 6);
    expect(f.target.x + f.halfWidth).toBeCloseTo(to, 6);
    expect(f.halfHeight * 2).toBeGreaterThan(5 * stringSpacingAtNut(C) * 1.15);
    expect(presetFrame(C, 'neck', true).target.x).toBeCloseTo(-f.target.x, 9);
  });
  test("'neck' untuk kunci sampai fret 4 (B, Bm): bingkai sampai fret 4½, mulainya sama", () => {
    expect(neckLastFret(0)).toBe(3);
    expect(neckLastFret(3)).toBe(3);
    expect(neckLastFret(4)).toBe(4);
    const a = presetFrame(C, 'neck', false);
    const b = presetFrame(C, 'neck', false, 4);
    const to = fretDistance(C, 4) + 0.5 * (fretDistance(C, 5) - fretDistance(C, 4));
    expect(b.target.x + b.halfWidth).toBeCloseTo(to, 6);
    expect(b.target.x - b.halfWidth).toBeCloseTo(a.target.x - a.halfWidth, 6);
  });
  test("'body': di pusat lubang suara, lebar 4.4 × jari-jari", () => {
    const f = presetFrame(C, 'body', false);
    expect(f.target).toEqual(toDisplay(C, C.soundhole.center, false));
    expect(f.halfWidth * 2).toBeCloseTo(4.4 * C.soundhole.radius, 9);
  });
  describe("'head': kepala gitar dari depan", () => {
    const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: Vec3, b: Vec3): Vec3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    /** Posisi di layar (kanan, atas) relatif ke target bingkai, proyeksi tegak. */
    const screen = (lh: boolean) => {
      const v = presetView(C, 'head', lh);
      const f = presetFrame(C, 'head', lh);
      const right = cross(v.up, v.back);
      return (p: Vec3) => {
        const d = toDisplay(C, p, presetFlip('head', lh));
        const r = { x: d.x - f.target.x, y: d.y - f.target.y, z: d.z - f.target.z };
        return { x: dot(r, right), y: dot(r, v.up) };
      };
    };
    const nut = { x: (C.nut.bass.x + C.nut.treble.x) / 2, y: (C.nut.bass.y + C.nut.treble.y) / 2, z: (C.nut.bass.z + C.nut.treble.z) / 2 };
    test.each([false, true])('kidal=%s: ujung kepala di atas, nut di bawah, semua pasak di dalam bingkai', (lh) => {
      const s = screen(lh);
      const f = presetFrame(C, 'head', lh);
      expect(s(C.posts[2]).y).toBeGreaterThan(s(C.posts[0]).y);
      expect(s(nut).y).toBeLessThan(s(C.posts[0]).y);
      expect(s(nut).y).toBeGreaterThan(-f.halfHeight);
      for (const p of C.posts) {
        expect(Math.abs(s(p).x)).toBeLessThan(f.halfWidth * 0.45); // sisa lebar untuk tombol di kiri dan kanan
        expect(Math.abs(s(p).y)).toBeLessThan(f.halfHeight);
      }
    });
    test('gitar kanan: senar 6, 5, 4 di kiri, senar 3, 2, 1 di kanan; kidal sebaliknya', () => {
      const r = screen(false);
      const l = screen(true);
      for (const i of [0, 1, 2]) expect(r(C.posts[i]).x).toBeLessThan(0);
      for (const i of [3, 4, 5]) expect(r(C.posts[i]).x).toBeGreaterThan(0);
      for (const i of [0, 1, 2]) expect(l(C.posts[i]).x).toBeGreaterThan(0);
    });
    test('urutan pasak dari bawah ke atas: kiri 6, 5, 4 dan kanan 1, 2, 3', () => {
      const s = screen(false);
      expect(s(C.posts[0]).y).toBeLessThan(s(C.posts[1]).y);
      expect(s(C.posts[1]).y).toBeLessThan(s(C.posts[2]).y);
      expect(s(C.posts[5]).y).toBeLessThan(s(C.posts[4]).y);
      expect(s(C.posts[4]).y).toBeLessThan(s(C.posts[3]).y);
    });
    test('kamera tegak lurus muka kepala: arah atas dan arah kamera saling tegak lurus', () => {
      const v = presetView(C, 'head', false);
      expect(dot(v.up, v.back)).toBeCloseTo(0, 9);
      const h = headBasis(C);
      expect(dot(h.normal, C.up)).toBeGreaterThan(0.9); // kepala hanya sedikit miring ke belakang
    });
    test('leher dan badan tetap dicerminkan; kepala tidak', () => {
      expect(presetFlip('neck', false)).toBe(false);
      expect(presetFlip('head', false)).toBe(true);
      expect(presetFlip('head', true)).toBe(false);
    });
    test('segmen senar kepala: dari nut senar i ke atas tiang pasak i', () => {
      const hs = headStrings(C);
      const n = headBasis(C).normal;
      hs.forEach((s, i) => {
        const p = C.posts[i];
        const d = { x: s.end.x - p.x, y: s.end.y - p.y, z: s.end.z - p.z };
        expect(dot(d, n)).toBeGreaterThan(0); // di atas muka kepala, bukan di dalam kayu
        expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(dot(d, n), 6);
        expect(dot(s.across, { x: s.end.x - s.start.x, y: s.end.y - s.start.y, z: s.end.z - s.start.z })).toBeCloseTo(0, 6);
      });
    });
  });
  test('jarak kamera memuat lebar atau tinggi, mana yang lebih menentukan', () => {
    const t = Math.tan(Math.PI / 12); // fov 30°
    expect(frameDistance({ halfWidth: 100, halfHeight: 10 }, 30, 2)).toBeCloseTo(100 / (t * 2), 9);
    expect(frameDistance({ halfWidth: 10, halfHeight: 100 }, 30, 2)).toBeCloseTo(100 / t, 9);
  });
  test('bulatan minimal 22 px, selain itu 0.9 × jarak antarsenar', () => {
    const s = stringSpacingAtNut(C);
    expect(dotDiameter(C, 2)).toBeCloseTo(11, 9);
    expect(dotDiameter(C, 100)).toBeCloseTo(0.9 * s, 9);
  });
});

describe('senar buatan kode', () => {
  const strings = codeStrings(C);
  const s = stringSpacingAtNut(C);
  test('jari-jari 0.06 → 0.035 × jarak antarsenar, warna perunggu lalu perak', () => {
    expect(strings[0].radius).toBeCloseTo(0.06 * s, 9);
    expect(strings[5].radius).toBeCloseTo(0.035 * s, 9);
    expect(strings.map((x) => x.color)).toEqual(['#b08d57', '#b08d57', '#b08d57', '#d9d9d9', '#d9d9d9', '#d9d9d9']);
  });
  test('stringsMerged: digeser 0.3 × jari-jari ke arah up', () => {
    const up = guitarBasis(C).up;
    const shift = { x: strings[0].start.x - C.nut.bass.x, y: strings[0].start.y - C.nut.bass.y, z: strings[0].start.z - C.nut.bass.z };
    expect(shift.x * up.x + shift.y * up.y + shift.z * up.z).toBeCloseTo(0.3 * strings[0].radius, 9);
  });
  test('arah getar tegak lurus senar dan di bidang papan fret', () => {
    for (const str of strings) {
      const along = { x: str.end.x - str.start.x, y: str.end.y - str.start.y, z: str.end.z - str.start.z };
      expect(str.across.x * along.x + str.across.y * along.y + str.across.z * along.z).toBeCloseTo(0, 6);
      expect(str.across.x * str.up.x + str.across.y * str.up.y + str.across.z * str.up.z).toBeCloseTo(0, 9);
    }
  });
});

describe('getaran', () => {
  const a = 0.35 * stringSpacingAtNut(C);
  test('A·sin(πu)·cos(2πft)·e^(−t/0.9), f = 18 + 2i', () => {
    expect(stringDisplacement(C, 0, 0, 0.5, 0)).toBeCloseTo(a, 9);
    expect(stringDisplacement(C, 2, 0, 0.5, 0.9)).toBeCloseTo(a * Math.cos(2 * Math.PI * 22 * 0.9) * Math.exp(-1), 9);
  });
  test('bagian antara nut dan fret yang ditekan diam; ujung diam', () => {
    const ff = fretFraction(C, 1, 2);
    expect(ff).toBeGreaterThan(0.1);
    expect(ff).toBeLessThan(0.12);
    expect(stringDisplacement(C, 1, ff, ff / 2, 0)).toBe(0);
    expect(stringDisplacement(C, 1, ff, 1, 0)).toBe(0);
    expect(stringDisplacement(C, 1, ff, (1 + ff) / 2, 0)).toBeCloseTo(a, 9);
  });
});

test('panah genjreng di samping lubang suara, dari senar 6 (atas) ke senar 1 (bawah)', () => {
  const p = strumArrowPath(C, false);
  const hole = toDisplay(C, C.soundhole.center, false);
  expect(p.from.y).toBeGreaterThan(p.to.y);
  expect(p.from.x).toBeGreaterThan(hole.x + C.soundhole.radius);
  expect(Math.abs(p.from.x - hole.x)).toBeLessThan(2.2 * C.soundhole.radius);
});

describe('pluckGlow (sinar senar saat dipetik)', () => {
  test('dark before the pluck and once the vibration is over', () => {
    expect(pluckGlow(-0.01)).toBe(0);
    expect(pluckGlow(VIB_DURATION_S)).toBe(0);
  });
  test('lights up almost at once, brightest right after the pluck, then fades with the sound', () => {
    expect(pluckGlow(0.015)).toBeGreaterThan(0.4);
    expect(pluckGlow(0.03)).toBeCloseTo(1, 9);
    expect(pluckGlow(0.5)).toBeLessThan(pluckGlow(0.1));
    expect(pluckGlow(2)).toBeLessThan(0.1);
    expect(pluckGlow(2)).toBeGreaterThan(0);
  });
});
