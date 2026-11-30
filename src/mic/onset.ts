const MIN_RMS = 0.02;
const FLOOR_FACTOR = 3;
const FLOOR_ALPHA = 0.05;
const REARM_RATIO = 0.6;
const REATTACK = 2;
const MIN_GAP_S = 0.1;
const SETTLE_S = 0.15;
const WARMUP_S = 0.3;

/**
 * Pendeteksi petikan/genjrengan dari rms per frame. Petikan = rms > max(0.02, 3 × lantai derau),
 * dengan lantai derau = rata-rata bergerak rms yang tenang.
 *
 * Petikan berikutnya terhitung kalau bunyi sempat turun jelas di bawah ambang (0,6 × ambang), atau kalau rms
 * melonjak ≥ 2× dari titik terendahnya setelah serangan petikan tadi selesai (senar dipetik ulang saat masih
 * berbunyi). Titik terendah baru dilacak 0,15 s setelah petikan: rms dihitung atas jendela 85 ms, jadi frame
 * pertama di atas ambang sering baru menangkap sebagian serangan.
 * Selama 0,3 s pertama hanya lantai derau yang dipelajari; bunyi yang sudah ada sejak mulai tidak dihitung.
 */
export class OnsetDetector {
  private floor = 0;
  private armed = true;
  private lowest = Infinity;
  private lastOnset = -Infinity;
  private firstT: number | null = null;

  push(t: number, rms: number): boolean {
    this.firstT ??= t;
    const threshold = Math.max(MIN_RMS, FLOOR_FACTOR * this.floor);
    if (rms <= threshold) {
      this.floor += FLOOR_ALPHA * (rms - this.floor);
      if (rms <= REARM_RATIO * threshold) this.armed = true;
      return false;
    }
    if (t - this.firstT < WARMUP_S) {
      this.armed = false;
      return false;
    }
    const sinceOnset = t - this.lastOnset;
    const fresh = this.armed ? sinceOnset >= MIN_GAP_S : sinceOnset >= SETTLE_S && rms > REATTACK * this.lowest;
    if (!fresh) {
      this.armed = false;
      if (sinceOnset >= SETTLE_S) this.lowest = Math.min(this.lowest, rms);
      return false;
    }
    this.armed = false;
    this.lowest = Infinity;
    this.lastOnset = t;
    return true;
  }
}
