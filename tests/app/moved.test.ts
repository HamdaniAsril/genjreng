import { HOME_URL, OLD_HOST, moveToNewHome } from '../../src/app/moved';

function fakeLoc(hostname: string, hash = '') {
  const went: string[] = [];
  return { loc: { hostname, hash, replace: (u: string) => went.push(u) }, went };
}

describe('moveToNewHome', () => {
  it('tidak melakukan apa-apa di alamat baru atau di komputer pengembang', async () => {
    const probed: string[] = [];
    for (const host of ['genjreng.nekomade.com', 'localhost']) {
      const { loc, went } = fakeLoc(host);
      expect(await moveToNewHome(loc, async (u) => (probed.push(u), true))).toBe(false);
      expect(went).toEqual([]);
    }
    expect(probed).toEqual([]);
  });

  it('tetap di alamat lama kalau alamat baru belum bisa dibuka', async () => {
    const { loc, went } = fakeLoc(OLD_HOST, '#/chord');
    expect(await moveToNewHome(loc, async () => false)).toBe(false);
    expect(went).toEqual([]);
  });

  it('pindah ke alamat baru dengan halaman yang sama', async () => {
    const { loc, went } = fakeLoc(OLD_HOST, '#/chord/A%23');
    let probed = '';
    expect(await moveToNewHome(loc, async (u) => ((probed = u), true))).toBe(true);
    expect(probed.startsWith(HOME_URL)).toBe(true);
    expect(went).toEqual([`${HOME_URL}#/chord/A%23`]);
  });

  it('alamat baru di akar domain, dengan https', () => {
    expect(HOME_URL).toBe('https://genjreng.nekomade.com/');
  });
});
