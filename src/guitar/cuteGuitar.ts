import { cute } from '../design/tokens';
import { barres, type ChordShape } from '../music/chords';

// Gitar lucu 2D, seluruhnya digambar kode (SVG), gaya tanah liat lembut dari referensi (ungu–jingga–emas, butiran
// halus): badan madu membulat, papan fret ungu tua (supaya bulatan jari berwarna kontras), kepala ungu membulat
// berbingkai krem, penanda fret bintang, bulatan jari = kancing tanah liat berwarna per jari (tanpa angka).
// Tanpa wajah dan tanpa animasi bernyanyi (keputusan user 2026-12-03).
//
// Satu gambar utuh mendatar (kepala di kiri, senar 6 di atas, seperti tampilan sekarang). Tiap tampilan hanya
// jendela (viewBox) ke gambar yang sama, jadi titik jari selalu tepat di senar dan fret: posisi fret mengikuti rumus
// fret sungguhan (12 nada sama rata), leher dibuat gemuk supaya bulatan jari muat dan mudah dibaca.

export const CY = 250;
export const NUT_X = 260;
/** Panjang senar (nut → saddle) dalam satuan gambar. */
export const SCALE = 900;
export const SADDLE_X = NUT_X + SCALE;
/** Setengah lebar leher di nut dan di sambungan badan (fret 14). */
const NECK_NUT = 66;
const NECK_BODY = 76;
/** Setengah rentang senar (senar 6 → senar 1) di nut dan di saddle. */
const SPAN_NUT = 54;
const SPAN_SADDLE = 64;
/** Papan fret berakhir di tepi lubang suara. */
const FB_END_FRET = 19.5;
const LAST_DRAWN_FRET = 19;
/** Lubang suara (pusat x, jari-jari) dan rosette di sekelilingnya. */
export const HOLE = { x: 940, r: 56, rosette: 76 };
/** Tiang senar di kepala, sebaris di tiap sisi: x untuk senar 6,5,4 (atas) dan 1,2,3 (bawah). */
const POSTS = [{ x: 212 }, { x: 156 }, { x: 100 }];
const POST_DY = 54;
/** Setengah lebar kepala (bagian lebar) dan letak kenop penyetem di luar tepinya. */
const HEAD_HALF = 88;
const KNOB_DY = 106;
const DOT_R = 11.5;
/** Garis penanda fret memanjang sejauh ini di atas dan di bawah gambar leher (lalu memudar). */
const GUIDE_OVERHANG = 90;
const MARKER_FRETS = [3, 5, 7, 9, 15, 17];
const BODY_DEPTH = 14;
const NECK_DEPTH = 8;

export type CuteView = 'full' | 'neck' | 'body' | 'head' | 'upright';

export interface CuteGuitarOptions {
  view: CuteView;
  chord?: ChordShape | null;
  /** Senar yang menyala (indeks 0 = senar 6). */
  glow?: readonly number[];
  /** Tampilan leher: fret terakhir yang dibingkai (setengah fret sesudahnya ikut terlihat). */
  lastFret?: number;
  /** Awalan id unik kalau beberapa gitar ada di satu halaman. */
  id?: string;
  /** Mode kidal: gambar dicerminkan (kepala di kanan; di tampilan kepala tegak, senar 6 di kanan). */
  leftHanded?: boolean;
  /** Untuk tampilan yang hidup (CuteGuitarView): tiap senar punya lapisan sinar tersembunyi (cg-glow). */
  live?: boolean;
}

/** x kawat fret ke-n (0 = nut), rumus fret sungguhan. */
export function fretX(n: number): number {
  return NUT_X + SCALE * (1 - 2 ** (-n / 12));
}

function span(x: number): number {
  return SPAN_NUT + ((SPAN_SADDLE - SPAN_NUT) * (x - NUT_X)) / SCALE;
}

/** y senar i (0 = senar 6, paling atas) di titik x. */
export function stringY(i: number, x: number): number {
  return CY + (i / 2.5 - 1) * span(x);
}

function neckHalf(x: number): number {
  const t = Math.min(1, Math.max(0, (x - NUT_X) / (fretX(14) - NUT_X)));
  return NECK_NUT + (NECK_BODY - NECK_NUT) * t;
}

