/**
 * Apa yang terjadi saat huruf nada di layar setem diketuk.
 * - select: senar itu jadi target setem (tidak lagi setelah semua senar selesai).
 * - play: nada senar dibunyikan sekali. Tidak saat mikrofon aktif atau sedang dibuka (aplikasi diam
 *   supaya mikrofon tidak mendengar suara HP), dan tidak saat nada contoh berulang menyala (sudah berbunyi).
 * - micNote: beri tahu pemakai kenapa tidak ada bunyi.
 */
export function tapAction(s: { finished: boolean; earOn: boolean; micBusy: boolean }): {
  select: boolean;
  play: boolean;
  micNote: boolean;
} {
  return {
    select: !s.finished,
    play: !s.earOn && !s.micBusy,
    micNote: !s.earOn && s.micBusy,
  };
}
