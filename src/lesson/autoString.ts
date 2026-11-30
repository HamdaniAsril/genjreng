import type { StrIdx } from '../music/theory';

// Mode Auto di layar setem: senar yang dipetik dikenali dari nadanya, lalu jadi target.
// Supaya tidak melompat-lompat, senar baru dipilih hanya kalau nada terdekatnya sama selama beberapa frame.

/** Frame berturut-turut (±40 ms per frame) sebelum pindah senar. */
export const AUTO_STABLE_FRAMES = 5;
/** Nada yang lebih jauh dari ini ke senar terdekat diabaikan (bukan senar terbuka gitar ini). */
export const AUTO_MAX_CENTS = 450;

/** Senar dengan nada terbuka terdekat ke `hz`, beserta selisihnya dalam sen. */
export function nearestString(hz: number, targetsHz: readonly number[]): { i: StrIdx; cents: number } {
  let best = { i: 0 as StrIdx, cents: Infinity };
  targetsHz.forEach((t, k) => {
    const cents = 1200 * Math.log2(hz / t);
    if (Math.abs(cents) < Math.abs(best.cents)) best = { i: k as StrIdx, cents };
  });
  return best;
}

export class AutoStringPicker {
  private cand: StrIdx | null = null;
  private count = 0;

  constructor(private readonly frames = AUTO_STABLE_FRAMES) {}

  reset(): void {
    this.cand = null;
    this.count = 0;
  }

  /**
   * `hz` = nada frame ini (null kalau tidak jelas). Mengembalikan senar baru kalau target harus pindah, selain itu null.
   * Frame tidak jelas tidak memutus hitungan (petikan meluruh), tapi nada senar lain memulai hitungan baru.
   */
  push(hz: number | null, current: StrIdx, targetsHz: readonly number[]): StrIdx | null {
    if (hz === null) return null;
    const best = nearestString(hz, targetsHz);
    if (Math.abs(best.cents) > AUTO_MAX_CENTS || best.i === current) {
      this.reset();
      return null;
    }
    if (best.i === this.cand) this.count++;
    else {
      this.cand = best.i;
      this.count = 1;
    }
    if (this.count < this.frames) return null;
    this.reset();
    return best.i;
  }
}