/** Titik tekan jari di fret f: sedikit di belakang kawat fret, seperti jari sungguhan. */
export function dotX(f: number): number {
  return fretX(f) - 0.42 * (fretX(f) - fretX(f - 1));
}

/** Jendela gambar untuk tiap tampilan. Tampilan kepala memakai koordinat yang sudah diputar tegak. */
export function cuteViewBox(view: CuteView, lastFret = 4): { x: number; y: number; w: number; h: number } {
  switch (view) {
    case 'full':
      return { x: 0, y: 28, w: 1360, h: 476 };
    case 'neck': {
      // Papan fret yang diutamakan: kepala hanya terlihat ujungnya, cukup untuk tanda ○/✕ di belakang nut
      // (gulungan senar di tiang tidak ikut terlihat, supaya tidak mengganggu tanda).
      // Atas diberi ruang untuk angka fret di atas papan.
      const start = NUT_X - 36;
      const end = fretX(lastFret) + 0.5 * (fretX(lastFret + 1) - fretX(lastFret)) + 14;
      return { x: start, y: CY - 104, w: end - start, h: 188 };
    }
    case 'body':
      // Belajar Genjreng: lubang suara tepat di tengah dan badan dibesarkan (sebagian ujung leher dan jembatan
      // terpotong di tepi), supaya tempat tangan menggenjreng jadi pusat layar.
      return { x: HOLE.x - 230, y: 24, w: 460, h: 462 };
    case 'head':
      return { x: CY - 150, y: 14, w: 300, h: 336 };
    case 'upright':
      // Badan gitar tegak dilihat dari depan (layar utama): ujung papan fret di atas, badan utuh, jembatan dan
      // bayangan lantai di bawah. Koordinat tertukar (x jendela = y gambar, y jendela = x gambar), sama seperti kepala
      // tegak.
      return { x: CY - 226, y: UPRIGHT_TOP, w: 452, h: STAND_FLOOR + 22 - UPRIGHT_TOP };
  }
}

/** Ujung bawah badan pada gitar tegak, tempat bayangan lantai (x gambar). */
const STAND_FLOOR = 1340;
/** Badan tegak: mulai sedikit di atas badan, supaya ujung papan fret terlihat masuk dari atas (x gambar). */
const UPRIGHT_TOP = 640;

/** Pusat lubang suara pada badan tegak, dalam persen lebar/tinggi gambar (untuk gelombang bunyi di layar utama). */
export function uprightHolePct(): { x: number; y: number; r: number } {
  const vb = cuteViewBox('upright');
  return { x: ((CY - vb.x) / vb.w) * 100, y: ((HOLE.x - vb.y) / vb.h) * 100, r: (HOLE.rosette / vb.w) * 100 };
}


/**
 * Pusat kenop penyetem tiap senar pada tampilan kepala tegak, dalam persen lebar/tinggi gambar. Tombol nama nada di
 * layar setem diletakkan tepat di sini: kenop emas itulah tombolnya.
 */
export function headKnobPct(leftHanded: boolean): { x: number; y: number }[] {
  const vb = cuteViewBox('head');
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const p = POSTS[i < 3 ? i : 5 - i];
    let X = CY + (i < 3 ? -KNOB_DY : KNOB_DY);
    const Y = p.x;
    if (leftHanded) X = 2 * (vb.x + vb.w / 2) - X;
    return { x: ((X - vb.x) / vb.w) * 100, y: ((Y - vb.y) / vb.h) * 100 };
  });
}

const f = (n: number) => n.toFixed(1);

/** Garis badan gitar (dua lengkung dan pinggang), koordinat gambar; dipakai juga gitar layar utama. */
export function bodyPath(dx = 0, dy = 0): string {
  const p = (x: number, y: number) => `${f(x + dx)} ${f(y + dy)}`;
  const t = (h: number) => CY - h;
  const b = (h: number) => CY + h;
  return [
    `M${p(740, CY)}`,
    `C${p(740, t(110))} ${p(800, t(175))} ${p(900, t(175))}`,
    `C${p(960, t(175))} ${p(985, t(150))} ${p(1010, t(150))}`,
    `C${p(1040, t(150))} ${p(1070, t(210))} ${p(1160, t(210))}`,
    `C${p(1260, t(210))} ${p(1330, t(120))} ${p(1330, CY)}`,
    `C${p(1330, b(120))} ${p(1260, b(210))} ${p(1160, b(210))}`,
    `C${p(1070, b(210))} ${p(1040, b(150))} ${p(1010, b(150))}`,
    `C${p(985, b(150))} ${p(960, b(175))} ${p(900, b(175))}`,
    `C${p(800, b(175))} ${p(740, b(110))} ${p(740, CY)}Z`,
  ].join('');
}

