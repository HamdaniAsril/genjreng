import type { StrIdx } from '../music/theory';

// Mode Auto di layar setem: senar yang dipetik dikenali dari nadanya, lalu jadi target.
// Aturan proyek: kalau tidak yakin, diam. Jadi Auto hanya pindah senar kalau nadanya jelas dekat ke senar lain,
// dan nada yang tidak cocok dengan senar mana pun TIDAK dinilai terhadap target (tidak ada saran yang salah arah).

/** Frame berturut-turut (±40–50 ms per frame) sebelum pindah senar. */
export const AUTO_STABLE_FRAMES = 8;
/** Pindah ke senar lain hanya kalau nadanya paling jauh 100 sen dari senar itu (dan < 0,4 jarak ke tetangganya). */
export const AUTO_SWITCH_CENTS = 100;
const SWITCH_GAP_RATIO = 0.4;
/** Nada masih dianggap milik senar target sampai 150 sen (dan < 0,75 jarak ke tetangganya). */
export const AUTO_KEEP_CENTS = 150;
const KEEP_GAP_RATIO = 0.75;
/**
 * Nada sekitar satu oktaf DI ATAS target hampir pasti salah baca (harmonik kedua lebih kuat dari nada dasar di mic HP),
 * bukan senar lain. Satu oktaf di bawah tidak dicurigai: Drop D dan DADGAD punya senar 6 tepat satu oktaf di bawah senar 4.
 */
const OCTAVE_TOLERANCE_CENTS = 100;
/**
 * Kalau memang ada senar tepat satu oktaf di atas target (D2→D3 di Drop D, A2→A3 di DADGAD), pindah tetap boleh,
 * tapi harus terdengar jauh lebih lama (±1 detik) supaya salah baca oktaf sesaat tidak memindahkan target.
 */
export const AUTO_OCTAVE_FRAME_FACTOR = 3;

const centsBetween = (hz: number, ref: number) => 1200 * Math.log2(hz / ref);

/** Senar dengan nada terbuka terdekat ke `hz`, beserta selisihnya dalam sen. */
export function nearestString(hz: number, targetsHz: readonly number[]): { i: StrIdx; cents: number } {
  let best = { i: 0 as StrIdx, cents: Infinity };
  targetsHz.forEach((t, k) => {
    const cents = centsBetween(hz, t);
    if (Math.abs(cents) < Math.abs(best.cents)) best = { i: k as StrIdx, cents };
  });
  return best;
}

/** Jarak (sen) dari senar i ke senar lain yang nadanya paling dekat. */
export function neighbourGap(i: StrIdx, targetsHz: readonly number[]): number {
  let gap = Infinity;
  targetsHz.forEach((t, k) => {
    if (k !== i) gap = Math.min(gap, Math.abs(centsBetween(t, targetsHz[i])));
  });
  return gap;
}

const keepLimit = (i: StrIdx, t: readonly number[]) => Math.min(AUTO_KEEP_CENTS, KEEP_GAP_RATIO * neighbourGap(i, t));
const switchLimit = (i: StrIdx, t: readonly number[]) => Math.min(AUTO_SWITCH_CENTS, SWITCH_GAP_RATIO * neighbourGap(i, t));

export interface AutoResult {
  /** Senar baru yang jadi target, atau null. */
  switchTo: StrIdx | null;
  /** false = nada frame ini tidak cocok dengan target (atau belum pasti senar lain): jangan dinilai. */
  fits: boolean;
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
   * `hz` = nada frame ini (null kalau tidak jelas: diteruskan apa adanya, tidak memutus hitungan karena petikan meluruh).
   */
  push(hz: number | null, current: StrIdx, targetsHz: readonly number[]): AutoResult {
    if (hz === null) return { switchTo: null, fits: true };
    const toCurrent = centsBetween(hz, targetsHz[current]);
    if (Math.abs(toCurrent) <= keepLimit(current, targetsHz)) {
      this.reset();
      return { switchTo: null, fits: true };
    }
    const octaveUp = Math.abs(toCurrent - 1200) <= OCTAVE_TOLERANCE_CENTS;
    const best = nearestString(hz, targetsHz);
    if (best.i === current || Math.abs(best.cents) > switchLimit(best.i, targetsHz)) {
      this.reset();
      return { switchTo: null, fits: false };
    }
    const needed = octaveUp ? this.frames * AUTO_OCTAVE_FRAME_FACTOR : this.frames;
    if (best.i === this.cand) this.count++;
    else {
      this.cand = best.i;
      this.count = 1;
    }
    if (this.count < needed) return { switchTo: null, fits: false };
    this.reset();
    return { switchTo: best.i, fits: true };
  }
}
