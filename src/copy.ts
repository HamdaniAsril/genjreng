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
  /** Gitar di layar utama: label untuk pembaca layar (Enter/Spasi = genjreng turun, panah = turun/naik). */
  heroAria: 'Gitar dengan kunci Em. Usap senarnya untuk menggenjreng.',
  /** Ajakan di bawah gitar, berganti setelah genjrengan turun dan naik. */
  heroSteps: {
    mulai: 'Usap senarnya ke bawah.',
    sudahTurun: 'Itu bunyi kunci Em. Sekarang usap ke atas.',
    sudahNaik: 'Itu genjreng naik. Sekarang usap ke bawah.',
    selesai: 'Turun, lalu naik. Itu genjrengan pertamamu!',
  },
} as const;


export const COMMON = {
  back: 'Kembali',
  close: 'Tutup',
  done: '✓',
  notDone: '○',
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
  view: 'Tampilan gitar',
  viewOptions: { otomatis: 'Otomatis', '3d': '3D', '2d': '2D' },
  autoFellBack: 'Otomatis (sekarang 2D)',
  aboutLink: 'Tentang Genjreng',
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
  reset: 'Kembali ke awal',
  aria: (chord: ChordName | null) => (chord ? `Gitar, posisi jari kunci ${chord}` : 'Gitar'),
  labelAria: (i: StrIdx, letter: string, done: boolean) =>
    `${stringWithNote(i, letter)}${done ? ', sudah pas' : ''}. Ketuk untuk mendengar nadanya.`,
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
      title: 'Nomor jari',
      body: 'Jari tangan yang menekan diberi nomor: 1 = telunjuk, 2 = tengah, 3 = manis, 4 = kelingking. Ibu jari tidak dihitung. Nomor ini muncul di bulatan pada gambar gitar.',
    },
    {
      title: 'Jari sakit itu wajar',
      body: 'Di awal, ujung jarimu akan terasa sakit. Itu hal biasa bagi semua pemula. Berlatih sebentar saja tiap hari, biasanya sakitnya hilang setelah dua minggu.',
    },
  ],
} as const;

export const CHORD_LIST = {
  title: 'Belajar Chord',
  introAgain: 'Lihat pengantar',
  /** Legenda di atas grid; tanda digambar sama dengan di diagram kunci. */
  legend: {
    aria: 'Arti tanda pada gambar kunci',
    fingers: ['telunjuk', 'tengah', 'manis', 'kelingking'],
    open: 'dipetik tanpa ditekan',
    mute: 'jangan dipetik',
    /** Nama tanda untuk pembaca layar. */
    openMark: 'Lingkaran',
    muteMark: 'Silang',
  },
  itemAria: (name: ChordName, done: boolean) => `Kunci ${name}, ${done ? 'sudah bisa' : 'belum bisa'}`,
} as const;

export const CHORD_LESSON = {
  title: (name: ChordName) => `Kunci ${name}`,
  prev: 'Kunci sebelumnya',
  next: 'Kunci berikutnya',
  legend: 'Angka = jari: 1 telunjuk, 2 tengah, 3 manis, 4 kelingking. ✕ jangan dipetik, ○ dipetik tanpa ditekan.',
  listen: 'Dengarkan',
  /** Muncul kalau setelah Dengarkan diketuk, suara HP belum bisa dinyalakan. */
  noSound: 'Suara belum keluar? Matikan mode senyap, naikkan volume, lalu ketuk Dengarkan sekali lagi.',
  canDo: 'Saya sudah bisa',
} as const;

function joinNumbers(ns: readonly number[]): string {
  if (ns.length <= 1) return ns.join('');
  if (ns.length === 2) return `${ns[0]} dan ${ns[1]}`;
  return `${ns.slice(0, -1).join(', ')}, dan ${ns[ns.length - 1]}`;
}

export const CHORD_CHECK = {
  title: 'Cek dengan mikrofon',
  strum: 'Cek genjreng',
  perString: 'Cek per senar',
  skip: 'Lewati senar ini',
  stop: 'Selesai',
  starting: 'Membuka mikrofon…',
  listening: 'Mendengarkan… genjreng sekali',
  ready: 'Siap',
  clean: (name: ChordName) => `Bersih! Semua nada kunci ${name} terdengar.`,
  missing: 'Ada nada yang belum terdengar. Coba "Cek per senar" untuk tahu senar mana.',
  pluck: (n: number) => `Petik senar ${n} saja.`,
  offPitch: (n: number) => `Senar ${n} bunyinya belum pas. Tekan dekat kawat fret, dengan ujung jari.`,
  muffled: (n: number) => `Senar ${n} terdengar teredam. Mungkin tersentuh jari lain.`,
  allGood: 'Semua senar bunyi. Mantap!',
  someUnclear: (ns: readonly number[]) =>
    `Sudah dicoba semua. Senar ${joinNumbers(ns)} belum terdengar jelas. Boleh diulang kapan saja.`,
  denied: 'Izin mikrofon ditolak. Kamu tetap bisa berlatih dan mencentang "Saya sudah bisa" sendiri.',
  unavailable: 'Mikrofon tidak bisa dipakai di HP ini. Kamu tetap bisa berlatih dan mencentang "Saya sudah bisa" sendiri.',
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
  /** Teks di daftar pilihan pola: "Pola Pop · D-DU-UDU". */
  patternOption: (name: string, notation: string) => `${name} · ${notation}`,
  chordLabel: 'Satu kunci',
  sequenceLabel: 'Pindah kunci',
  /** Angka ketukan kecil di pojok kiri atas sel ketukan (0 → "1"). */
  beatNumber: (beat: number) => String(beat + 1),
  /** Sel tanpa pukulan (ketukan atau "dan"): tanda di tengah sel. */
  rest: '–',
  gridAria: (cells: number) => ['1', 'dan', '2', 'dan', '3', 'dan', '4', 'dan'].slice(0, cells).join(' '),
  tempo: (bpm: number) => `${bpm} ketukan per menit`,
  slower: 'Lebih pelan',
  faster: 'Lebih cepat',
  exampleOn: 'Bunyi contoh: nyala',
  exampleOff: 'Bunyi contoh: mati',
  start: 'Mulai',
  stop: 'Berhenti',
  next: (name: ChordName) => `Berikutnya: ${name}`,
} as const;
