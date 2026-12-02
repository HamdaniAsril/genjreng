import { readFileSync, writeFileSync } from 'node:fs';
import { appIconSvg, logoLockupSvg, logoMarkSvg } from '../../src/ui/logo';

test('logo mark: a clay-style pick with the guitar rosette and star, no face; ids are prefixed', () => {
  const svg = logoMarkSvg('x');
  expect(svg).toContain('viewBox="0 0 100 100"');
  expect(svg).toContain('aria-hidden="true"');
  for (const m of svg.matchAll(/id="([^"]+)"/g)) expect(m[1].startsWith('x-')).toBe(true);
  expect(svg).not.toMatch(/eye|smile|blush/i);
  expect(logoMarkSvg('a')).not.toEqual(logoMarkSvg('b'));
});

test('brand files in docs/brand are generated from the logo code; refresh with npm run icons', () => {
  const files: [string, string][] = [
    ['docs/brand/genjreng-ikon.svg', appIconSvg()],
    ['docs/brand/genjreng-logo.svg', logoLockupSvg()],
    ['docs/brand/genjreng-simbol.svg', logoMarkSvg('genjreng-simbol', true)],
  ];
  for (const [file, expected] of files) {
    if (process.env.UPDATE_ICON) writeFileSync(file, expected);
    expect(readFileSync(file, 'utf8')).toBe(expected);
  }
  expect(appIconSvg()).toContain('width="512" height="512"');
});
