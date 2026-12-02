import { color, colorLight } from '../design/tokens';
import type { Theme } from './storage';

// Tema tampilan: gelap (bawaan) atau terang. Mode terang = atribut data-theme="light" di <html>; semua warna CSS
// berganti lewat token (src/design/tokens.ts → tokens.css). Warna bilah atas browser/HP (meta theme-color) ikut latar.
// index.html memasang atributnya sebelum halaman tergambar supaya tidak berkedip gelap dulu.

export function applyTheme(theme: Theme, doc: Document = document): void {
  const root = doc.documentElement;
  if (theme === 'light') root.dataset.theme = 'light';
  else delete root.dataset.theme;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? colorLight.bg : color.bg);
}
