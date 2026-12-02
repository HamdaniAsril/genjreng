import type { ChordName } from './music/chords';
import type { TunerReading } from './mic/tuner';
import { stringNo, type StrIdx } from './music/theory';

export const APP_NAME = 'Genjreng';
export const TAGLINE = 'Your First Strum';

export const HOME = {
  setem: 'Setem Gitar',
  chord: 'Belajar Chord',
  genjreng: 'Belajar Genjreng',
  settingsLabel: 'Pengaturan',
  menuLabel: 'Menu',
  /** Kartu pelajaran ke-n, urut belajar: "Langkah 1: Setem Gitar". */
  stepAria: (n: number, label: string) => `Langkah ${n}: ${label}`,
  /** Badan gitar di layar utama, untuk pembaca layar. */
  guitarAria: 'Badan gitar, kunci Em. Usap senarnya ke kiri atau kanan untuk menggenjreng.',
} as const;


export const COMMON = {
  back: 'Kembali',
  close: 'Tutup',
  done: '✓',
  notDone: '○',
} as const;

export const UPDATE = {
  available: 'Versi baru Genjreng tersedia.',
  reload: 'Muat ulang',
} as const;

export const LOAD_ERROR = {
  message: 'Gagal memuat halaman.',
  retry: 'Coba lagi',
} as const;

export const SETTINGS = {
  title: 'Pengaturan',
  leftHanded: 'Mode kidal',
  on: 'Nyala',
  off: 'Mati',
  leftHandedHint: 'Kepala gitar pindah ke kanan, untuk yang memetik dengan tangan kiri.',
  lightMode: 'Mode terang',
  lightModeHint: 'Latar krem terang, enak dilihat di tempat yang terang.',
  aboutLink: 'Tentang Genjreng',
} as const;

export const ABOUT = {
  title: 'Tentang',
  creditSound: 'Rekaman gitar nilon oleh quartertone (Freesound), lisensi Creative Commons Attribution.',
  creditArt: 'Gambar gitar, ikon, dan semua ilustrasi dibuat dengan kode oleh Genjreng.',
  creditFont: 'Huruf logo Fraunces oleh Undercase Type (Google Fonts), lisensi SIL Open Font License.',
  fontLicenseLink: 'Lisensi huruf',
  /** Salinan lisensi yang ikut dipasang bersama aplikasi (public/fonts). */
  fontLicenseUrl: './fonts/OFL-Fraunces.txt',
  sourceLink: 'Halaman sumber',
  licenseLink: 'Lisensi CC BY',
  soundSourceUrl: 'https://freesound.org/people/quartertone/packs/11573/',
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
  tuningAria: 'Jenis setem',
  autoLabel: 'Auto',
  autoAria: 'Auto: kenali senar yang dipetik',
  autoUnsure: 'Ketuk huruf senar yang kamu petik',
  tapToStart: 'Ketuk layar untuk mulai mendengarkan.',
  /** Mikrofon diminta tapi belum ada jawaban (pertanyaan izin belum muncul atau belum dijawab). */
  waitingMic: 'Menunggu izin mikrofon…',
  allowMic: 'Izinkan',
  retryMic: 'Coba lagi',
  denied: 'Izin mikrofon ditolak. Ketuk huruf untuk mendengar nadanya, lalu samakan bunyi senarmu.',
  unavailable: 'Mikrofon tidak bisa dipakai di HP ini. Ketuk huruf untuk mendengar nadanya, lalu samakan bunyi senarmu.',
  /** Browser tidak menyediakan mikrofon sama sekali: biasanya link dibuka dari dalam aplikasi chat/media sosial. */
  noMicApi: 'Browser ini tidak bisa memakai mikrofon. Buka situs ini di Safari (ketuk ••• atau ikon kompas → Buka di Safari).',
  /** Mikrofon tidak ditemukan. */
  noMic: 'Mikrofon tidak ditemukan di HP ini. Ketuk huruf untuk mendengar nadanya, lalu samakan bunyi senarmu.',
  /** Gagal dibuka karena hal lain (mis. sedang dipakai aplikasi lain). `code` = nama galat dari browser. */
  micFailed: (code?: string) =>
    `Mikrofon gagal dibuka. Tutup aplikasi lain yang memakai mikrofon (telepon, rekaman), lalu ketuk Coba lagi.${code ? ` (${code})` : ''}`,
  allDone: 'Gitarmu sudah pas!',
  needleAria: 'Jarum setem',
  /** Selisih dalam sen untuk gelembung bar setem: +12, −3, 0. */
  cents: (c: number) => {
    const n = Math.round(c);
    return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
  },
  loadingGuitar: 'Memuat gitar…',
} as const;

