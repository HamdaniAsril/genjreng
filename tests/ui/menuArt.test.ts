import { menuArtSvg, type MenuArt } from '../../src/ui/menuArt';

test('every home menu has its own clay-style illustration with unique gradient ids', () => {
  const kinds: MenuArt[] = ['setem', 'chord', 'genjreng', 'pengaturan'];
  const ids = new Set<string>();
  for (const k of kinds) {
    const svg = menuArtSvg(k);
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain('aria-hidden="true"');
    for (const m of svg.matchAll(/id="([^"]+)"/g)) {
      expect(ids.has(m[1])).toBe(false); // tidak bentrok antar kartu di satu halaman
      ids.add(m[1]);
    }
  }
});
