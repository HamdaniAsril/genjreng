import type { ChordName } from './music/chords';

export const APP_NAME = 'Genjreng';
export const TAGLINE = 'Your First Strum';

export const HOME = {
  setem: '🎵 1. Setem Gitar',
  chord: '✋ 2. Belajar Chord',
  genjreng: '🎸 3. Belajar Genjrengan',
  settingsLabel: 'Pengaturan',
  aboutLink: 'Tentang',
  chordAria: (name: ChordName, done: boolean) => `Chord ${name}, ${done ? 'sudah' : 'belum'} dipelajari`,
  items: {
    turun: 'Ketukan turun',
    pola: 'Pola turun-naik',
    pindah: 'Pindah kunci',
    rangkaian: 'Rangkaian G–D–Em–C',
  },
} as const;

export const COMMON = {
  back: 'Kembali',
  close: 'Tutup',
  done: '✓',
  notDone: '○',
} as const;

export const SEGERA = {
  title: 'Segera hadir',
  body: 'Bagian ini sedang disiapkan.',
} as const;

export const SETTINGS = {
  title: 'Pengaturan',
  leftHanded: 'Mode kidal',
  on: 'Nyala',
  off: 'Mati',
  view: 'Tampilan gitar',
  viewOptions: { otomatis: 'Otomatis', '3d': '3D', '2d': '2D' },
  autoFellBack: 'Otomatis (sekarang 2D)',
} as const;

export const ABOUT = {
  title: 'Tentang',
  creditSound: 'Rekaman gitar nilon oleh quartertone (Freesound), lisensi Creative Commons Attribution.',
  creditModel: "Model gitar 3D 'DD Acoustic Guitar' oleh piscopancer (Sketchfab), lisensi Creative Commons Attribution.",
  sourceLink: 'Halaman sumber',
  licenseLink: 'Lisensi CC BY',
  soundSourceUrl: 'https://freesound.org/people/quartertone/packs/11573/',
  modelSourceUrl: 'https://sketchfab.com/3d-models/dd-acoustic-guitar-4eeb8f55c0de4521af948a343094baa4',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  privacy: 'Genjreng tidak mengumpulkan data apa pun. Kemajuanmu hanya tersimpan di HP ini.',
} as const;

export const SILENT_HINT = 'Tidak ada suara? Matikan mode senyap (tombol di samping iPhone) dan naikkan volume.';

export const DEV_SOUND = {
  title: 'Uji suara',
  strum: (name: string) => `Genjreng ${name}`,
  arpeggio: 'Petik satu-satu',
  loading: (done: number, total: number) => `Memuat rekaman ${done} dari ${total}…`,
  ready: 'Rekaman nilon siap.',
  failed: 'Rekaman tidak termuat, memakai bunyi cadangan.',
  metronomeStart: 'Mulai metronom',
  metronomeStop: 'Hentikan metronom',
  tempo: (bpm: number) => `Tempo ${bpm}`,
} as const;
