/** Alamat aplikasi sejak 2026-12-02: domain sendiri. */
export const HOME_URL = 'https://genjreng.nekomade.com/';
/** Alamat lama (GitHub Pages tanpa domain). */
export const OLD_HOST = 'hamdaniasril.github.io';

export interface MovedLocation {
  hostname: string;
  hash: string;
  replace(url: string): void;
}

/**
 * Pindah dari alamat lama ke alamat baru. Di HP yang pernah membuka alamat lama, service worker terus menyajikan
 * versi tersimpan: pembaruannya gagal karena GitHub mengalihkan alamat lama ke domain baru. Jadi halaman itu sendiri
 * yang pindah, membawa halaman yang sedang dibuka (#/…). Hanya kalau alamat baru benar-benar bisa dibuka
 * (`probe`): sebelum domain tersambung, atau tanpa internet, tetap di sini.
 */
export async function moveToNewHome(loc: MovedLocation, probe: (url: string) => Promise<boolean>): Promise<boolean> {
  if (loc.hostname !== OLD_HOST) return false;
  if (!(await probe(`${HOME_URL}manifest.webmanifest`))) return false;
  loc.replace(HOME_URL + loc.hash);
  return true;
}

/** Cek alamat baru bisa dibuka (GitHub Pages mengizinkan dibaca dari situs lain). */
export function probeUrl(url: string): Promise<boolean> {
  return fetch(url, { cache: 'no-store' }).then(
    (r) => r.ok,
    () => false,
  );
}