/** Kepala gitar: dayung yang melebar halus dari nut, ujungnya membulat penuh seperti kancing. */
function headPath(dx = 0, dy = 0): string {
  const p = (x: number, y: number) => `${f(x + dx)} ${f(y + dy)}`;
  const h = HEAD_HALF;
  return [
    `M${p(NUT_X + 2, CY - NECK_NUT)}`,
    `C${p(238, CY - NECK_NUT - 4)} ${p(224, CY - h)} ${p(196, CY - h)}`,
    `L${p(86, CY - h)}`,
    `C${p(42, CY - h)} ${p(24, CY - 52)} ${p(24, CY)}`,
    `C${p(24, CY + 52)} ${p(42, CY + h)} ${p(86, CY + h)}`,
    `L${p(196, CY + h)}`,
    `C${p(224, CY + h)} ${p(238, CY + NECK_NUT + 4)} ${p(NUT_X + 2, CY + NECK_NUT)}Z`,
  ].join('');
}

function fretboardPath(dx = 0, dy = 0): string {
  const end = fretX(FB_END_FRET);
  const steps = 8;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let k = 0; k <= steps; k++) {
    const x = NUT_X + ((end - NUT_X) * k) / steps;
    top.push(`${f(x + dx)} ${f(CY - neckHalf(x) + dy)}`);
    bottom.unshift(`${f(x + dx)} ${f(CY + neckHalf(x) + dy)}`);
  }
  const r = 10;
  const eTop = CY - neckHalf(end) + dy;
  const eBot = CY + neckHalf(end) + dy;
  return `M${top.join('L')}Q${f(end + r + dx)} ${f(eTop)} ${f(end + r + dx)} ${f(eTop + r)}L${f(end + r + dx)} ${f(eBot - r)}Q${f(end + r + dx)} ${f(eBot)} ${bottom.join('L')}Z`;
}

function sparkleStar(cx: number, cy: number, r: number): string {
  return `M${f(cx)} ${f(cy - r)}Q${f(cx)} ${f(cy)} ${f(cx + r)} ${f(cy)}Q${f(cx)} ${f(cy)} ${f(cx)} ${f(cy + r)}Q${f(cx)} ${f(cy)} ${f(cx - r)} ${f(cy)}Q${f(cx)} ${f(cy)} ${f(cx)} ${f(cy - r)}Z`;
}



const FINGER_FILL: Record<number, string> = { 1: cute.finger1, 2: cute.finger2, 3: cute.finger3, 4: cute.finger4 };

