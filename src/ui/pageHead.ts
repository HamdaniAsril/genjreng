import { COMMON } from '../copy';
import { iconSvg, type IconName } from './icons';

// Kepala halaman bersama (docs/design/aturan-desain.md §7): tombol kembali berupa ikon di kiri, judul rata kiri
// di sampingnya dengan baris kecil opsional tepat di bawah judul, dan kontrol opsional di kanan. Sejajar tengah.

/** Tombol ikon 48 px (ikon garis, warna mengikuti teks). */
export function iconButton(icon: IconName, ariaLabel: string, onTap: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'icon-only';
  b.setAttribute('aria-label', ariaLabel);
  b.innerHTML = iconSvg(icon);
  b.addEventListener('click', onTap);
  return b;
}

export interface PageHeadOptions {
  title: string;
  onBack: () => void;
  /** Label tombol kembali untuk pembaca layar (bawaan "Kembali"). */
  backLabel?: string;
  /** Baris kecil di bawah judul (pilihan, langkah ke-n). */
  below?: HTMLElement;
  /** Kontrol di kanan (sakelar, tombol sebelumnya/berikutnya). */
  right?: HTMLElement;
}

export function pageHead(o: PageHeadOptions): HTMLElement {
  const head = document.createElement('header');
  head.className = 'page-head';
  const titles = document.createElement('div');
  titles.className = 'page-titles';
  const h1 = document.createElement('h1');
  h1.textContent = o.title;
  titles.append(h1);
  if (o.below) titles.append(o.below);
  head.append(iconButton('back', o.backLabel ?? COMMON.back, o.onBack), titles);
  if (o.right) head.append(o.right);
  return head;
}

/** Baris kecil pendukung di bawah judul (mis. "Langkah 1 dari 4"). */
export function pageSubtitle(text: string): HTMLElement {
  const p = document.createElement('p');
  p.className = 'page-subtitle';
  p.textContent = text;
  return p;
}

export interface TitlePickerOption<T extends string> {
  value: T;
  /** Teks yang terlihat di bawah judul (singkat). */
  label: string;
  /** Teks di daftar pilihan (boleh lebih panjang, mis. dengan cara tulis pola). Bawaan = label. */
  optionLabel?: string;
}

/**
 * Pilihan tipis tepat di bawah judul halaman (jenis setem, pola genjreng): teks + panah kecil di sampingnya,
 * dengan <select> asli transparan di atasnya. (Lebar <select> asli selalu selebar pilihan terpanjang, sehingga
 * panahnya jauh dari teks.) Taruh hasil `el` di `pageHead({ below })`.
 */
export function titlePicker<T extends string>(o: {
  options: readonly TitlePickerOption<T>[];
  value: T;
  ariaLabel: string;
  onChange: (value: T) => void;
}): { el: HTMLElement; set(value: T): void } {
  const select = document.createElement('select');
  select.className = 'title-pick-select';
  select.setAttribute('aria-label', o.ariaLabel);
  for (const opt of o.options) {
    const el = document.createElement('option');
    el.value = opt.value;
    el.textContent = opt.optionLabel ?? opt.label;
    select.append(el);
  }
  const text = document.createElement('span');
  text.className = 'title-pick-text';
  text.setAttribute('aria-hidden', 'true');
  const pick = document.createElement('label');
  pick.className = 'title-pick';
  pick.append(text, select);
  const set = (value: T) => {
    select.value = value;
    text.textContent = o.options.find((x) => x.value === value)?.label ?? '';
  };
  set(o.value);
  select.addEventListener('change', () => {
    const v = select.value as T;
    set(v);
    o.onChange(v);
  });
  return { el: pick, set };
}
