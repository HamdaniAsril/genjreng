import { readFileSync, writeFileSync } from 'node:fs';
import { cssVar, color } from '../../src/design/tokens';
import { renderTokensCss } from '../../src/design/tokensCss';

const TOKENS_CSS = 'src/app/tokens.css';

test('tokens.css is exactly what tokens.ts generates (run `npm run tokens` after editing tokens.ts)', () => {
  const expected = renderTokensCss();
  if (process.env.UPDATE_TOKENS) writeFileSync(TOKENS_CSS, expected);
  expect(readFileSync(TOKENS_CSS, 'utf8')).toBe(expected);
});

test('cssVar names are kebab-case with the group prefix', () => {
  expect(cssVar('color', 'accentInk')).toBe('--color-accent-ink');
  expect(cssVar('font-size', '2xl')).toBe('--font-size-2xl');
});

test('tuned (ok) colour is leaf green; text colours on the page reach 4.5:1', () => {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  expect(color.ok).toBe('#2e9b62');
  for (const ink of [color.ink, color.inkMuted, color.accentInk, color.violetInk, color.goldInk, color.okInk, color.problem]) {
    expect(contrast(ink, color.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, color.surface)).toBeGreaterThanOrEqual(4.5);
  }
  // Teks di atas isi warna menu: putih di atas ungu, tinta gelap di atas emas.
  expect(contrast(color.onViolet, color.violet)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(color.onGold, color.gold)).toBeGreaterThanOrEqual(4.5);
  // Teks putih di atas isi oranye/tosca: hanya teks tebal besar (≥ 3:1).
  expect(contrast(color.onAccent, color.accent)).toBeGreaterThanOrEqual(3);
  expect(contrast(color.onOk, color.ok)).toBeGreaterThanOrEqual(3);
});

test('app icon generator uses the accent token', () => {
  const py = readFileSync('scripts/make-icons.py', 'utf8');
  const m = /ACCENT = \(0x([0-9A-Fa-f]{2}), 0x([0-9A-Fa-f]{2}), 0x([0-9A-Fa-f]{2})\)/.exec(py)!;
  expect(`#${m[1]}${m[2]}${m[3]}`.toLowerCase()).toBe(color.accent);
});
