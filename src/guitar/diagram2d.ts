import type { AudioEngine } from '../audio/engine';
import { VisualQueue } from '../audio/scheduler';
import { GUITAR_VIEW } from '../copy';
import type { ChordShape } from '../music/chords';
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
const MARK_X = 32;
const MARK_R = 9;
/** Gambar lubang suara (saat tombol nama nada menyala): enam senar mendatar melintasi lubang, rasio 3:2. */
export const HOLE_VB_W = 300;
const HOLE_R = 80;
const ORANGE = '#ff7a1a';
const INK = '#2b2118';

type Tone = 'aktif' | 'masalah';
interface Highlight {
  i: StrIdx;
  tone: Tone;
}

const f = (n: number): string => String(Math.round(n * 10) / 10);
const stringY = (i: number): number => TOP + i * STRING_GAP;

/** Posisi tombol nama nada di diagram lubang suara, dalam persen ukuran gambar. */
export function holeLabelPct(i: StrIdx): { x: number; y: number; h: number } {
  return { x: 50, y: (stringY(i) / VB_H) * 100, h: (STRING_GAP / VB_H) * 100 };
}

function renderHoleSvg(highlight: Highlight | undefined): string {
  const parts = [`<circle class="hole" cx="${HOLE_VB_W / 2}" cy="${VB_H / 2}" r="${HOLE_R}" fill="#2b2118"/>`];
  for (let i = 0; i < 6; i++) {
    const hl = highlight?.i === i ? ` hl-${highlight.tone}` : '';
    const y = stringY(i);
    parts.push(`<line class="str${hl}" data-i="${i}" x1="0" y1="${y}" x2="${HOLE_VB_W}" y2="${y}" stroke="#c9b48a" stroke-width="${f(3.4 - i * 0.4)}"/>`);
  }
  return `<svg class="d2 d2-hole" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HOLE_VB_W} ${VB_H}" role="img" aria-label="${GUITAR_VIEW.aria(null)}">${parts.join('')}</svg>`;
}

/** `labels: true` menggambar lubang suara (tombol nama nada ditaruh di atasnya oleh tampilan); selain itu leher dan kunci. */
export function renderDiagramSvg(c: ChordShape | null, o: { leftHanded: boolean; highlight?: Highlight; labels?: boolean }): string {
  if (o.labels) return renderHoleSvg(o.highlight);
  const x = (px: number): number => (o.leftHanded ? VB_W - px : px);
  const lastX = NUT_X + FRETS_SHOWN * FRET_W;
  const bottom = stringY(5);
  const parts: string[] = [];

  for (let k = 1; k <= FRETS_SHOWN; k++) {
    const fx = f(x(NUT_X + k * FRET_W));
    parts.push(`<line class="fret" x1="${fx}" y1="${TOP - 8}" x2="${fx}" y2="${bottom + 8}" stroke="#b8a98f" stroke-width="3"/>`);
  }
  parts.push(`<line class="nut" x1="${f(x(NUT_X))}" y1="${TOP - 10}" x2="${f(x(NUT_X))}" y2="${bottom + 10}" stroke="${INK}" stroke-width="7"/>`);

  for (let i = 0; i < 6; i++) {
    const hl = o.highlight?.i === i ? ` hl-${o.highlight.tone}` : '';
    const y = stringY(i);
    parts.push(
      `<line class="str${hl}" data-i="${i}" x1="${f(x(NUT_X))}" y1="${y}" x2="${f(x(lastX + 10))}" y2="${y}" stroke="#6b5d4f" stroke-width="${f(3 - i * 0.4)}"/>`,
    );
  }

  if (c) {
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
          `<g class="dot"><circle cx="${cx}" cy="${y}" r="${f((DOT_RATIO * STRING_GAP) / 2)}" fill="${ORANGE}" stroke="#8a3a00" stroke-width="1.5"/>` +
            (finger ? `<text x="${cx}" y="${y}" fill="#fff" font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="central">${finger}</text>` : '') +
            `</g>`,
        );
      }
    }
  }

  return `<svg class="d2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="${GUITAR_VIEW.aria(c ? c.name : null)}">${parts.join('')}</svg>`;
}

const ARROW_SVG: Record<'D' | 'U', string> = {
  D: '<svg viewBox="0 0 20 100" aria-hidden="true"><path d="M10 4V90M2 78L10 94L18 78" fill="none" stroke="#b5532a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  U: '<svg viewBox="0 0 20 100" aria-hidden="true"><path d="M10 96V10M2 22L10 6L18 22" fill="none" stroke="#b5532a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const VIB_MS = 800;
const ARROW_MS = 500;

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
    ([0, 1, 2, 3, 4, 5] as const).forEach((i) => {
      const p = holeLabelPct(i);
      this.labelBtns.placePct(i, p.x, p.y, p.h);
    });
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
    if (i !== null) this.host.querySelector(`.str[data-i="${i}"]`)?.classList.add(`hl-${tone}`);
    this.labelBtns.setActive(i !== null && tone === 'aktif' ? i : null);
  }

  dispose(): void {
    this.unmount();
  }

  private render(): void {
    this.wrap.classList.toggle('hole', this.labelBtns.on);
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
