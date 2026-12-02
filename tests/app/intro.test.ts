import { armIntro, takeIntro } from '../../src/app/intro';

describe('pembukaan hanya saat halaman dimuat', () => {
  it('dibuka di layar utama: layar utama memutar pembukaan sekali saja', () => {
    for (const hash of ['', '#', '#/']) {
      expect(armIntro(hash)).toBe(true);
      expect(takeIntro()).toBe(true);
      expect(takeIntro()).toBe(false); // kembali ke layar utama dari menu: tanpa pembukaan
    }
  });

  it('dimuat di halaman lain: layar utama nanti tanpa pembukaan', () => {
    expect(armIntro('#/chord/Em')).toBe(false);
    expect(takeIntro()).toBe(false);
  });
});
