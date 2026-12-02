// Slider pilihan mendatar: deretan pilihan yang bisa digeser di bawah pil penanda di tengah; yang masuk pil terpilih
// (besar, berwarna menu), makin ke tepi makin kecil dan pudar. Geser lalu lepas = berhenti tepat di satu pilihan
// (scroll-snap); ketuk pilihan = langsung terpilih; panah kiri/kanan di keyboard juga bisa. Tiap pilihan yang lewat di
// tengah memanggil onTick (untuk bunyi klik), pilihan yang berhenti memanggil onChange.
// Mode `loop` (tanpa ujung): deretan digandakan beberapa kali; begitu geseran berhenti di salinan selain yang tengah,
// posisi dilompatkan diam-diam ke pilihan yang sama di salinan tengah. Isinya sama persis, jadi lompatan tidak terlihat
// dan selalu ada pilihan di kiri-kanan. Hanya salinan tengah yang terbaca pembaca layar.

export interface PickerItem<T extends string> {
  value: T;
  label: string;
  /** Teks kecil di bawah label (mis. "mayor"). */
  sub?: string;
  /**
   * Gambar tambahan sesudah teks (mis. jalur tangan di kartu pola genjreng). Fungsi = dibuat baru untuk tiap salinan
   * (mode loop), mis. kalau isinya punya tombol sendiri; `main` = salinan tengah (yang terbaca pembaca layar).
   */
  node?: Element | ((main: boolean) => Element);
}

export interface ScrollPickerOptions<T extends string> {
  items: readonly PickerItem<T>[];
  value: T;
  ariaLabel: string;
  /** Kelas tambahan untuk ukuran (mis. 'picker-roots'). */
  className?: string;
  onChange(value: T): void;
  /** Pilihan yang baru lewat di tengah (saat digeser atau meluncur ke pilihan yang diketuk). */
  onTick?(value: T): void;
  /** Jari menyentuh slider (untuk membuka suara di iPhone). */
  onTouch?(): void;
  /** Berputar tanpa ujung: sesudah pilihan terakhir datang lagi yang pertama. */
  loop?: boolean;
  /**
   * 'div' = pilihan berupa kartu berisi tombol sendiri (mis. kartu kombinasi kunci): kartu bukan tombol, labelnya
   * jadi nama kelompok untuk pembaca layar, dan ketukan di dalam kartu tetap memilih kartu itu.
   */
  itemTag?: 'button' | 'div';
}

/** Jumlah salinan deretan di mode loop (cukup untuk sekali lempar yang kencang sebelum dilompatkan ke tengah). */
const LOOP_COPIES = 5;

/** Lama diam sesudah geseran terakhir sebelum pilihan dianggap berhenti (ms). */
const SETTLE_MS = 110;

/** Seberapa jauh (0 = tengah, 1 = jauh) tiap pilihan dari tengah, dalam lebar pilihan. */
export function pickerFade(distancePx: number, itemPx: number): number {
  return Math.min(1, Math.abs(distancePx) / (itemPx * 2.6));
}

export class ScrollPicker<T extends string> {
  readonly el = document.createElement('div');
  private readonly track = document.createElement('div');
  private buttons: HTMLElement[] = [];
  private items: readonly PickerItem<T>[] = [];
  /** Jumlah salinan deretan (1 kalau tidak loop) dan salinan tengah. */
  private copies = 1;
  private mid = 0;
  private value: T;
  /** Pilihan terakhir yang lewat di tengah (klik berikutnya hanya kalau berganti). */
  private ticked: T;
  private raf = 0;
  private settle = 0;
  /** Seret dengan mouse (layar sentuh sudah bisa digeser sendiri oleh browser). */
  private drag: { id: number; x: number; left: number; moved: boolean } | null = null;
  /** Ketukan sesudah seretan diabaikan (jangan memilih item tempat mouse dilepas). */
  private swallowClick = false;
  private resize: ResizeObserver;

