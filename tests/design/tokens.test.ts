import { readFileSync, writeFileSync } from 'node:fs';
import { cssVar, color, colorLight } from '../../src/design/tokens';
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

const lum = (hex: string) => {
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test('light mode: every text colour reads on the cream page and on cards (4.5:1); fills and finger colours match dark mode', () => {
  for (const ink of [colorLight.ink, colorLight.inkMuted, colorLight.accentInk, colorLight.violetInk, colorLight.goldInk, colorLight.okInk, colorLight.problem]) {
    expect(contrast(ink, colorLight.bg), ink).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, colorLight.surface), ink).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, colorLight.raised), ink).toBeGreaterThanOrEqual(4.5);
  }
  for (const k of ['accent', 'violet', 'gold', 'ok', 'finger1', 'finger2', 'finger3', 'finger4'] as const) expect(colorLight[k]).toBe(color[k]);
});

test('tuned (ok) colour is leaf green; text colours on the page reach 4.5:1', () => {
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

