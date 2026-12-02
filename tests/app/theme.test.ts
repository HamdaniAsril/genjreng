import { readFileSync } from 'node:fs';
import { applyTheme } from '../../src/app/theme';
import { color, colorLight } from '../../src/design/tokens';

/** Dokumen tiruan secukupnya: <html> dengan dataset dan satu meta theme-color. */
function fakeDoc() {
  const attrs: Record<string, string> = {};
  const meta = { setAttribute: (k: string, v: string) => void (attrs[k] = v) };
  const dataset: Record<string, string | undefined> = {};
  const doc = { documentElement: { dataset }, querySelector: () => meta } as unknown as Document;
  return { doc, dataset, attrs };
}

test('light theme sets data-theme on <html> and the browser bar colour; dark removes it', () => {
  const { doc, dataset, attrs } = fakeDoc();
  applyTheme('light', doc);
  expect(dataset.theme).toBe('light');
  expect(attrs.content).toBe(colorLight.bg);
  applyTheme('dark', doc);
  expect(dataset.theme).toBeUndefined();
  expect(attrs.content).toBe(color.bg);
});

test('index.html applies the saved light theme before the page paints, with the same cream colour', () => {
  const html = readFileSync('index.html', 'utf8');
  expect(html).toContain("dataset.theme = 'light'");
  expect(html).toContain(colorLight.bg);
});
