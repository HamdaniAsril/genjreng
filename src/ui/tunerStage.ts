import { TUNER } from '../copy';
import { color } from '../design/tokens';
import type { TunerReading } from '../mic/tuner';

// Panggung setem: latar grid, ♭ di kiri dan ♯ di kanan, garis tengah (target), gelembung selisih yang bergeser
// ke kiri/kanan, jejak nada yang mengalir turun, dan lingkaran nada target di bawah, tepat di atas kepala gitar.

/** Rentang bar dalam sen: gelembung di tepi = ±50 sen. */
export const STAGE_RANGE = 50;
/** Sampel jejak yang disimpan (satu per frame ±40–50 ms). Yang terlihat tergantung tinggi panggung, ±2 detik. */
const TRACE_MAX = 140;
/** Jarak vertikal antarsampel jejak (piksel CSS). */
const TRACE_STEP = 3;
/** Jejak tosca (pas) sampai selisih ini (sen); sama dengan ambang keluar "pas" di TunerModel supaya tidak berkedip. */
const TRACE_OK_CENTS = 8;


/** Posisi x (0..1) untuk nilai jarum −50..+50. */
export function needleX(needle: number): number {
  return 0.5 + Math.max(-STAGE_RANGE, Math.min(STAGE_RANGE, needle)) / (2 * STAGE_RANGE);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class TunerStage {
  readonly el = el('div', 'stage');
  private readonly hint = el('p', 'stage-hint');
  private readonly flat = el('span', 'stage-sign stage-flat', '♭');
  private readonly sharp = el('span', 'stage-sign stage-sharp', '♯');
  private readonly track = el('div', 'stage-track');
  private readonly canvas = el('canvas', 'stage-trace');
  private readonly line = el('div', 'stage-line');
  private readonly pointer = el('div', 'stage-pointer');
  private readonly bubble = el('div', 'stage-bubble');
  private readonly note = el('div', 'stage-note');
  private readonly g: CanvasRenderingContext2D | null;
  private readonly resize: ResizeObserver;
  private history: (number | null)[] = [];
  private size = { w: 0, h: 0, dpr: 1 };
  /** Rentang tinggi jejak (dari tengah gelembung sampai atas lingkaran nada), dihitung saat ukuran berubah. */
  private span = { top: 0, bottom: 0 };
  private aria = '';

  constructor() {
    // role=img hanya di jalur (gelembung, jejak, nada target): petunjuk di luarnya tetap dibacakan pembaca layar.
    this.track.setAttribute('role', 'img');
    this.track.setAttribute('aria-label', TUNER.needleAria);
    this.hint.setAttribute('role', 'status');
    this.flat.setAttribute('aria-hidden', 'true');
    this.sharp.setAttribute('aria-hidden', 'true');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.pointer.append(this.bubble);
    this.track.append(this.canvas, this.line, this.pointer, this.note);
    this.el.append(this.flat, this.sharp, this.track, this.hint);
    this.g = this.canvas.getContext('2d');
    this.resize = new ResizeObserver(() => this.onResize());
    this.resize.observe(this.track);
    // Media query (layar pendek) bisa menggeser gelembung tanpa mengubah ukuran jalur.
    window.addEventListener('resize', this.onResize);
  }

  setHint(text: string): void {
    if (this.hint.textContent !== text) this.hint.textContent = text;
  }

  /** Tampilkan bacaan terbaru. `letter` = nada target (lingkaran bawah). */
  show(r: TunerReading, letter: string): void {
    const on = r.needle !== null;
    const pas = r.state === 'pas';
    this.pointer.style.left = `${needleX(r.needle ?? 0) * 100}%`;
    this.pointer.classList.toggle('off', !on);
    this.el.classList.toggle('pas', pas);
    this.el.classList.toggle('tuned', r.tuned);
    this.flat.classList.toggle('on', on && !pas && (r.cents ?? 0) < 0);
    this.sharp.classList.toggle('on', on && !pas && (r.cents ?? 0) > 0);
    const text = pas ? '✓' : r.cents === null ? '' : TUNER.cents(r.cents);
    if (this.bubble.textContent !== text) this.bubble.textContent = text;
    if (this.note.textContent !== letter) this.note.textContent = letter;
    // Di ujung bar, gelembung digeser ke dalam supaya tidak keluar layar.
    const edge = !on ? 0 : r.needle! >= STAGE_RANGE * 0.8 ? 1 : r.needle! <= -STAGE_RANGE * 0.8 ? -1 : 0;
    this.bubble.style.setProperty('--bubble-shift', edge === 1 ? 'calc(-100% + 14px)' : edge === -1 ? '-14px' : '-50%');
    const aria = r.cents === null ? TUNER.needleAria : `${TUNER.needleAria}: ${TUNER.cents(r.cents)} sen`;
    if (aria !== this.aria) this.track.setAttribute('aria-label', (this.aria = aria));
  }

  /** Perayaan "pas": loncatan kecil dan gelombang tosca dari lingkaran nada (bersama lonceng). */
  celebrate(): void {
    this.el.classList.remove('celebrate');
    void this.el.offsetWidth; // mulai ulang animasi kalau dipanggil lagi
    this.el.classList.add('celebrate');
  }

  /** Tambah satu sampel jejak (null = tidak ada nada jelas, jejak terputus) lalu gambar ulang. */
  pushTrace(cents: number | null): void {
    this.history.unshift(cents);
    if (this.history.length > TRACE_MAX) this.history.length = TRACE_MAX;
    this.draw();
  }

  clearTrace(): void {
    this.history = [];
    this.draw();
  }

  dispose(): void {
    this.resize.disconnect();
    window.removeEventListener('resize', this.onResize);
  }

  private readonly onResize = (): void => {
    const w = this.track.clientWidth;
    const h = this.track.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    this.size = { w, h, dpr };
    this.span = { top: this.pointer.offsetTop + this.bubble.offsetHeight / 2, bottom: this.note.offsetTop - 6 };
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.draw();
  };

  /** Jejak: sampel terbaru di tinggi gelembung, makin tua makin ke bawah dan makin pudar, berhenti di lingkaran nada. */
  private draw(): void {
    const g = this.g;
    const { w, h, dpr } = this.size;
    if (!g || !w) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const { top, bottom } = this.span;
    if (bottom <= top) return;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let k = 0; k + 1 < this.history.length; k++) {
      const a = this.history[k];
      const b = this.history[k + 1];
      const y0 = top + k * TRACE_STEP;
      const y1 = y0 + TRACE_STEP;
      if (y1 > bottom) break;
      if (a === null || b === null) continue;
      const fade = 1 - (y0 - top) / (bottom - top);
      g.globalAlpha = 0.15 + 0.75 * fade;
      g.strokeStyle = Math.abs(a) <= TRACE_OK_CENTS ? color.ok : color.accent;
      g.beginPath();
      g.moveTo(needleX(a) * w, y0);
      g.lineTo(needleX(b) * w, y1);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
