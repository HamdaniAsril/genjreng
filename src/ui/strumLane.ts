import type { StrumCell } from '../music/patterns';

// Jalur tangan di Belajar Genjreng. Saat menggenjreng, tangan kanan tidak pernah berhenti: turun di setiap ketukan,
// naik di setiap "dan". Gerak itu digambar sebagai gelombang yang memotong garis senar tepat di setiap setengah
// ketukan (saat bunyi keluar). Di titik potong: bulatan berpanah = kena senar (↓ turun, ↑ naik); lingkaran kosong =
// tangan tetap mengayun tapi tidak menyentuh senar. Bola emas (si tangan) meluncur di gelombang mengikuti tempo.
// Gelombang digambar tepat satu birama dan mengisi jalur dari tepi ke tepi: dari puncak setengah sel sebelum tanda
// pertama sampai puncak setengah sel sesudah tanda terakhir, jadi tiap silangan senar punya tandanya (tidak ada
// silangan tanpa tanda). Bola yang keluar di kanan masuk lagi dari kiri (birama berulang). Pola yang lebih pendek
// (Waltz, 6 sel) memakai sel yang lebih lebar, jadi gelombangnya tetap penuh dan tandanya tetap sama besar.

/** Lebar satu sel (setengah ketukan) dalam satuan viewBox. */
export const LANE_CELL_W = 46;
/** Simpangan gelombang dari garis senar. */
export const LANE_AMP = 30;
/** y garis senar. */
export const LANE_MID = 43;
/** Tinggi jalur: gelombang + bola di puncak/lembah (tanpa label di bawah). */
const LANE_H = 86;
const MARK_R = 15.5;
const MISS_R = 6;
const SAMPLES_PER_CELL = 16;

/**
 * Posisi tangan pada waktu `u` (dalam sel, 0 = awal birama). Memotong senar di setiap batas sel: turun di batas
 * genap (ketukan), naik di batas ganjil ("dan"); paling bawah/atas di tengah sel.
 */
export function lanePoint(u: number, cellW = LANE_CELL_W): { x: number; y: number } {
  return { x: (u + 0.5) * cellW, y: LANE_MID + LANE_AMP * Math.sin(Math.PI * u) };
}

/**
 * Posisi bola di gambar: lewat setengah sel sesudah tanda terakhir, bola muncul lagi dari kiri menuju tanda pertama
 * (gelombang berulang tiap 2 sel, jadi tingginya sama persis).
 */
export function laneBallU(u: number, cells: number): number {
  return cells > 0 && u >= cells - 0.5 ? u - cells : u;
}

/** Lebar jalur satu birama: setengah sel + tanda-tanda + setengah sel. */
export function laneWidth(cells: number, cellW = LANE_CELL_W): number {
  return cells * cellW;
}

/** Path SVG gelombang satu birama `cells` sel: dari u = -½ sampai u = cells - ½ (puncak ke puncak). */
export function wavePath(cells: number, cellW = LANE_CELL_W): string {
  const pts: string[] = [];
  const from = -SAMPLES_PER_CELL / 2;
  const to = (cells - 0.5) * SAMPLES_PER_CELL;
  for (let k = from; k <= to; k++) {
    const p = lanePoint(k / SAMPLES_PER_CELL, cellW);
    pts.push(`${pts.length ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join('');
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

export class StrumLane {
  readonly el = svg('svg', { class: 'strum-lane', 'aria-hidden': 'true' });
  private marks: SVGGElement[] = [];
  private readonly ball = svg('g', { class: 'lane-ball' });
  private active = -1;
  /** Jumlah sel pola yang sedang digambar. */
  private cells = 0;
  private cellW = LANE_CELL_W;

  constructor() {
    this.ball.append(svg('circle', { class: 'lane-ball-halo', r: 13 }), svg('circle', { class: 'lane-ball-core', r: 7 }));
  }

  /**
   * Gambar ulang untuk pola ini. `minCells`: lebar kanvas sama dengan pola sekian sel, supaya pola 3 ketukan (Waltz)
   * tergambar dengan ukuran tanda yang sama dengan pola 4 ketukan; selnya yang dilebarkan, gelombang tetap penuh.
   */
  setPattern(cells: readonly StrumCell[], minCells = cells.length): void {
    const n = cells.length;
    this.cells = n;
    this.cellW = (LANE_CELL_W * Math.max(n, minCells)) / n;
    const w = laneWidth(n, this.cellW);
    this.el.setAttribute('viewBox', `0 0 ${w} ${LANE_H}`);
    const strings = svg('g', { class: 'lane-strings' });
    // Tiga garis tipis = senar (yang dilewati tangan).
    for (const dy of [-5, 0, 5]) strings.append(svg('line', { x1: 0, x2: w, y1: LANE_MID + dy, y2: LANE_MID + dy }));
    const wave = svg('path', { class: 'lane-wave', d: wavePath(n, this.cellW) });
    this.marks = [];
    cells.forEach((stroke, i) => {
      const { x, y } = lanePoint(i, this.cellW);
      const g = svg('g', { class: `lane-mark ${stroke ? 'hit' : 'miss'}`, transform: `translate(${x} ${y})` });
      const inner = svg('g', { class: 'lane-mark-inner' });
      if (stroke) {
        inner.append(svg('circle', { class: 'lane-dot', r: MARK_R }));
        // Panah: ↓ untuk turun, ↑ untuk naik.
        const d = stroke === 'D' ? 'M0 -7V6M-5.5 1L0 7L5.5 1' : 'M0 7V-6M-5.5 -1L0 -7L5.5 -1';
        inner.append(svg('path', { class: 'lane-arrow', d }));
      } else {
        inner.append(svg('circle', { class: 'lane-ring', r: MISS_R }));
      }
      g.append(inner);
      this.marks.push(g);
    });
    this.el.replaceChildren(strings, wave, ...this.marks, this.ball);
    this.active = -1;
    this.setBall(null);
  }

  /** Sel yang sedang berbunyi (null = tidak ada). */
  setActive(i: number | null): void {
    const next = i ?? -1;
    if (next === this.active) return;
    this.marks[this.active]?.classList.remove('on');
    this.active = next;
    const m = this.marks[next];
    if (m) {
      // Mulai ulang denyut walau sel yang sama berbunyi lagi di birama berikutnya.
      m.classList.remove('on');
      void m.getBoundingClientRect();
      m.classList.add('on');
    }
  }

  /** Posisi bola (tangan) dalam sel sejak awal birama; null = sembunyikan. */
  setBall(u: number | null): void {
    if (u === null) {
      this.ball.classList.remove('on');
      return;
    }
    const { x, y } = lanePoint(laneBallU(u, this.cells), this.cellW);
    this.ball.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    this.ball.classList.add('on');
  }
}
