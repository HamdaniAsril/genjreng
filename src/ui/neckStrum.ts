// Genjreng dan petik manual di gambar leher (Belajar Chord): usap jari melintasi senar = tiap senar yang dilewati
// berbunyi (genjreng), ketuk dekat satu senar = petik senar itu saja. Bagian ini hanya hitungan murni; layar yang
// memasang pointer, bunyi, dan getaran.

/**
 * Senar yang dilewati jari saat bergerak dari y0 ke y1, urut sesuai arah gerak. `ys[i]` = posisi senar i
 * (0 = senar 6, paling atas). Senar tepat di y0 tidak dihitung lagi (sudah dilewati di langkah sebelumnya).
 */
export function crossedStrings(y0: number, y1: number, ys: readonly number[]): number[] {
  if (y1 === y0) return [];
  const down = y1 > y0;
  const lo = Math.min(y0, y1);
  const hi = Math.max(y0, y1);
  const hit = ys
    .map((y, i) => ({ y, i }))
    .filter(({ y }) => (down ? y > lo && y <= hi : y >= lo && y < hi))
    .map(({ i }) => i);
  return down ? hit : hit.reverse();
}

/** Senar terdekat dari ketukan, kalau cukup dekat (paling jauh setengah jarak antarsenar); null kalau tidak ada. */
export function nearestString(y: number, ys: readonly number[]): number | null {
  if (ys.length < 2) return null;
  const gap = Math.abs(ys[1] - ys[0]);
  let best = -1;
  let bestD = Infinity;
  ys.forEach((sy, i) => {
    const d = Math.abs(y - sy);
    if (d < bestD) [best, bestD] = [i, d];
  });
  return bestD <= gap / 2 ? best : null;
}

/** Kekuatan petikan dari kecepatan jari (satuan gambar per milidetik): usapan pelan = lembut, cepat = keras. */
export function pluckVelocity(unitsPerMs: number): number {
  return Math.min(1, Math.max(0.35, 0.35 + unitsPerMs * 0.25));
}
