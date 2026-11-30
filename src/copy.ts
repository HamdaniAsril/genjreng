import type { ChordName } from './music/chords';
import type { TunerReading } from './mic/tuner';
import { stringLabel, stringNo, type StrIdx } from './music/theory';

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

export const TUNER = {
  title: 'Setem Gitar',
  intro: 'Pilih senar, lalu petik terbuka (tanpa menekan fret).',
  start: 'Mulai dengarkan',
  starting: 'Membuka mikrofon…',
  listening: 'Mendengarkan…',
  stringAria: (i: StrIdx, done: boolean) => `${stringLabel(i)}${done ? ', sudah pas' : ''}`,
  denied: 'Izin mikrofon ditolak. Kamu tetap bisa menyetem dengan telinga.',
  unavailable: 'Mikrofon tidak bisa dipakai di HP ini. Kamu tetap bisa menyetem dengan telinga.',
  allDone: 'Gitarmu sudah pas. Siap belajar chord!',
  toChord: 'Belajar chord',
  earLink: 'Setem dengan telinga',
  earHelp: 'Petik senar yang sama, lalu putar pasaknya pelan-pelan sampai bunyinya sama dengan nada contoh.',
  earPlay: 'Putar nada contoh',
  earStop: 'Hentikan nada contoh',
  needleAria: 'Jarum setem',
} as const;

export function tunerHint(r: TunerReading, i: StrIdx): string {
  if (r.tuned) return `Senar ${stringNo(i)} sudah pas.`;
  switch (r.state) {
    case 'menunggu':
      return `Petik ${stringLabel(i)}.`;
    case 'pas':
      return 'Pas!';
    case 'rendah':
      return r.cents !== null && r.cents < -100
        ? 'Masih jauh di bawah. Kencangkan pelan-pelan.'
        : 'Sedikit lagi. Kencangkan sedikit.';
    case 'tinggi':
      return 'Kelewatan sedikit. Kendurkan sedikit.';
    case 'terlaluTinggi':
      return 'Nadanya sudah terlalu tinggi. Kendurkan dulu supaya senar tidak putus.';
  }
}

export const GUITAR_VIEW = {
  reset: 'Kembali ke awal',
  aria: (chord: ChordName | null) => (chord ? `Gitar, posisi jari kunci ${chord}` : 'Gitar'),
} as const;

export const DEV_GUITAR = {
  title: 'Uji gitar',
  loading: 'Memuat gitar…',
  failed: 'Gitar 3D tidak bisa dimuat di HP ini.',
  chord: 'Kunci',
  none: 'Kosong',
  preset: 'Kamera',
  presets: { neck: 'Leher', body: 'Badan' },
  strumDown: 'Genjreng ↓',
  strumUp: 'Genjreng ↑',
  leftHanded: 'Mode kidal',
} as const;
