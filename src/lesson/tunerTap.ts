/**
 * Apa yang terjadi saat huruf nada di layar setem diketuk: senar itu selalu dipilih dan nadanya dibunyikan sekali.
 * Kalau mikrofon sedang mendengarkan (atau sedang dibuka), mikrofon dijeda dulu: aplikasi tidak bersuara selama
 * mikrofon aktif, supaya mikrofon tidak mendengar suara HP. Sesudah nada selesai, mikrofon menyala lagi.
 */
export function tapAction(s: { micBusy: boolean; canListen: boolean }): { pauseMic: boolean; resumeMic: boolean } {
  return { pauseMic: s.micBusy, resumeMic: s.canListen };
}