/** "Senar 6 (E, paling tebal)" dengan nama nada sesuai jenis setem. */
export function stringWithNote(i: StrIdx, letter: string): string {
  const extra = i === 0 ? ', paling tebal' : i === 5 ? ', paling tipis' : '';
  return `Senar ${stringNo(i)} (${letter}${extra})`;
}

/**
 * Petunjuk satu baris di bawah bar setem. Kosong selama menunggu bunyi: huruf senar yang disorot
 * dan gelembung bar sudah menunjukkan senar mana yang dipetik.
 */
export function tunerHint(r: TunerReading, i: StrIdx): string {
  if (r.tuned) return `Senar ${stringNo(i)} sudah pas`;
  switch (r.state) {
    case 'menunggu':
      return '';
    case 'pas':
      return 'Pas!';
    case 'rendah':
      return r.cents !== null && r.cents < -100 ? 'Masih jauh di bawah, kencangkan' : 'Kencangkan sedikit';
    case 'tinggi':
      return 'Kendurkan sedikit';
    case 'terlaluTinggi':
      return 'Terlalu tinggi, kendurkan dulu';
  }
}

export const GUITAR_VIEW = {
  aria: (chord: ChordName | null) => (chord ? `Gitar, posisi jari kunci ${chord}` : 'Gitar'),
  labelAria: (i: StrIdx, letter: string, done: boolean) =>
    `${stringWithNote(i, letter)}${done ? ', sudah pas' : ''}. Ketuk untuk mendengar nadanya.`,
} as const;

export const DEV_GUITAR = {
  title: 'Uji gitar',
  loading: 'Memuat gitar…',
  failed: 'Gitar tidak bisa dimuat di HP ini.',
  chord: 'Kunci',
  none: 'Kosong',
  preset: 'Kamera',
  presets: { neck: 'Leher', body: 'Badan' },
  strumDown: 'Genjreng ↓',
  strumUp: 'Genjreng ↑',
  leftHanded: 'Mode kidal',
} as const;

export const DEV_CUTE = {
  title: 'Uji gitar lucu',
  full: 'Gitar utuh (layar utama)',
  sing: 'Saat digenjreng: senar menyala (ketuk gitar di atas untuk mencoba)',
  neckA: 'Leher, kunci A (halaman kunci)',
  neckB: 'Leher, kunci B dengan barre (bingkai sampai fret 4½)',
  body: 'Badan (Belajar Genjreng)',
  head: 'Kepala tegak (Setem)',
} as const;

export const CHORD_INTRO = {
  next: 'Lanjut',
  finish: 'Selesai',
  progress: (n: number, total: number) => `${n} dari ${total}`,
  cards: [
    {
      title: 'Kenalan dengan gitar',
      body: 'Bagian yang kamu pegang di kiri disebut leher. Di ujung leher ada kepala gitar dengan pasak untuk memutar senar. Lubang besar di badan gitar tempat tangan kananmu memetik.',
    },
    {
      title: 'Cara memegang',
      body: 'Duduk tegak, badan gitar bertumpu di paha. Leher gitar mengarah sedikit ke atas. Tangan kiri menekan senar, tangan kanan memetik.',
    },
    {
      title: 'Warna jari',
      body: 'Tiap jari tangan yang menekan punya warna: telunjuk jingga, tengah emas, manis ungu, kelingking merah muda. Warna bulatan di gambar gitar menunjukkan jari mana yang menekan. Angka di atas papan adalah nomor fret.',
    },
    {
      title: 'Jari sakit itu wajar',
      body: 'Di awal, ujung jarimu akan terasa sakit. Itu hal biasa bagi semua pemula. Berlatih sebentar saja tiap hari, biasanya sakitnya hilang setelah dua minggu.',
    },
  ],
} as const;

