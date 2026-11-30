import { COMMON } from '../copy';

export function bigButton(
  label: string,
  onTap: () => void,
  kind: 'utama' | 'biasa' = 'biasa',
): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = kind === 'utama' ? 'btn btn-primary' : 'btn';
  b.textContent = label;
  b.addEventListener('click', onTap);
  return b;
}

export function banner(text: string, onClose: () => void): HTMLElement {
  const el = document.createElement('div');
  el.className = 'banner';
  el.setAttribute('role', 'status');
  const p = document.createElement('span');
  p.textContent = text;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'banner-close';
  close.setAttribute('aria-label', COMMON.close);
  close.textContent = '×';
  close.addEventListener('click', onClose);
  el.append(p, close);
  return el;
}

/** Kedip ketukan: lapisan penuh layar (atau titik kecil kalau gerak dikurangi). Tidak menangkap sentuhan. */
export function beatFlash(): { el: HTMLElement; flash(accent: boolean): void; dispose(): void } {
  const el = document.createElement('div');
  el.className = 'beat-flash';
  el.setAttribute('aria-hidden', 'true');
  let timer = 0;
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return {
    el,
    flash(accent) {
      window.clearTimeout(timer);
      if (reduced()) {
        el.classList.add('dot');
        el.style.opacity = '1';
        el.style.transform = accent ? 'scale(1.6)' : 'scale(1)';
      } else {
        el.classList.remove('dot');
        el.style.opacity = accent ? '0.25' : '0.12';
      }
      timer = window.setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = '';
      }, 90);
    },
    dispose() {
      window.clearTimeout(timer);
      el.remove();
    },
  };
}

/** Angka hitung mundur besar; `show(null)` menyembunyikan. */
export function countInOverlay(): { el: HTMLElement; show(n: number | null): void } {
  const el = document.createElement('div');
  el.className = 'count-in';
  el.setAttribute('aria-hidden', 'true');
  el.hidden = true;
  return {
    el,
    show(n) {
      el.hidden = n === null;
      el.textContent = n === null ? '' : String(n);
    },
  };
}
