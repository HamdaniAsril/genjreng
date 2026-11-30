import type { ChordName } from './music/chords';
import type { TunerReading } from './mic/tuner';
import { stringNo, type StrIdx } from './music/theory';

export const APP_NAME = 'Genjreng';
export const TAGLINE = 'Your First Strum';

export const HOME = {
  setem: '🎵 1. Setem Gitar',
  chord: '✋ 2. Belajar Chord',
  genjreng: '🎸 3. Belajar Genjreng',
  settingsLabel: 'Pengaturan',
} as const;

export const STRUM_LIST = {
  title: 'Belajar Genjreng',
  items: {
    turun: 'Ketukan turun',
    pola: 'Pola turun-naik',
    pindah: 'Pindah kunci',
    rangkaian: 'Rangkaian G–D–Em–C',
  },
  itemAria: (label: string, done: boolean) => `${label}, ${done ? 'sudah selesai' : 'belum selesai'}`,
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
  backAria: 'Kembali',
  tuningAria: 'Jenis setem',
  tuningOption: (name: string, letters: readonly string[]) => `${name} (${letters.join(' ')})`,
  starting: 'Membuka mikrofon…',
  tapHelp: 'Ketuk huruf untuk mendengar nadanya.',
  tapToStart: 'Ketuk layar untuk mulai mendengarkan.',
  playing: 'Dengarkan nadanya, lalu petik senarmu.',
  denied: 'Izin mikrofon ditolak. Ketuk huruf untuk mendengar nadanya, lalu samakan bunyi senarmu.',
  unavailable: 'Mikrofon tidak bisa dipakai di HP ini. Ketuk huruf untuk mendengar nadanya, lalu samakan bunyi senarmu.',
  allDone: 'Gitarmu sudah pas!',
  againHelp: 'Ketuk huruf untuk menyetem lagi.',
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

export function tunerHint(r: TunerReading, i: StrIdx, letter: string): string {
  if (r.tuned) return `Senar ${stringNo(i)} sudah pas.`;
  switch (r.state) {
    case 'menunggu':
      return `Petik ${stringWithNote(i, letter)}.`;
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
  finish: 'Mulai belajar chord',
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
  intro: 'Mulai dari Em, lalu lanjut satu per satu.',
  introAgain: 'Lihat pengantar lagi',
  itemAria: (name: ChordName, done: boolean) => `Kunci ${name}, ${done ? 'sudah bisa' : 'belum bisa'}`,
} as const;

export const CHORD_LESSON = {
  title: (name: ChordName) => `Kunci ${name}`,
  prev: 'Kunci sebelumnya',
  next: 'Kunci berikutnya',
  legend: 'Angka = jari: 1 telunjuk, 2 tengah, 3 manis, 4 kelingking. ✕ jangan dipetik, ○ dipetik tanpa ditekan.',
  listen: 'Dengarkan',
  canDo: 'Saya sudah bisa',
  introAgain: 'Lihat pengantar lagi',
  allChords: 'Semua kunci',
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
  title: { turun: 'Ketukan turun', pola: 'Pola turun-naik', pindah: 'Pindah kunci', rangkaian: 'Rangkaian G–D–Em–C' },
  pairLabel: 'Pasangan kunci',
  patternLabel: 'Pola ketukan',
  chordLabel: 'Kunci',
  beatLabels: ['1', 'dan', '2', 'dan', '3', 'dan', '4', 'dan'],
  gridAria: '1 dan 2 dan 3 dan 4 dan',
  tempo: (bpm: number) => `${bpm} ketukan per menit`,
  slower: 'Lebih pelan',
  faster: 'Lebih cepat',
  exampleOn: 'Bunyi contoh: nyala',
  exampleOff: 'Bunyi contoh: mati',
  start: 'Mulai',
  stop: 'Berhenti',
  next: (name: ChordName) => `Berikutnya: ${name}`,
} as const;