/** Gambar gitar lucu sebagai teks SVG. */
export function renderCuteGuitar(o: CuteGuitarOptions): string {
  const id = o.id ?? 'cg';
  const u = (name: string) => `${id}-${name}`;
  const ref = (name: string) => `url(#${u(name)})`;
  const vb = cuteViewBox(o.view, o.lastFret);
  const glow = new Set(o.glow ?? []);
  const showBody = o.view === 'full' || o.view === 'body' || o.view === 'upright';
  const transposed = o.view === 'head' || o.view === 'upright';
  const live = !!o.live;
  const flip = !!o.leftHanded;

  const defs = `<defs>
<radialGradient id="${u('body')}" cx="0.32" cy="0.28" r="0.85"><stop offset="0" stop-color="${cute.bodyLight}"/><stop offset="0.55" stop-color="${cute.body}"/><stop offset="1" stop-color="${cute.bodyEdge}"/></radialGradient>
<linearGradient id="${u('head')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cute.headLight}"/><stop offset="0.6" stop-color="${cute.head}"/><stop offset="1" stop-color="${cute.headSide}"/></linearGradient>
<linearGradient id="${u('board')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cute.fretboardLight}"/><stop offset="0.45" stop-color="${cute.fretboard}"/><stop offset="1" stop-color="${cute.neckSide}"/></linearGradient>
<radialGradient id="${u('hole')}" cx="0.5" cy="0.62" r="0.6"><stop offset="0" stop-color="${cute.holeInner}"/><stop offset="1" stop-color="${cute.hole}"/></radialGradient>
<radialGradient id="${u('peg')}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="${cute.pegLight}"/><stop offset="0.6" stop-color="${cute.peg}"/><stop offset="1" stop-color="${cute.pegShade}"/></radialGradient>
${[1, 2, 3, 4].map((n) => `<radialGradient id="${u(`f${n}`)}" cx="0.35" cy="0.3" r="0.85"><stop offset="0" stop-color="${cute.sparkle}" stop-opacity="0.55"/><stop offset="0.35" stop-color="${FINGER_FILL[n]}"/><stop offset="1" stop-color="${FINGER_FILL[n]}"/></radialGradient>`).join('')}
<filter id="${u('grain')}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.23  0 0 0 0 0.16  0 0 0 0 0.25  0.7 0 0 0 -0.24" result="speck"/><feComposite in="speck" in2="SourceAlpha" operator="in" result="grain"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="grain"/></feMerge></filter>
<filter id="${u('soft')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="${u('blur4')}" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
<clipPath id="${u('bodyClip')}"><path d="${bodyPath()}"/></clipPath>
<clipPath id="${u('headClip')}"><path d="${headPath()}"/></clipPath>
</defs>`;

  const parts: string[] = [];
  /** Digambar di luar potongan jendela (tampilan leher): garis penanda yang boleh melewati tepi gambar. */
  const under: string[] = [];

  // ---- garis penanda di belakang gitar (tampilan leher): tipis, lurus dengan nut dan tiap kawat fret, memanjang
  // melewati tepi atas dan bawah gambar lalu memudar halus di ujungnya; angka fret berada di antaranya. Warnanya ikut
  // tema (CSS .cg-guide-stop). Gambar leher ditampilkan dengan overflow terlihat supaya ujung garis tidak terpotong. ----
  if (o.view === 'neck') {
    const top = vb.y - GUIDE_OVERHANG;
    const bottom = vb.y + vb.h + GUIDE_OVERHANG;
    under.push(
      `<linearGradient id="${u('guide')}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(bottom)}">` +
        `<stop class="cg-guide-stop" offset="0" stop-opacity="0"/><stop class="cg-guide-stop" offset="0.2" stop-opacity="0.06"/>` +
        `<stop class="cg-guide-stop" offset="0.42" stop-opacity="0.3"/><stop class="cg-guide-stop" offset="0.58" stop-opacity="0.3"/>` +
        `<stop class="cg-guide-stop" offset="0.8" stop-opacity="0.06"/><stop class="cg-guide-stop" offset="1" stop-opacity="0"/></linearGradient>`,
    );
    for (let n = 0; n <= (o.lastFret ?? 4); n++) {
      const x = f(fretX(n));
      under.push(`<line class="cg-fretguide" x1="${x}" y1="${f(top)}" x2="${x}" y2="${f(bottom)}" stroke="${ref('guide')}" stroke-width="1.2"/>`);
    }
  }

  // ---- badan ----
  if (showBody) {
    if (o.view === 'upright') {
      // Bayangan lantai di bawah gitar yang berdiri (setelah ditukar: elips pipih mendatar di bawah badan).
      parts.push(`<ellipse cx="${STAND_FLOOR}" cy="${CY}" rx="9" ry="190" fill="${cute.ground}" filter="${ref('soft')}"/>`);
    } else {
      parts.push(`<ellipse cx="1040" cy="${CY + 228}" rx="320" ry="16" fill="${cute.ground}" filter="${ref('soft')}"/>`);
      parts.push(`<ellipse cx="330" cy="${CY + 120}" rx="300" ry="10" fill="${cute.ground}" filter="${ref('soft')}"/>`);
    }
    parts.push(`<path d="${bodyPath(0, BODY_DEPTH)}" fill="${cute.bodySide}"/>`);
    parts.push(`<path d="${bodyPath()}" fill="${ref('body')}" filter="${ref('grain')}"/>`);
    // Tepi dalam yang lebih gelap dan kilau lembut di kiri atas: kesan tanah liat yang membulat.
    parts.push(
      `<g clip-path="${ref('bodyClip')}"><path d="${bodyPath()}" fill="none" stroke="${cute.bodyEdge}" stroke-width="34" opacity="0.55" filter="${ref('soft')}"/><ellipse cx="900" cy="${CY - 110}" rx="120" ry="40" fill="${cute.bodyLight}" opacity="0.7" filter="${ref('soft')}"/><ellipse cx="1180" cy="${CY - 150}" rx="80" ry="26" fill="${cute.bodyLight}" opacity="0.6" filter="${ref('soft')}"/></g>`,
    );
    parts.push(`<path d="${bodyPath()}" fill="none" stroke="${cute.binding}" stroke-width="6"/>`);
  }

  // ---- lubang suara dan jembatan ----
  if (showBody) {
    // Rosette ungu bertitik emas.
    parts.push(`<circle cx="${HOLE.x}" cy="${CY}" r="${HOLE.rosette}" fill="${cute.rosette}"/>`);
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      parts.push(`<circle cx="${f(HOLE.x + Math.cos(a) * 67)}" cy="${f(CY + Math.sin(a) * 67)}" r="3.2" fill="${cute.rosetteDot}"/>`);
    }
    parts.push(`<circle cx="${HOLE.x}" cy="${CY}" r="${HOLE.r + 4}" fill="${cute.binding}"/>`);
    parts.push(`<circle cx="${HOLE.x}" cy="${CY}" r="${HOLE.r}" fill="${ref('hole')}"/>`);
    // Jembatan: batang membulat dengan pin krem.
    parts.push(`<rect x="${SADDLE_X - 22}" y="${CY - 74}" width="50" height="148" rx="22" fill="${cute.bridge}"/>`);
    parts.push(`<rect x="${SADDLE_X - 3}" y="${CY - 66}" width="6" height="132" rx="3" fill="${cute.pin}"/>`);
    for (let i = 0; i < 6; i++) parts.push(`<circle cx="${SADDLE_X + 14}" cy="${f(stringY(i, SADDLE_X))}" r="4.2" fill="${cute.pin}"/>`);
  }

  // ---- kenop penyetem: kancing emas bulat di luar tepi kepala (tampilan leher memotong kepala, jadi tidak digambar) ----
  for (const side of o.view === 'neck' ? [] : [-1, 1]) {
    for (const p of POSTS) {
      const ky = CY + side * KNOB_DY;
      const shaftY = side < 0 ? ky : CY + HEAD_HALF - 8;
      parts.push(`<rect x="${p.x - 5}" y="${f(shaftY)}" width="10" height="${KNOB_DY - HEAD_HALF + 8}" rx="4" fill="${cute.pegShade}"/>`);
      parts.push(`<ellipse cx="${p.x}" cy="${ky + 3}" rx="15" ry="11.5" fill="${cute.pegShade}"/>`);
      parts.push(`<ellipse cx="${p.x}" cy="${ky}" rx="15" ry="11.5" fill="${ref('peg')}"/>`);
      parts.push(`<ellipse cx="${p.x - 5}" cy="${ky - 4}" rx="4.5" ry="2.6" fill="${cute.sparkle}" opacity="0.75"/>`);
    }
  }

  // ---- kepala ----
  parts.push(`<path d="${headPath(0, NECK_DEPTH + 2)}" fill="${cute.headSide}"/>`);
  parts.push(`<path d="${headPath()}" fill="${ref('head')}" filter="${ref('grain')}"/>`);
  parts.push(`<g clip-path="${ref('headClip')}"><ellipse cx="140" cy="${CY - 66}" rx="100" ry="16" fill="${cute.headLight}" opacity="0.85" filter="${ref('blur4')}"/></g>`);
  parts.push(`<path d="${headPath()}" fill="none" stroke="${cute.binding}" stroke-width="4"/>`);
  // Lambang di ujung kepala: bintang kilau emas (sama dengan penanda fret, tetap rapi saat kepala diputar tegak).
  parts.push(`<path d="${sparkleStar(60, CY + 2, 16)}" fill="${cute.pegShade}" opacity="0.5"/><path d="${sparkleStar(60, CY, 16)}" fill="${cute.marker}"/>`);

  // ---- leher dan papan fret ----
  parts.push(`<path d="${fretboardPath(0, NECK_DEPTH)}" fill="${cute.neckSide}"/>`);
  parts.push(`<path d="${fretboardPath()}" fill="${ref('board')}" filter="${ref('grain')}"/>`);
  for (const n of MARKER_FRETS) {
    const x = (fretX(n) + fretX(n - 1)) / 2;
    parts.push(`<path d="${sparkleStar(x, CY, 9)}" fill="${cute.marker}"/>`);
  }
  {
    const x = (fretX(12) + fretX(11)) / 2;
    parts.push(`<path d="${sparkleStar(x, CY - 24, 8)}" fill="${cute.marker}"/><path d="${sparkleStar(x, CY + 24, 8)}" fill="${cute.marker}"/>`);
  }
  for (let n = 1; n <= LAST_DRAWN_FRET; n++) {
    const x = fretX(n);
    const h = neckHalf(x);
    parts.push(`<rect x="${f(x - 2.8)}" y="${f(CY - h + 3)}" width="5.6" height="${f(2 * h - 6)}" rx="2.8" fill="${cute.fret}"/>`);
  }
  parts.push(`<rect x="${NUT_X - 7}" y="${CY - NECK_NUT - 2}" width="14" height="${2 * NECK_NUT + 4}" rx="7" fill="${cute.nut}"/>`);

  // ---- senar ----
  const posts = [0, 1, 2, 3, 4, 5].map((i) => {
    const p = POSTS[i < 3 ? i : 5 - i];
    return { x: p.x, y: CY + (i < 3 ? -POST_DY : POST_DY) };
  });
  const headSeg = (i: number) => `M${f(NUT_X)} ${f(stringY(i, NUT_X))}L${f(posts[i].x)} ${f(posts[i].y)}`;
  const mainSeg = (i: number) => `M${f(NUT_X)} ${f(stringY(i, NUT_X))}L${f(SADDLE_X)} ${f(stringY(i, SADDLE_X))}`;
  const width = (i: number) => [3.8, 3.3, 2.8, 2.2, 1.8, 1.5][i];
  for (let i = 0; i < 6; i++) {
    parts.push(`<path d="${mainSeg(i)}" transform="translate(0 4)" stroke="${cute.stringShadow}" stroke-width="${width(i) + 1}" stroke-linecap="round" fill="none"/>`);
  }
  if (live) {
    // Lapisan sinar tiap senar, tersembunyi sampai senar dipetik (CSS: .cg-glow.on).
    for (let i = 0; i < 6; i++) {
      parts.push(`<path class="cg-glow" data-i="${i}" d="${mainSeg(i)}" stroke="${cute.glow}" stroke-width="14" stroke-linecap="round" fill="none" filter="${ref('blur4')}"/>`);
    }
  } else {
    for (const i of glow) {
      parts.push(`<path d="${mainSeg(i)}" stroke="${cute.glow}" stroke-width="14" stroke-linecap="round" fill="none" opacity="0.75" filter="${ref('blur4')}"/>`);
    }
  }
  for (let i = 0; i < 6; i++) {
    const color = glow.has(i) ? cute.glowCore : i < 3 ? cute.stringWound : cute.stringPlain;
    parts.push(`<path class="cg-str" data-i="${i}" d="${headSeg(i)}${mainSeg(i)}" stroke="${color}" stroke-width="${width(i)}" stroke-linecap="round" fill="none"/>`);
  }
  for (const p of posts) {
    parts.push(`<circle cx="${p.x}" cy="${p.y + 2}" r="7.5" fill="${cute.headSide}"/><circle cx="${p.x}" cy="${p.y}" r="7.5" fill="${cute.pin}"/><circle cx="${p.x}" cy="${p.y}" r="2.6" fill="${cute.pegShade}"/>`);
  }

  // ---- angka fret di atas papan (tampilan leher): nomor tiap ruang fret, warnanya ikut tema (CSS .cg-fretnum) ----
  if (o.view === 'neck') {
    for (let n = 1; n <= (o.lastFret ?? 4); n++) {
      const x = (fretX(n) + fretX(n - 1)) / 2;
      const y = CY - neckHalf(x) - 12;
      const mirror = flip ? ` transform="matrix(-1 0 0 1 ${f(2 * x)} 0)"` : '';
      parts.push(`<text class="cg-fretnum" x="${f(x)}" y="${f(y)}"${mirror} text-anchor="middle" font-size="11" font-weight="500">${n}</text>`);
    }
  }

  // ---- kunci: bulatan jari, barre, tanda ○ / ✕ ----
  if (o.chord && o.view !== 'head') parts.push(chordMarks(o.chord, ref));

  // Tampilan leher: gambar gitar dipotong tepat di jendela (kepala dan tiang senar di luar jendela tidak muncul walau
  // gambar ditampilkan dengan overflow terlihat); hanya garis penanda yang boleh melewati tepi.
  let body =
    o.view === 'neck'
      ? `${under.join('')}<clipPath id="${u('win')}"><rect x="${f(vb.x)}" y="${f(vb.y)}" width="${f(vb.w)}" height="${f(vb.h)}"/></clipPath><g clip-path="${ref('win')}">${parts.join('')}</g>`
      : parts.join('');
  const viewBox = `${f(vb.x)} ${f(vb.y)} ${f(vb.w)} ${f(vb.h)}`;
  if (transposed) {
    // Tegak (ujung kepala di atas, senar 6 di kiri, seperti gitar dilihat dari depan): kepala di layar setem, badan
    // di layar utama.
    body = `<g transform="matrix(0 1 1 0 0 0)">${body}</g>`;
  }
  if (flip) body = `<g transform="matrix(-1 0 0 1 ${f(2 * vb.x + vb.w)} 0)">${body}</g>`;
  return `<svg class="cute-guitar" xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true">${defs}${body}</svg>`;
}

