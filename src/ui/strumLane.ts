import type { StrumCell } from '../music/patterns';

// Jalur tangan di Belajar Genjreng. Saat menggenjreng, tangan kanan tidak pernah berhenti: turun di setiap ketukan,
// naik di setiap "dan". Gerak itu digambar sebagai gelombang yang memotong garis senar tepat di setiap setengah
// ketukan (saat bunyi keluar). Di titik potong: bulatan berpanah = kena senar (↓ turun, ↑ naik); lingkaran kosong =
// tangan tetap mengayun tapi tidak menyentuh senar. Bola oranye (si tangan) meluncur di gelombang mengikuti tempo.

/** Lebar satu sel (setengah ketukan) dalam satuan viewBox. */
export const LANE_CELL_W = 46;
/** Simpangan gelombang dari garis senar. */
export const LANE_AMP = 30;
/** y garis senar. */
export const LANE_MID = 42;
const LANE_H = 100;
const LABEL_Y = 94;
const PAD_X = 22;
const MARK_R = 15.5;
const MISS_R = 6;
const SAMPLES_PER_CELL = 16;

/**
 * Posisi tangan pada waktu `u` (dalam sel, 0 = awal birama). Memotong senar di setiap batas sel: turun di batas
 * genap (ketukan), naik di batas ganjil ("dan"); paling bawah/atas di tengah sel.
 */
export function lanePoint(u: number): { x: number; y: number } {
  return { x: PAD_X + u * LANE_CELL_W, y: LANE_MID + LANE_AMP * Math.sin(Math.PI * u) };
}

export function laneWidth(cells: number): number {
  return cells * LANE_CELL_W + 2 * PAD_X;
}

/** Path SVG gelombang untuk `cells` sel, diteruskan sampai tepi kiri-kanan (birama berulang). */
export function wavePath(cells: number): string {
  const pts: string[] = [];
  const edge = PAD_X / LANE_CELL_W;
  const from = Math.ceil(-edge * SAMPLES_PER_CELL);
  const to = Math.floor((cells + edge) * SAMPLES_PER_CELL);
  for (let k = from; k <= to; k++) {
    const p = lanePoint(k / SAMPLES_PER_CELL);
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
  private labels: SVGTextElement[] = [];
  private readonly ball = svg('g', { class: 'lane-ball' });
  private active = -1;

  constructor() {
    this.ball.append(svg('circle', { class: 'lane-ball-halo', r: 13 }), svg('circle', { class: 'lane-ball-core', r: 7 }));
  }

  /** Gambar ulang untuk pola ini. `labels[i]` = tulisan di bawah sel i ("1", "-", …). */
  setPattern(cells: readonly StrumCell[], labels: readonly string[]): void {
    const n = cells.length;
    const w = laneWidth(n);
    this.el.setAttribute('viewBox', `0 0 ${w} ${LANE_H}`);
    const strings = svg('g', { class: 'lane-strings' });
    // Tiga garis tipis = senar (yang dilewati tangan).
    for (const dy of [-5, 0, 5]) strings.append(svg('line', { x1: 0, x2: w, y1: LANE_MID + dy, y2: LANE_MID + dy }));
    const wave = svg('path', { class: 'lane-wave', d: wavePath(n) });
    this.marks = [];
    this.labels = [];
    cells.forEach((stroke, i) => {
      const { x, y } = lanePoint(i);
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
      const label = svg('text', { class: `lane-label${i % 2 === 0 ? ' beat' : ''}`, x, y: LABEL_Y, 'text-anchor': 'middle' });
      label.textContent = labels[i] ?? '';
      this.labels.push(label);
    });
    this.el.replaceChildren(strings, wave, ...this.marks, ...this.labels, this.ball);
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
    const { x, y } = lanePoint(u);
    this.ball.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    this.ball.classList.add('on');
  }
}
