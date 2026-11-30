export type StrIdx = 0 | 1 | 2 | 3 | 4 | 5; // 0 = senar 6 (paling tebal)

export const OPEN_STRING_HZ = [82.407, 110.0, 146.832, 195.998, 246.942, 329.628] as const;

/** Nama nada senar terbuka (huruf saja), urut StrIdx 0..5. */
export const OPEN_STRING_LETTER = ['E', 'A', 'D', 'G', 'B', 'E'] as const;

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

const STRING_LABELS = [
  'Senar 6 (E, paling tebal)',
  'Senar 5 (A)',
  'Senar 4 (D)',
  'Senar 3 (G)',
  'Senar 2 (B)',
  'Senar 1 (E, paling tipis)',
] as const;

export function fretHz(i: StrIdx, fret: number): number {
  return OPEN_STRING_HZ[i] * 2 ** (fret / 12);
}

export function centsBetween(hz: number, refHz: number): number {
  return 1200 * Math.log2(hz / refHz);
}

export function midiFromHz(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

export function pitchClassOfHz(hz: number): number {
  return ((Math.round(midiFromHz(hz)) % 12) + 12) % 12;
}

export function noteName(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export function stringNo(i: StrIdx): 1 | 2 | 3 | 4 | 5 | 6 {
  return (6 - i) as 1 | 2 | 3 | 4 | 5 | 6;
}

export function stringLabel(i: StrIdx): string {
  return STRING_LABELS[i];
}
