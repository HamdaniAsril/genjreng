import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const p = JSON.parse(readFileSync('dist/precache.json', 'utf8'));

test('precache lists the app and audio (no 3D model any more)', () => {
  expect(p.version).toMatch(/^[0-9a-f]{12}$/);
  expect(p.files).toContain('index.html');
  expect(p.files.some((f: string) => f.endsWith('.glb'))).toBe(false);
  expect(p.files.filter((f: string) => f.startsWith('audio/nilon/'))).toHaveLength(27);
  expect(p.files.some((f: string) => /^assets\/.+\.js$/.test(f))).toBe(true);
  expect(p.files).not.toContain('sw.js');
  expect(p.files).not.toContain('precache.json');
});

test('precache includes manifest and icons, and every listed file exists', () => {
  for (const f of ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png']) {
    expect(p.files).toContain(f);
  }
  for (const f of p.files) expect(existsSync(`dist/${f}`)).toBe(true);
  expect(existsSync('dist/sw.js')).toBe(true);
});

test('version is a hash over sorted paths and contents', () => {
  const sorted = [...p.files].sort();
  expect(p.files).toEqual(sorted);
  const h = createHash('sha256');
  for (const f of sorted) {
    h.update(f);
    h.update('\0');
    h.update(readFileSync(`dist/${f}`));
    h.update('\0');
  }
  expect(p.version).toBe(h.digest('hex').slice(0, 12));
});

test('manifest matches the app colors and scope', () => {
  const m = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
  const css = readFileSync('src/app/tokens.css', 'utf8');
  const v = (n: string) => css.match(new RegExp(`--color-${n}:\\s*(#[0-9a-fA-F]{6})`))![1].toLowerCase();
  expect(m.background_color.toLowerCase()).toBe(v('bg'));
  // Tema putih-oranye: bilah status HP ikut putih seperti latar aplikasi.
  expect(m.theme_color.toLowerCase()).toBe(v('bg'));
  expect(readFileSync('index.html', 'utf8')).toContain(`<meta name="theme-color" content="${v('bg')}" />`);
  expect(m.start_url).toBe('./');
  expect(m.scope).toBe('./');
  expect(m.display).toBe('standalone');
});

test('sw.js is stamped with the precache version', () => {
  const sw = readFileSync('dist/sw.js', 'utf8');
  expect(sw).toContain(`'${p.version}'`);
  expect(sw).not.toContain('__VERSION__');
});

test('sw.js lets the page activate a waiting version (Muat ulang)', () => {
  const sw = readFileSync('dist/sw.js', 'utf8');
  expect(sw).toContain("event.data.type === 'SKIP_WAITING'");
  expect(sw).toContain('self.skipWaiting()');
});
