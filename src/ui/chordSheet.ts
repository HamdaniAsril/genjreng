import { COMMON } from '../copy';
import type { ChordName } from '../music/chords';

// Lembar pilih kunci: muncul dari bawah layar di atas tirai gelap, berisi kisi kunci (6 kolom). Kunci yang sekarang
// ditandai warna menu. Ketuk kunci = pilih lalu tutup; ketuk tirai, ×, atau Escape = tutup tanpa mengubah apa-apa.
// Fokus pindah ke kunci yang sekarang saat dibuka, dan kembali ke tombol pembuka saat ditutup.

export interface ChordSheetOptions {
  title: string;
  value: ChordName;
  chords: readonly ChordName[];
  onPick(chord: ChordName): void;
  /** Tempat lembar dipasang; bawaan body. Pasang di layar supaya warna menunya (--sec) ikut terpakai. */
  host?: HTMLElement;
}

export function openChordSheet(o: ChordSheetOptions): { close(): void } {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const scrim = document.createElement('div');
  scrim.className = 'sheet-scrim';

  const sheet = document.createElement('section');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'chord-sheet-title');

  const title = document.createElement('h2');
  title.className = 'sheet-title';
  title.id = 'chord-sheet-title';
  title.textContent = o.title;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'sheet-close';
  close.textContent = '×';
  close.setAttribute('aria-label', COMMON.close);
  const top = document.createElement('div');
  top.className = 'sheet-top';
  top.append(title, close);

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';
  let current: HTMLButtonElement | null = null;
  for (const n of o.chords) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn toggle';
    b.textContent = n;
    const on = n === o.value;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    if (on) current = b;
    b.addEventListener('click', () => {
      done();
      if (n !== o.value) o.onPick(n);
    });
    grid.append(b);
  }

  sheet.append(top, grid);
  scrim.append(sheet);

  let open = true;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') done();
  };
  function done() {
    if (!open) return;
    open = false;
    document.removeEventListener('keydown', onKey);
    scrim.remove();
    opener?.focus({ preventScroll: true });
  }
  close.addEventListener('click', done);
  scrim.addEventListener('click', (e) => {
    if (e.target === scrim) done();
  });
  document.addEventListener('keydown', onKey);
  (o.host ?? document.body).append(scrim);
  (current ?? close).focus({ preventScroll: true });
  return { close: done };
}
