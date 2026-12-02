import type { AudioEngine } from '../audio/engine';
import { VisualQueue } from '../audio/scheduler';
import { GUITAR_VIEW } from '../copy';
import { color, duration, ms } from '../design/tokens';
import { maxFret, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { headKnobPct, renderCuteGuitar, type CuteView } from './cuteGuitar';
import { StringLabelButtons } from './stringLabels';
import type { CameraPreset, GuitarView, StringLabelOptions } from './view';

// Satu-satunya tampilan gitar aplikasi (pengganti 3D dan diagram 2D lama, revamp 2026-12-03): gitar lucu 2D dari
// src/guitar/cuteGuitar.ts. Gambar dirender ulang hanya saat isinya berubah (kunci, sudut, kidal). Gerak dibuat CSS:
// senar dipetik = bergetar + menyala (.vib / .cg-glow.on), genjrengan = panah arah.

const VIB_MS = ms(duration.vibrate);
const ARROW_MS = ms(duration.stroke);

let instances = 0;

const ARROW_SVG: Record<'D' | 'U', string> = {
  D: `<svg viewBox="0 0 24 100" aria-hidden="true"><path d="M12 6V88M3 74L12 92L21 74" fill="none" stroke="${color.accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  U: `<svg viewBox="0 0 24 100" aria-hidden="true"><path d="M12 94V12M3 26L12 8L21 26" fill="none" stroke="${color.accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/** Bingkai leher: sampai fret 3½, atau 4½ untuk kunci yang sampai fret 4 (sama dengan aturan tampilan lama). */
export function neckFrame(c: ChordShape | null): number {
  return c && maxFret(c) >= 4 ? 4 : 3;
}

/** Mengulang animasi CSS dari awal pada elemen yang sama. */
function restart(el: Element, cls: string): void {
  el.classList.remove(cls);
  void (el as HTMLElement | SVGElement).getBoundingClientRect();
  el.classList.add(cls);
}

export function createCuteView(engine: AudioEngine): GuitarView {
  return new CuteGuitarView(engine);
}

class CuteGuitarView implements GuitarView {
  private readonly wrap = document.createElement('div');
  private readonly host = document.createElement('div');
  private readonly arrow = document.createElement('div');
  private readonly labelBtns = new StringLabelButtons();
  private readonly id = `cv${++instances}`;
  private queue = new VisualQueue();
  private pending = 0;
  private raf = 0;
  private mounted = false;
  private preset: CameraPreset = 'neck';
  private chord: ChordShape | null = null;
  private leftHanded = false;
  private highlight: { i: StrIdx; tone: 'aktif' | 'masalah' } | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly engine: AudioEngine) {
    this.wrap.className = 'guitar-view cute-view';
    this.host.className = 'cv-host';
    this.arrow.className = 'cv-arrow';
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
    this.host.querySelectorAll('.vib, .on').forEach((s) => s.classList.remove('vib', 'on'));
    this.wrap.remove();
  }

  setPreset(p: CameraPreset): void {
    if (p === this.preset) return;
    this.preset = p;
    this.render();
  }

  showChord(c: ChordShape | null): void {
    this.chord = c;
    this.render();
  }

  showStringLabels(opts: StringLabelOptions | null): void {
    this.labelBtns.set(opts);
    this.placeLabels();
  }

  setLeftHanded(on: boolean): void {
    if (on === this.leftHanded) return;
    this.leftHanded = on;
    this.render();
  }

  vibrate(i: StrIdx, _fret: number, when: number): void {
    this.enqueue(when, () => {
      const s = this.host.querySelector(`.cg-str[data-i="${i}"]`);
      const g = this.host.querySelector(`.cg-glow[data-i="${i}"]`);
      if (s) restart(s, 'vib');
      if (g) restart(g, 'on');
      this.after(VIB_MS, () => {
        s?.classList.remove('vib');
        g?.classList.remove('on');
      });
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

  highlightString(i: StrIdx | null, tone: 'aktif' | 'masalah' = 'aktif'): void {
    this.highlight = i === null ? null : { i, tone };
    this.applyHighlight();
    this.labelBtns.setActive(i !== null && tone === 'aktif' ? i : null);
  }

  dispose(): void {
    this.unmount();
  }

  private view(): CuteView {
    return this.preset;
  }

  private render(): void {
    const view = this.view();
    this.wrap.dataset.view = view;
    this.wrap.classList.toggle('lh', this.leftHanded);
    this.host.innerHTML = renderCuteGuitar({
      view,
      chord: view === 'head' ? null : this.chord,
      lastFret: neckFrame(this.chord),
      leftHanded: this.leftHanded,
      live: true,
      id: this.id,
    });
    const svg = this.host.firstElementChild;
    // Perbandingan lebar/tinggi gambar, supaya layar bisa menyesuaikan ukuran gitar dengan sisa ruang (--vb-aspect).
    const [, , vw, vh] = (svg?.getAttribute('viewBox') ?? '0 0 1 1').split(' ').map(Number);
    this.wrap.style.setProperty('--vb-aspect', (vw / vh).toFixed(4));
    if (svg) {
      svg.setAttribute('role', 'img');
      svg.removeAttribute('aria-hidden');
      svg.setAttribute('aria-label', GUITAR_VIEW.aria(view === 'head' ? null : (this.chord?.name ?? null)));
    }
    this.applyHighlight();
    this.placeLabels();
  }

  private applyHighlight(): void {
    this.host.querySelectorAll('.cg-str').forEach((s) => s.classList.remove('hl-aktif', 'hl-masalah'));
    const h = this.highlight;
    if (h) this.host.querySelector(`.cg-str[data-i="${h.i}"]`)?.classList.add(`hl-${h.tone}`);
  }

  private placeLabels(): void {
    headKnobPct(this.leftHanded).forEach((p, i) => this.labelBtns.placePct(i as StrIdx, p.x, p.y));
  }

  private after(t: number, fn: () => void): void {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, t);
    this.timers.add(id);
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