  constructor(private readonly o: ScrollPickerOptions<T>) {
    this.value = o.value;
    this.ticked = o.value;
    this.el.className = `picker ${o.className ?? ''}`.trim();
    this.el.setAttribute('role', 'group');
    this.el.setAttribute('aria-label', o.ariaLabel);
    this.track.className = 'picker-track';
    this.el.append(this.track);
    this.track.addEventListener('scroll', this.onScroll, { passive: true });
    this.track.addEventListener('keydown', this.onKey);
    for (const type of ['pointerdown', 'touchend'] as const) this.track.addEventListener(type, () => this.o.onTouch?.(), { passive: true });
    this.track.addEventListener('pointerdown', this.onDown);
    this.track.addEventListener('pointermove', this.onMove);
    this.track.addEventListener('pointerup', this.onUp);
    this.track.addEventListener('pointercancel', this.onUp);
    this.track.addEventListener('click', this.onClickCapture, true);
    this.track.addEventListener('wheel', this.onWheel, { passive: false });
    this.setItems(o.items, o.value);
    this.resize = new ResizeObserver(() => this.center(this.value, false));
    this.resize.observe(this.track);
  }

  /** Ganti daftar pilihan (mis. label variasi ikut nada dasar) tanpa memanggil onChange. */
  setItems(items: readonly PickerItem<T>[], value: T): void {
    this.items = items;
    this.value = value;
    this.ticked = value;
    this.copies = this.o.loop && items.length > 1 ? LOOP_COPIES : 1;
    this.mid = Math.floor(this.copies / 2);
    this.buttons = [];
    for (let c = 0; c < this.copies; c++) {
      items.forEach((it) => {
        const k = this.buttons.length;
        const main = c === this.mid;
        let b: HTMLElement;
        if (this.o.itemTag === 'div') {
          b = document.createElement('div');
          b.setAttribute('role', 'group');
          b.setAttribute('aria-label', it.label);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          const label = document.createElement('span');
          label.className = 'picker-label';
          label.textContent = it.label;
          btn.append(label);
          b = btn;
        }
        b.className = 'picker-item';
        b.dataset.value = it.value;
        if (it.sub) {
          const sub = document.createElement('span');
          sub.className = 'picker-sub';
          sub.textContent = it.sub;
          b.append(sub);
        }
        // Gambar asli (yang dihidupkan layar) di salinan tengah; salinan lain memakai tiruannya.
        if (typeof it.node === 'function') b.append(it.node(main));
        else if (it.node) b.append(main ? it.node : it.node.cloneNode(true));
        if (!main) b.setAttribute('aria-hidden', 'true');
        b.addEventListener('click', () => this.pick(k, true));
        this.buttons.push(b);
      });
    }
    this.track.replaceChildren(...this.buttons);
    this.mark();
    requestAnimationFrame(() => this.center(this.value, false));
  }

