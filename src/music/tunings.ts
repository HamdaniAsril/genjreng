import { OPEN_STRING_HZ, type StrIdx } from './theory';

// Jenis setem untuk layar setem. Nada tiap senar disimpan sebagai MIDI (urut StrIdx: senar 6 → senar 1).
// Pelajaran chord dan genjreng tetap memakai setem standar.

export type TuningId = 'standar' | 'dropD' | 'turunSetengah' | 'openG' | 'openD' | 'dadgad';

export interface Tuning {
  id: TuningId;
  name: string;
  midi: readonly [number, number, number, number, number, number];
}

export const TUNINGS: readonly Tuning[] = [
  { id: 'standar', name: 'Standar', midi: [40, 45, 50, 55, 59, 64] },
  { id: 'dropD', name: 'Drop D', midi: [38, 45, 50, 55, 59, 64] },
  { id: 'turunSetengah', name: 'Turun ½ nada', midi: [39, 44, 49, 54, 58, 63] },
  { id: 'openG', name: 'Open G', midi: [38, 43, 50, 55, 59, 62] },
  { id: 'openD', name: 'Open D', midi: [38, 45, 50, 54, 57, 62] },
  { id: 'dadgad', name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
];

export const DEFAULT_TUNING: TuningId = 'standar';

export function isTuningId(v: unknown): v is TuningId {
  return TUNINGS.some((t) => t.id === v);
}

export function tuningById(id: TuningId): Tuning {
  return TUNINGS.find((t) => t.id === id) ?? TUNINGS[0];
}

/** Nama nada tanpa oktaf. Nada hitam memakai ♭ untuk setem turun, ♯ untuk yang lain (F♯ di Open D). */
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] as const;

export function tuningLetter(t: Tuning, i: StrIdx): string {
  const names = t.id === 'turunSetengah' ? FLAT : SHARP;
  return names[t.midi[i] % 12];
}

export function tuningLetters(t: Tuning): string[] {
  return ([0, 1, 2, 3, 4, 5] as const).map((i) => tuningLetter(t, i));
}

export function tuningHz(t: Tuning, i: StrIdx): number {
  return 440 * 2 ** ((t.midi[i] - 69) / 12);
}

/** Selisih (semitone) dari senar terbuka setem standar: dipakai untuk membunyikan nada contoh lewat pluck(i, fret). */
export function tuningFretOffset(t: Tuning, i: StrIdx): number {
  return 12 * Math.log2(tuningHz(t, i) / OPEN_STRING_HZ[i]);
}
