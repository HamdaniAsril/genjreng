// Pembukaan aplikasi (src/ui/homeIntro.ts) hanya saat halaman dimuat (dibuka pertama kali atau dimuat ulang), sekali:
// tidak saat kembali ke layar utama dari layar lain. Dimuat di layar utama = pembukaan penuh (gitar dari dekat, genjreng,
// mundur ke layar utama); dimuat di halaman lain = pembukaan pendek (src/main.ts).

let pending = false;

/** Dipanggil sekali saat aplikasi dimuat, dengan alamat pertama (location.hash). True = halaman pertama layar utama. */
export function armIntro(firstHash: string): boolean {
  pending = firstHash === '' || firstHash === '#' || firstHash === '#/';
  return pending;
}

/** Layar utama bertanya sekali: putar pembukaan? Jawaban "ya" hanya sekali seumur halaman. */
export function takeIntro(): boolean {
  const p = pending;
  pending = false;
  return p;
}
