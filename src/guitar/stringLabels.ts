import { GUITAR_VIEW } from '../copy';
import { OPEN_STRING_LETTER, type StrIdx } from '../music/theory';
import type { StringLabelOptions } from './view';

// Tombol nama nada di samping pasak kepala gitar (dipakai 3D dan 2D). Tombol HTML sungguhan supaya bisa diketuk,
// difokus keyboard, dan dibaca pembaca layar. Posisi diatur oleh tampilan yang memakainya.

const STRINGS: StrIdx[] = [0, 1, 2, 3, 4, 5];

export class StringLabelButtons {
  readonly el = document.createElement('div');
  private readonly buttons: HTMLButtonElement[];
  private opts: StringLabelOptions | null = null;
  private active: StrIdx | null = null;

  constructor() {
    this.el.className = 'str-labels';
    this.el.hidden = true;
    this.buttons = STRINGS.map((i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'str-label';
      b.dataset.i = String(i);
      const dot = document.createElement('span');
      dot.className = 'str-label-dot';
      b.append(dot);
      b.addEventListener('click', () => this.opts?.onTap(i));
      return b;
    });
    this.el.append(...this.buttons);
  }

  get on(): boolean {
    return this.opts !== null;
  }

  set(opts: StringLabelOptions | null): void {
    this.opts = opts;
    this.el.hidden = opts === null;
    this.refresh();
  }

  setActive(i: StrIdx | null): void {
    this.active = i;
    this.refresh();
  }

  /** Menaruh pusat tombol i di (x, y) piksel dalam wadah. */
  place(i: StrIdx, x: number, y: number): void {
    const s = this.buttons[i].style;
    s.left = `${x}px`;
    s.top = `${y}px`;
  }

  /** Ukuran tombol dalam piksel (jarak baris pasak di layar); CSS membatasinya paling besar 56 px. */
  setSize(px: number): void {
    this.el.style.setProperty('--lbl-size', `${Math.max(36, px)}px`);
  }

  /** Sama seperti place, dalam persen ukuran wadah. */
  placePct(i: StrIdx, xPct: number, yPct: number): void {
    const s = this.buttons[i].style;
    s.left = `${xPct}%`;
    s.top = `${yPct}%`;
  }

  private refresh(): void {
    const done = this.opts?.done ?? [];
    this.buttons.forEach((b, k) => {
      const i = k as StrIdx;
      const isDone = done.includes(i);
      const letter = this.opts?.letters[i] ?? OPEN_STRING_LETTER[i];
      const dot = b.firstElementChild!;
      if (dot.textContent !== letter) dot.textContent = letter;
      b.classList.toggle('aktif', this.active === i);
      b.classList.toggle('selesai', isDone);
      b.setAttribute('aria-pressed', String(this.active === i));
      b.setAttribute('aria-label', GUITAR_VIEW.labelAria(i, letter, isDone));
    });
  }
}
