import type { AudioEngine } from '../audio/engine';
import { VisualQueue } from '../audio/scheduler';
import { GUITAR_VIEW } from '../copy';
import { color, duration, guitar, ms } from '../design/tokens';
import { barres, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { StringLabelButtons } from './stringLabels';
import type { CameraPreset, GuitarView, StringLabelOptions } from './view';

// Diagram 2D: cadangan untuk HP tanpa WebGL atau dengan FPS rendah. Orientasi sama dengan 3D:
// nut di kiri, senar 6 di atas, fret 0–4 terlihat. Mode kidal: seluruh gambar dicerminkan (nut di kanan).

export const VB_W = 400;
export const VB_H = 200;
const NUT_X = 60;
const FRET_W = 80;
const FRETS_SHOWN = 4;
const TOP = 25;
export const STRING_GAP = 30;
export const DOT_RATIO = 0.9;
/** Tanda ✕/○ tepat di belakang nut (nut tebal 7 di x 60; tanda selebar 18, celah ±4). */
const MARK_X = 43;
const MARK_R = 9;
const ORANGE = color.accent;
const INK = guitar.woodInk;

type Tone = 'aktif' | 'masalah';
interface Highlight {
  i: StrIdx;
  tone: Tone;
}

const f = (n: number): string => String(Math.round(n * 10) / 10);
const stringY = (i: number): number => TOP + i * STRING_GAP;

/**
 * Gambar kepala gitar dari depan (saat tombol nama nada menyala), ujung kepala ke atas, rasio 6:5
 * (viewBox 300 × 250 mulai dari y = HEAD_TOP).
 * Gitar kanan: senar 6, 5, 4 ke pasak kiri (dari bawah ke atas), senar 3, 2, 1 ke pasak kanan (dari atas ke bawah).
 * Mode kidal: dicerminkan.
 */
export const HEAD_VB = 300;
export const HEAD_TOP = 50;
const HEAD_H = HEAD_VB - HEAD_TOP;
/** Leher digambar jauh melewati bawah viewBox (svg overflow terlihat): di layar setem leher sampai ke tepi bawah. */
const HEAD_NECK_END = HEAD_VB + 900;
const HEAD_NUT_Y = 262;
const HEAD_NUT_X0 = 126;
const HEAD_NUT_GAP = 9.6;
const HEAD_POST_X = { bass: 118, treble: 182 } as const;
const HEAD_ROWS = [214, 158, 102] as const; // dekat nut → jauh
/** Pusat kolom tombol nama nada, persen lebar. */
const HEAD_LABEL_X = 13;

function headPost(i: StrIdx): { x: number; y: number } {
  return i <= 2 ? { x: HEAD_POST_X.bass, y: HEAD_ROWS[i as 0 | 1 | 2] } : { x: HEAD_POST_X.treble, y: HEAD_ROWS[(5 - i) as 0 | 1 | 2] };
}

/** Posisi tombol nama nada di gambar kepala gitar, dalam persen ukuran gambar: sejajar pasaknya, di kolom tepi. */
export function headLabelPct(i: StrIdx, leftHanded: boolean): { x: number; y: number } {
  const left = (i <= 2) !== leftHanded;
  return { x: left ? HEAD_LABEL_X : 100 - HEAD_LABEL_X, y: ((headPost(i).y - HEAD_TOP) / HEAD_H) * 100 };
}

function renderHeadSvg(leftHanded: boolean, highlight: Highlight | undefined): string {
  const x = (px: number): number => (leftHanded ? HEAD_VB - px : px);
  const outline = [
    [128, HEAD_NECK_END], [128, 268], [100, 244], [96, 84], [104, 64], [150, 56], [196, 64], [204, 84], [200, 244], [172, 268], [172, HEAD_NECK_END],
  ]
    .map(([px, py], k) => `${k ? 'L' : 'M'}${f(x(px))} ${py}`)
    .join(' ');
  const parts = [`<path class="head" d="${outline} Z" fill="${guitar.wood}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`];
  parts.push(`<rect class="fretboard" x="${f(Math.min(x(124), x(176)))}" y="${HEAD_NUT_Y}" width="52" height="${HEAD_NECK_END - HEAD_NUT_Y}" fill="${guitar.woodInk}"/>`);
  for (let i = 0; i < 6; i++) {
    const p = headPost(i as StrIdx);
    const outward = (i <= 2 ? -1 : 1) * 34;
    parts.push(
      `<rect class="key" x="${f(Math.min(x(p.x), x(p.x + outward)))}" y="${p.y - 6}" width="34" height="12" rx="3" fill="${guitar.key}" stroke="${INK}" stroke-width="1.5"/>`,
      `<circle class="post" cx="${f(x(p.x))}" cy="${p.y}" r="9" fill="${guitar.post}" stroke="${INK}" stroke-width="2"/>`,
    );
  }
  parts.push(`<rect class="nut" x="${f(Math.min(x(122), x(178)))}" y="${HEAD_NUT_Y - 4}" width="56" height="8" fill="${guitar.nut}" stroke="${INK}" stroke-width="1.5"/>`);
  for (let i = 0; i < 6; i++) {
    const hl = highlight?.i === i ? ` hl-${highlight.tone}` : '';
    const nx = f(x(HEAD_NUT_X0 + i * HEAD_NUT_GAP));
    const p = headPost(i as StrIdx);
    const w = f(3.2 - i * 0.4);
    // Bagian leher dulu: itu yang bergetar (vibrate memilih .str pertama).
    parts.push(
      `<line class="str${hl}" data-i="${i}" x1="${nx}" y1="${HEAD_NUT_Y}" x2="${nx}" y2="${HEAD_NECK_END}" stroke="${guitar.stringDiagram}" stroke-width="${w}"/>`,
      `<line class="str${hl}" data-i="${i}" x1="${nx}" y1="${HEAD_NUT_Y}" x2="${f(x(p.x))}" y2="${p.y}" stroke="${guitar.stringDiagram}" stroke-width="${w}"/>`,
    );
  }
  return `<svg class="d2 d2-head" xmlns="http://www.w3.org/2000/svg" viewBox="0 ${HEAD_TOP} ${HEAD_VB} ${HEAD_H}" overflow="visible" role="img" aria-label="${GUITAR_VIEW.aria(null)}">${parts.join('')}</svg>`;
}

/** `labels: true` menggambar kepala gitar (tombol nama nada ditaruh di sampingnya oleh tampilan); selain itu leher dan kunci. */
export function renderDiagramSvg(c: ChordShape | null, o: { leftHanded: boolean; highlight?: Highlight; labels?: boolean }): string {
  if (o.labels) return renderHeadSvg(o.leftHanded, o.highlight);
  const x = (px: number): number => (o.leftHanded ? VB_W - px : px);
  const lastX = NUT_X + FRETS_SHOWN * FRET_W;
  const bottom = stringY(5);
  const parts: string[] = [];

  for (let k = 1; k <= FRETS_SHOWN; k++) {
    const fx = f(x(NUT_X + k * FRET_W));
    parts.push(`<line class="fret" x1="${fx}" y1="${TOP - 8}" x2="${fx}" y2="${bottom + 8}" stroke="${guitar.fret}" stroke-width="3"/>`);
  }
  parts.push(`<line class="nut" x1="${f(x(NUT_X))}" y1="${TOP - 10}" x2="${f(x(NUT_X))}" y2="${bottom + 10}" stroke="${INK}" stroke-width="7"/>`);

  for (let i = 0; i < 6; i++) {
    const hl = o.highlight?.i === i ? ` hl-${o.highlight.tone}` : '';
    const y = stringY(i);
    parts.push(
      `<line class="str${hl}" data-i="${i}" x1="${f(x(NUT_X))}" y1="${y}" x2="${f(x(lastX + 10))}" y2="${y}" stroke="${guitar.stringNeck}" stroke-width="${f(3 - i * 0.4)}"/>`,
    );
  }

  if (c) {
    // Barre: telunjuk menekan beberapa senar di fret yang sama, digambar sebagai batang di belakang bulatannya.
    const dotR = (DOT_RATIO * STRING_GAP) / 2;
    for (const b of barres(c)) {
      const cx = x(NUT_X + (b.fret - 0.5) * FRET_W);
      parts.push(
        `<rect class="barre" x="${f(cx - dotR)}" y="${f(stringY(b.from) - dotR)}" width="${f(dotR * 2)}" height="${f(stringY(b.to) - stringY(b.from) + dotR * 2)}" rx="${f(dotR)}" fill="${ORANGE}" stroke="${guitar.dotStroke}" stroke-width="1.5"/>`,
      );
    }
    for (let i = 0; i < 6; i++) {
      const fret = c.frets[i];
      const y = stringY(i);
      if (fret === null) {
        const cx = x(MARK_X);
        parts.push(
          `<g class="mute" stroke="${INK}" stroke-width="3" stroke-linecap="round"><line x1="${f(cx - 7)}" y1="${y - 7}" x2="${f(cx + 7)}" y2="${y + 7}"/><line x1="${f(cx - 7)}" y1="${y + 7}" x2="${f(cx + 7)}" y2="${y - 7}"/></g>`,
        );
      } else if (fret === 0) {
        parts.push(`<circle class="open" cx="${f(x(MARK_X))}" cy="${y}" r="${MARK_R}" fill="none" stroke="${INK}" stroke-width="3"/>`);
      } else if (fret <= FRETS_SHOWN) {
        const cx = f(x(NUT_X + (fret - 0.5) * FRET_W));
        const finger = c.fingers[i];
        parts.push(
          `<g class="dot"><circle cx="${cx}" cy="${y}" r="${f((DOT_RATIO * STRING_GAP) / 2)}" fill="${ORANGE}" stroke="${guitar.dotStroke}" stroke-width="1.5"/>` +
            (finger ? `<text x="${cx}" y="${y}" fill="${color.onAccent}" font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="central">${finger}</text>` : '') +
            `</g>`,
        );
      }
    }
  }

  return `<svg class="d2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="${GUITAR_VIEW.aria(c ? c.name : null)}">${parts.join('')}</svg>`;
}

const ARROW_SVG: Record<'D' | 'U', string> = {
  D: `<svg viewBox="0 0 20 100" aria-hidden="true"><path d="M10 4V90M2 78L10 94L18 78" fill="none" stroke="${color.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  U: `<svg viewBox="0 0 20 100" aria-hidden="true"><path d="M10 96V10M2 22L10 6L18 22" fill="none" stroke="${color.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
const VIB_MS = ms(duration.vibrate);
const ARROW_MS = ms(duration.stroke);

/** Mengulang animasi CSS dari awal pada elemen yang sama. */
function restart(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement | SVGElement).getBoundingClientRect();
  el.classList.add(cls);
}

export function createDiagram2D(engine: AudioEngine): GuitarView {
  return new Diagram2DView(engine);
}

class Diagram2DView implements GuitarView {
  readonly kind = '2d' as const;
  private readonly wrap = document.createElement('div');
  private readonly host = document.createElement('div');
  private readonly arrow = document.createElement('div');
  private queue = new VisualQueue();
  private pending = 0;
  private raf = 0;
  private mounted = false;
  private chord: ChordShape | null = null;
  private leftHanded = false;
  private highlight: Highlight | null = null;
  private readonly labelBtns = new StringLabelButtons();
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly engine: AudioEngine) {
    this.wrap.className = 'guitar-view diagram2d';
    this.host.className = 'd2-host';
    this.arrow.className = 'd2-arrow';
    this.wrap.append(this.host, this.labelBtns.el, this.arrow);
    this.render();
  }

  mount(el: HTMLElement): void {
    el.append(this.wrap);
    this.mounted = true;
  }

  unmount(): void {
    this.mounted = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.queue = new VisualQueue();
    this.pending = 0;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.arrow.classList.remove('go');
    this.host.querySelectorAll('.str.vib').forEach((s) => s.classList.remove('vib'));
    this.wrap.remove();
  }

  setPreset(_p: CameraPreset): void {
    // satu sudut saja
  }

  showChord(c: ChordShape | null): void {
    this.chord = c;
    this.render();
  }

  showStringLabels(opts: StringLabelOptions | null): void {
    const changed = opts === null ? this.labelBtns.on : !this.labelBtns.on;
    this.labelBtns.set(opts);
    if (changed) this.render();
  }

  setLeftHanded(on: boolean): void {
    if (on === this.leftHanded) return;
    this.leftHanded = on;
    this.render();
  }

  vibrate(i: StrIdx, _fret: number, when: number): void {
    this.enqueue(when, () => {
      const s = this.host.querySelector(`.str[data-i="${i}"]`);
      if (!s) return;
      restart(s, 'vib');
      this.after(VIB_MS, () => s.classList.remove('vib'));
    });
  }

  strumArrow(dir: 'D' | 'U', when: number): void {
    this.enqueue(when, () => {
      this.arrow.innerHTML = ARROW_SVG[dir];
      this.arrow.dataset.dir = dir;
      restart(this.arrow, 'go');
      this.after(ARROW_MS, () => this.arrow.classList.remove('go'));
    });
  }

  highlightString(i: StrIdx | null, tone: Tone = 'aktif'): void {
    this.highlight = i === null ? null : { i, tone };
    this.host.querySelectorAll('.str').forEach((s) => s.classList.remove('hl-aktif', 'hl-masalah'));
    if (i !== null) this.host.querySelectorAll(`.str[data-i="${i}"]`).forEach((s) => s.classList.add(`hl-${tone}`));
    this.labelBtns.setActive(i !== null && tone === 'aktif' ? i : null);
  }

  dispose(): void {
    this.unmount();
  }

  private render(): void {
    this.wrap.classList.toggle('head', this.labelBtns.on);
    ([0, 1, 2, 3, 4, 5] as const).forEach((i) => {
      const p = headLabelPct(i, this.leftHanded);
      this.labelBtns.placePct(i, p.x, p.y);
    });
    this.host.innerHTML = renderDiagramSvg(this.chord, { leftHanded: this.leftHanded, highlight: this.highlight ?? undefined, labels: this.labelBtns.on });
    this.arrow.classList.toggle('lh', this.leftHanded);
  }

  private after(ms: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  private audioNow(): number {
    try {
      return this.engine.ctx.currentTime - this.engine.outputLatency();
    } catch {
      return Infinity; // audio belum dibuka: tampilkan langsung
    }
  }

  private enqueue(when: number, run: () => void): void {
    if (!this.mounted) return;
    this.pending++;
    this.queue.push(when, () => {
      this.pending--;
      run();
    });
    this.schedule();
  }

  private schedule(): void {
    if (!this.mounted || this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.queue.flush(this.audioNow());
      if (this.pending) this.schedule();
    });
  }
}