export const CHORD_LIST = {
  /** Buku Chord: semua kunci dalam satu halaman (dibuka dari halaman kunci). */
  title: 'Buku Chord',
  introAgain: 'Lihat pengantar',
  /** Legenda di atas grid; tanda digambar sama dengan di diagram kunci. */
  legend: {
    aria: 'Arti tanda pada gambar kunci',
    fingers: ['telunjuk', 'tengah', 'manis', 'kelingking'],
    /** Warna tiap jari (urut sama), untuk pembaca layar. */
    fingerColors: ['jingga', 'emas', 'ungu', 'merah muda'],
    open: 'dipetik tanpa ditekan',
    mute: 'jangan dipetik',
    /** Nama tanda untuk pembaca layar. */
    openMark: 'Lingkaran',
    muteMark: 'Silang',
  },
  itemAria: (name: ChordName) => `Kunci ${name}`,
} as const;

export const CHORD_LESSON = {
  title: 'Belajar Chord',
  rootLabel: 'Pilih nada dasar kunci',
  kindLabel: 'Pilih variasi kunci',
  /** Nama variasi di bawah nama kunci pada slider kedua. */
  kinds: { mayor: 'mayor', minor: 'minor', '7': 'dominan', m7: 'minor 7', sus2: 'sus 2', sus4: 'sus 4' },
  /** Tautan kecil di bawah judul ke Buku Chord. */
  library: 'Buku Chord',
  libraryAria: 'Buka Buku Chord: semua kunci',
  prev: 'Kunci sebelumnya',
  next: 'Kunci berikutnya',
  listen: 'Dengarkan',
  /** Muncul kalau setelah Dengarkan diketuk, suara HP belum bisa dinyalakan. */
  noSound: 'Suara belum keluar? Matikan mode senyap, naikkan volume, lalu ketuk Dengarkan sekali lagi.',
} as const;

export const STRUM_LESSON = {
  title: 'Belajar Genjreng',
  patternLabel: 'Pola genjreng',
  /** Nama dan cara tulis tiap pola (D = turun, U = naik, tanda - memisahkan ketukan). */
  patterns: {
    turun: { name: 'Ketukan Turun', notation: 'D-D-D-D' },
    turunNaik: { name: 'Turun-Naik', notation: 'DU-DU-DU-DU' },
    pop: { name: 'Pola Pop', notation: 'D-DU-UDU' },
    folk: { name: 'Pola Folk', notation: 'D-DU-D-DU' },
    waltz: { name: 'Pola Waltz', notation: 'D-DU-DU' },
  },
  chordLabel: 'Kunci',
  comboLabel: 'Kombinasi kunci',
  /** Keterangan di bawah kartu kombinasi. */
  comboHint: 'Ketuk kunci untuk menggantinya',
  /** Nama kartu kombinasi untuk pembaca layar. */
  comboName: (i: number) => `Kombinasi ${i + 1}`,
  /** Tombol kunci di kartu kombinasi terpilih. */
  chipAria: (slot: number, name: string) => `Kunci ke-${slot + 1}: ${name}. Ketuk untuk mengganti`,
  /** Judul lembar pilih kunci. */
  sheetTitle: (slot: number, name: string) => `Ganti ${name} (kunci ke-${slot + 1})`,
  /** Contekan posisi jari yang ditempel di gitar. */
  stickerAria: (name: string) => `Posisi jari kunci ${name}`,
  tempoUnit: 'ketukan/menit',
  tempo: (bpm: number) => `${bpm} ketukan per menit`,
  slower: 'Lebih pelan',
  faster: 'Lebih cepat',
  start: 'Mulai',
  stop: 'Berhenti',
} as const;