  /** Pilih dari luar (tanpa onChange). */
  set(value: T, smooth = true): void {
    this.value = value;
    this.ticked = value;
    this.mark();
    this.center(value, smooth, true);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.settle);
    this.resize.disconnect();
  }

  /** Pilihan untuk tombol ke-k (di salinan mana pun). */
  private itemAt(k: number): PickerItem<T> {
    return this.items[k % this.items.length];
  }

  /** Pilih tombol ke-k: geser ke sana, lalu onChange kalau pilihannya berganti. */
  private pick(k: number, smooth: boolean): void {
    if (!this.buttons[k]) return;
    this.scrollToButton(k, smooth);
    const value = this.itemAt(k).value;
    if (value === this.value) return;
    this.value = value;
    this.mark();
    this.o.onChange(value);
  }

  private mark(): void {
    this.buttons.forEach((b, k) => {
      const on = this.itemAt(k).value === this.value;
      b.classList.toggle('on', on);
      if (this.o.itemTag === 'div') {
        // Kartu: yang terpilih ditandai, tombol di dalamnya yang bisa difokus (fokus kartu hanya lewat panah).
        if (on) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
        b.tabIndex = -1;
        return;
      }
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on && Math.floor(k / this.items.length) === this.mid ? 0 : -1;
    });
  }

  /** Ke tengahkan pilihan ini: di salinan tengah, atau (`near`) di salinan yang paling dekat dengan posisi sekarang. */
  private center(value: T, smooth: boolean, near = false): void {
    const n = this.items.length;
    const i = this.items.findIndex((it) => it.value === value);
    if (i < 0) return;
    let k = this.mid * n + i;
    if (near && this.copies > 1) {
      const mid = this.track.scrollLeft + this.track.clientWidth / 2;
      const dist = (j: number) => Math.abs(this.buttonMid(j) - mid);
      for (let c = 0; c < this.copies; c++) if (dist(c * n + i) < dist(k)) k = c * n + i;
    }
    this.scrollToButton(k, smooth);
  }

  private buttonMid(k: number): number {
    const b = this.buttons[k];
    return b.offsetLeft + b.offsetWidth / 2;
  }

  private scrollToButton(k: number, smooth: boolean): void {
    const left = this.buttonMid(k) - this.track.clientWidth / 2;
    this.track.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    this.paint();
  }

  /** Mode loop: berhenti di salinan pinggir → lompat diam-diam ke tombol yang sama di salinan tengah. */
  private recenter(k: number): void {
    const n = this.items.length;
    const c = Math.floor(k / n);
    if (this.copies === 1 || c === this.mid) return;
    const to = k + (this.mid - c) * n;
    this.track.scrollLeft += this.buttonMid(to) - this.buttonMid(k);
    if (document.activeElement === this.buttons[k]) this.buttons[to].focus({ preventScroll: true });
    this.paint();
  }

  /** Perbesar yang di tengah, perkecil dan pudarkan yang di tepi (mengikuti geseran); klik saat pilihan lewat tengah. */
  private paint(tick = false): void {
    const mid = this.track.scrollLeft + this.track.clientWidth / 2;
    for (const b of this.buttons) {
      const d = b.offsetLeft + b.offsetWidth / 2 - mid;
      b.style.setProperty('--pk', pickerFade(d, b.offsetWidth).toFixed(3));
    }
    if (!tick) return;
    const k = this.nearestIndex();
    if (k < 0) return;
    const v = this.itemAt(k).value;
    if (v !== this.ticked) {
      this.ticked = v;
      this.o.onTick?.(v);
    }
  }

  /** Tombol yang paling dekat dengan tengah (-1 kalau kosong). */
  private nearestIndex(): number {
    const mid = this.track.scrollLeft + this.track.clientWidth / 2;
    let best = -1;
    let bestD = Infinity;
    this.buttons.forEach((_, k) => {
      const d = Math.abs(this.buttonMid(k) - mid);
      if (d < bestD) [best, bestD] = [k, d];
    });
    return best;
  }

  private readonly onScroll = (): void => {
    if (!this.raf) {
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        this.paint(true);
      });
    }
    clearTimeout(this.settle);
    this.settle = window.setTimeout(() => {
      if (this.drag?.moved) return; // masih diseret: pilihan ditetapkan saat mouse dilepas
      const k = this.nearestIndex();
      if (k < 0) return;
      const v = this.itemAt(k).value;
      if (v !== this.value) {
        this.value = v;
        this.mark();
        this.o.onChange(v);
      }
      this.recenter(k);
    }, SETTLE_MS);
  };

  private readonly onDown = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    this.drag = { id: e.pointerId, x: e.clientX, left: this.track.scrollLeft, moved: false };
  };

  private readonly onMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    if (!d.moved) {
      d.moved = true;
      try {
        this.track.setPointerCapture(e.pointerId);
      } catch {
        // tidak didukung: tetap jalan selama mouse di atas slider
      }
      this.track.classList.add('dragging'); // scroll-snap dimatikan selama diseret
    }
    this.track.scrollLeft = d.left - dx;
  };

  private readonly onUp = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.moved) return;
    this.swallowClick = true;
    this.track.classList.remove('dragging');
    this.pick(this.nearestIndex(), true);
  };

  private readonly onClickCapture = (e: MouseEvent): void => {
    if (!this.swallowClick) return;
    this.swallowClick = false;
    e.stopPropagation();
    e.preventDefault();
  };

  /** Roda mouse (naik-turun) ikut menggeser slider ke kiri-kanan. */
  private readonly onWheel = (e: WheelEvent): void => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    this.track.scrollLeft += e.deltaY;
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const k = this.nearestIndex() + step;
    if (k < 0 || k >= this.buttons.length) return;
    this.pick(k, true);
    this.buttons[k].focus({ preventScroll: true });
  };
}
