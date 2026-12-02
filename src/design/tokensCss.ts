import { CSS_GROUPS, LIGHT_GROUPS, cssVar } from './tokens';

/**
 * Isi src/app/tokens.css, dibuat dari tokens.ts. Jangan sunting tokens.css dengan tangan:
 * ubah tokens.ts lalu jalankan `npm run tokens`.
 */
export function renderTokensCss(): string {
  const lines = [
    '/* DIBUAT OTOMATIS dari src/design/tokens.ts — jangan disunting. Ubah tokens.ts lalu jalankan `npm run tokens`. */',
    ':root {',
  ];
  for (const [group, values] of Object.entries(CSS_GROUPS)) {
    for (const [key, value] of Object.entries(values)) lines.push(`  ${cssVar(group, key)}: ${value};`);
  }
  lines.push(
    '  /* Jarak tepi halaman; atas/bawah ikut area aman iPhone (poni, garis beranda). */',
    '  --pad-top: max(24px, env(safe-area-inset-top));',
    '  --pad-bottom: max(24px, env(safe-area-inset-bottom));',
    '  color-scheme: dark;',
    '}',
    '',
    '/* Mode terang (Pengaturan → Mode terang). */',
    ':root[data-theme="light"] {',
  );
  for (const [group, values] of Object.entries(LIGHT_GROUPS)) {
    for (const [key, value] of Object.entries(values)) lines.push(`  ${cssVar(group, key)}: ${value};`);
  }
  lines.push('  color-scheme: light;', '}', '');
  return lines.join('\n');
}