function chordMarks(c: ChordShape, ref: (name: string) => string): string {
  const out: string[] = [];
  const markX = NUT_X - 20;
  c.frets.forEach((fret, i) => {
    const y = stringY(i, markX);
    if (fret === null) {
      const s = 6.5;
      out.push(`<path d="M${f(markX - s)} ${f(y - s)}L${f(markX + s)} ${f(y + s)}M${f(markX + s)} ${f(y - s)}L${f(markX - s)} ${f(y + s)}" stroke="${cute.ink}" stroke-width="4" stroke-linecap="round"/>`);
    } else if (fret === 0) {
      out.push(`<circle cx="${markX}" cy="${f(y)}" r="7.5" fill="${cute.ink}" fill-opacity="0.25"/><circle cx="${markX}" cy="${f(y)}" r="7" fill="none" stroke="${cute.pin}" stroke-width="3.4"/>`);
    }
  });
  const bars = barres(c);
  // Senar yang ditekan batang barre (jari dan fret sama); jari lain di senar itu tetap digambar sendiri.
  const inBar = new Set<number>();
  for (const b of bars) {
    for (let i = b.from; i <= b.to; i++) if (c.fingers[i] === b.finger && c.frets[i] === b.fret) inBar.add(i);
    const x = dotX(b.fret);
    const y0 = stringY(b.from, x) - DOT_R;
    const y1 = stringY(b.to, x) + DOT_R;
    out.push(`<rect x="${f(x - DOT_R)}" y="${f(y0 + 3)}" width="${2 * DOT_R}" height="${f(y1 - y0)}" rx="${DOT_R}" fill="${cute.ink}" opacity="0.25"/>`);
    out.push(`<rect class="cg-barre" x="${f(x - DOT_R)}" y="${f(y0)}" width="${2 * DOT_R}" height="${f(y1 - y0)}" rx="${DOT_R}" fill="${FINGER_FILL[b.finger]}"/>`);
    out.push(`<rect x="${f(x - DOT_R * 0.55)}" y="${f(y0 + 5)}" width="${f(DOT_R * 0.5)}" height="${f(y1 - y0 - 10)}" rx="${f(DOT_R * 0.25)}" fill="${cute.sparkle}" opacity="0.35"/>`);
  }
  c.frets.forEach((fret, i) => {
    const finger = c.fingers[i];
    if (!fret || !finger || inBar.has(i)) return;
    const x = dotX(fret);
    const y = stringY(i, x);
    out.push(`<circle cx="${f(x)}" cy="${f(y + 3)}" r="${DOT_R}" fill="${cute.ink}" opacity="0.25"/>`);
    out.push(`<circle class="cg-dot" data-finger="${finger}" cx="${f(x)}" cy="${f(y)}" r="${DOT_R}" fill="${ref(`f${finger}`)}"/>`);
  });
  return out.join('');
}

