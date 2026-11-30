import { readFileSync } from 'node:fs';

const css = readFileSync('src/app/styles.css', 'utf8');
const defined = new Map<string, string>();
for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) defined.set(m[1], m[2]);

test('no CSS variable refers to itself', () => {
  for (const [name, value] of defined) expect(value, name).not.toMatch(new RegExp(`var\\(${name}[,)]`));
});

test('every var() without a fallback names a variable defined in styles.css', () => {
  const missing = [...css.matchAll(/var\((--[\w-]+)\s*\)/g)].map((m) => m[1]).filter((n) => !defined.has(n));
  expect(missing).toEqual([]);
});

test('theme: white background, orange accent, darker orange for small text on white', () => {
  expect(defined.get('--bg')).toBe('#ffffff');
  expect(defined.get('--accent')).toBe('#e8590c');
  expect(defined.get('--accent-ink')).toBe('#c2410c');
  expect(defined.get('--ok')).toMatch(/^#[0-9a-f]{6}$/);
});
