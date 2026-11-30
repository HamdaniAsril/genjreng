const MIN_RMS = 0.02;
const FLOOR_FACTOR = 3;
const FLOOR_ALPHA = 0.05;
const REATTACK = 2;
const MIN_GAP_S = 0.1;

/**
 * Pendeteksi petikan/genjrengan dari rms per frame. Petikan = rms > max(0.02, 3 × lantai derau),
 * dengan lantai derau = rata-rata bergerak rms yang tenang. Setelah satu petikan, petikan baru terhitung
 * kalau bunyi sempat tenang lagi, atau rms melonjak ≥ 2× dari titik terendahnya sejak petikan tadi
 * (senar dipetik ulang saat masih berbunyi).
 */
export class OnsetDetector {
  private floor = 0;
  private armed = true;
  private lowest = Infinity;
  private lastOnset = -Infinity;

  push(t: number, rms: number): boolean {
    const threshold = Math.max(MIN_RMS, FLOOR_FACTOR * this.floor);
    if (rms <= threshold) {
      this.floor += FLOOR_ALPHA * (rms - this.floor);
      this.armed = true;
      return false;
    }
    const fresh = this.armed || rms > REATTACK * this.lowest;
    if (!fresh || t - this.lastOnset < MIN_GAP_S) {
      this.armed = false;
      this.lowest = Math.min(this.lowest, rms);
      return false;
    }
    this.armed = false;
    this.lowest = rms;
    this.lastOnset = t;
    return true;
  }
}
