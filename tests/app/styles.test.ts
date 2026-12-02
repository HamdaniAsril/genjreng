import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Penjaga aturan token desain (docs/design/aturan-desain.md).
const tokensCss = readFileSync('src/app/tokens.css', 'utf8');
const styles = readFileSync('src/app/styles.css', 'utf8');
const defined = new Set([...tokensCss.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
/** Properti khusus komponen yang diisi kode (bukan token). */
/** Warna menu yang sedang dibuka (--sec*, diisi per layar dari token warna menu). */
const COMPONENT_VARS = new Set(['--bubble-shift', '--lbl-size', '--sec', '--sec-ink', '--sec-soft', '--on-sec', '--sec-shadow', '--pk', '--vb-aspect', '--gw', '--hole-y', '--hole-at', '--fade']);
/** Isi deklarasi CSS, tanpa komentar dan tanpa data: URL. */
const decls = styles
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/url\("data:[^"]*"\)/g, 'url()');

test('every var() in styles.css names a token from tokens.css (or a known component variable)', () => {
  const used = [...decls.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  expect(used.filter((n) => !defined.has(n) && !COMPONENT_VARS.has(n))).toEqual([]);
});

test('no raw colours in styles.css: hex, rgb(), hsl() or white live only in tokens', () => {
  expect(decls.match(/#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?)\(|\bwhite\b(?!-)/g)).toBeNull();
  // "black" hanya sebagai alfa di mask-image.
  // (Nama token seperti --font-weight-black bukan warna.)
  for (const line of decls.split('\n').filter((l) => /(?<![-\w])black\b/.test(l))) expect(line).toMatch(/mask-image/);
});

test('font sizes, radii, shadows and durations come from tokens', () => {
  const values = (prop: string) => [...decls.matchAll(new RegExp(`(?:^|[;{\\s])${prop}\\s*:\\s*([^;}]+)`, 'g'))].map((m) => m[1].trim());
  for (const v of values('font-size')) expect(v, `font-size: ${v}`).toMatch(/^(var\(--font-size-[\w-]+\)|inherit|100%)$/);
  for (const v of values('font')) expect(v, `font: ${v}`).toMatch(/^(inherit|var\(--font-weight-\w+\) var\(--font-size-[\w-]+\)\/[\d.]+ var\(--font-\w+\))$/);
  for (const v of values('border-radius')) expect(v, `border-radius: ${v}`).toMatch(/^(var\(--radius-\w+\)|0)$/);
  for (const v of values('box-shadow')) expect(v, `box-shadow: ${v}`).toMatch(/^(var\(--shadow-\w+\)|var\(--sec-shadow\)|none)$/);
  for (const v of [...values('transition'), ...values('animation')]) expect(v, v).not.toMatch(/\b\d*\.?\d+m?s\b/);
});

test('no self-referencing token', () => {
  for (const m of tokensCss.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) expect(m[2], m[1]).not.toContain(`var(${m[1]})`);
});

test('TypeScript writes no colours of its own: only src/design/tokens.ts may', () => {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.ts') && p !== join('src', 'design', 'tokens.ts')) files.push(p);
    }
  };
  walk('src');
  const offenders = files.filter((p) => /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}['"`]|\brgba?\(/.test(readFileSync(p, 'utf8')));
  expect(offenders).toEqual([]);
});
