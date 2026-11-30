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
