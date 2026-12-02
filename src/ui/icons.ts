// Ikon garis aplikasi (docs/design/aturan-desain.md §7): kotak 24×24, garis bulat, warna mengikuti teks (currentColor).
// Digambar sendiri, bukan dari pustaka ikon.

export const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  prev: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  /** Mulai (segitiga) dan berhenti (kotak), diisi warna teks. */
  // Segitiga dari x 7,6 sampai 18,6: titik beratnya sedikit kanan tengah, jadi terlihat pas di tengah lingkaran.
  play: '<path d="M7.6 6.1v11.8a1.1 1.1 0 0 0 1.66.95l9.1-5.9a1.1 1.1 0 0 0 0-1.9l-9.1-5.9a1.1 1.1 0 0 0-1.66.95z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>',
  /** Bantuan / pengantar: tanda tanya dalam lingkaran. */
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.4a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 4"/><circle cx="12" cy="17.4" r="0.4" fill="currentColor"/>',
  /** Pengaturan: dua penggeser. */
  settings: '<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.5"/><circle cx="10" cy="17" r="2.5"/>',
  /** Setem: garpu tala. */
  tuner: '<path d="M8 3v7a4 4 0 0 0 8 0V3"/><path d="M12 14v7"/>',
  /** Chord: potongan leher gitar dengan titik jari. */
  chord:
    '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 9h14M5 15h14M9.7 3v18M14.3 3v18"/>' +
    '<circle cx="9.7" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="14.3" cy="6" r="2" fill="currentColor" stroke="none"/>',
  /** Genjreng: panah turun dan naik. */
  strum: '<path d="M8 4v16M4 16l4 4 4-4"/><path d="M16 20V4M12 8l4-4 4 4"/>',
} as const;

export type IconName = keyof typeof ICONS;

/** SVG ikon garis. Dekoratif (aria-hidden): label ada di tombol/teks di sekitarnya. */
export function iconSvg(name: IconName, size = 24, strokeWidth = 2.4): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}
