// Token desain Genjreng: satu-satunya tempat nilai desain (warna, huruf, jarak, sudut, bayangan, gerak) ditulis.
// - CSS memakai pasangannya di src/app/tokens.css (nama: --{kelompok}-{nama-kebab}); tes menjaga keduanya sama.
// - Kode kanvas dan SVG mengimpor dari sini, tidak menulis warna sendiri.
// Aturan pemakaian: docs/design/aturan-desain.md.

/**
 * Warna antarmuka, menurut peran (bukan menurut rupa). Revamp 2026-12-03: penuh warna, keluarga ungu – jingga – emas.
 * Percobaan tema GELAP (permintaan user "coba warna gelap"): latar ungu sangat tua, kartu sedikit lebih terang, tinta
 * terang. Versi krem: bg #fdf8f3, surface #f6eee6, raised #ffffff, ink #33243a (lihat git).
 * Tiap menu punya warnanya sendiri: Setem = ungu (violet), Chord = jingga (accent), Genjreng = emas (gold).
 * Hijau hanya untuk "pas".
 */
export const color = {
  /** Latar halaman: ungu sangat tua. */
  bg: '#1c1521',
  /** Permukaan di dalam kartu: tombol bulat kecil (tempo), sel. */
  surface: '#33283c',
  /** Kartu dan tombol di atas latar. */
  raised: '#261d2d',
  /** Teks utama dan ikon: putih keunguan. */
  ink: '#f6eff8',
  /** Teks pendukung. */
  inkMuted: '#b4a8bb',
  /** Garis tipis pemisah. */
  line: 'rgba(246, 239, 248, 0.12)',
  /** Garis yang perlu terlihat. */
  lineStrong: 'rgba(246, 239, 248, 0.28)',
  /** Grid latar panggung setem. */
  grid: 'rgba(183, 170, 246, 0.1)',
  /** Jingga: aksi utama dan warna menu Chord. Teks putih di atasnya hanya teks tebal besar (3,2:1). */
  accent: '#e8692f',
  /** Jingga muda untuk teks/tautan jingga di atas latar gelap. */
  accentInk: '#ff9e6b',
  /** Latar jingga redup. */
  accentSoft: '#3a2320',
  onAccent: '#ffffff',
  /** Ungu: warna menu Setem. Teks putih di atasnya (4,7:1). */
  violet: '#7562d2',
  violetInk: '#b7aaf6',
  violetSoft: '#2b2446',
  onViolet: '#ffffff',
  /** Emas madu: warna menu Genjreng. Teks di atasnya memakai tinta gelap. */
  gold: '#eda62a',
  goldInk: '#f4c25c',
  goldSoft: '#33281a',
  onGold: '#33243a',
  /** Tanda "pas"/berhasil: hijau daun. Isi + teks putih tebal (3,5:1). */
  ok: '#2e9b62',
  /** Teks hijau di atas latar gelap. */
  okInk: '#6fd39c',
  okSoft: '#1b3226',
  onOk: '#ffffff',
  /** Tanda "ada masalah" pada senar: merah muda magenta. */
  problem: '#ee7fbf',
  /** Warna tiap jari (sama di diagram, gitar, dan legenda): 1 telunjuk, 2 tengah, 3 manis, 4 kelingking. */
  finger1: '#e0602a',
  finger2: '#eaa92c',
  finger3: '#7562d2',
  finger4: '#b84f86',
  /** Sakelar dalam keadaan mati. */
  switchOff: '#4a3d53',
  /** Kenop sakelar, lingkaran putih di atas warna. */
  knob: '#ffffff',
  /** Latar gelap transparan di atas halaman (hitung mundur). */
  scrim: 'rgba(8, 5, 12, 0.65)',
  /** Teks/ikon di atas tirai gelap (hitung mundur). */
  onDark: '#ffffff',
  /** Tombol mengambang di atas gambar. */
  glass: 'rgba(38, 29, 45, 0.92)',
} as const;

/**
 * Mode terang (Pengaturan → Mode terang): krem hangat dengan tinta ungu tua, keluarga warna yang sama. Menimpa `color`
 * di bawah `:root[data-theme="light"]`. Warna isi menu (accent, violet, gold, ok) dan warna jari sama di kedua mode;
 * yang berubah latar, permukaan, tinta, garis, dan warna teks berwarna (*Ink) yang harus terbaca di atas krem.
 */
export const colorLight: Record<keyof typeof color, string> = {
  bg: '#fdf8f3',
  surface: '#f3ebe3',
  raised: '#ffffff',
  ink: '#33243a',
  inkMuted: '#6b5e72',
  line: 'rgba(51, 36, 58, 0.1)',
  lineStrong: 'rgba(51, 36, 58, 0.24)',
  grid: 'rgba(117, 98, 210, 0.09)',
  accent: '#e8692f',
  accentInk: '#b8471a',
  accentSoft: '#fde7da',
  onAccent: '#ffffff',
  violet: '#7562d2',
  violetInk: '#5643b8',
  violetSoft: '#ece8fb',
  onViolet: '#ffffff',
  gold: '#eda62a',
  goldInk: '#8a5a0c',
  goldSoft: '#fbf0d8',
  onGold: '#33243a',
  ok: '#2e9b62',
  okInk: '#1d7246',
  okSoft: '#e0f2e7',
  onOk: '#ffffff',
  problem: '#b42f72',
  finger1: '#e0602a',
  finger2: '#eaa92c',
  finger3: '#7562d2',
  finger4: '#b84f86',
  switchOff: '#d8ced9',
  knob: '#ffffff',
  scrim: 'rgba(28, 21, 33, 0.55)',
  onDark: '#ffffff',
  glass: 'rgba(255, 255, 255, 0.92)',
};

/**
 * Warna ilustrasi gitar (bukan warna antarmuka: jangan untuk tombol atau teks). Gitar lucu 2D
 * (src/guitar/cuteGuitar.ts, juga gitar layar utama dan diagram kartu): gaya tanah liat lembut, keluarga ungu–jingga–emas, tinta ungu gelap.
 * Badan jingga madu, papan fret ungu tua, kepala ungu, logam emas-krem.
 */
export const cute = {
  ink: '#3a2a40',
  bodyLight: '#fde0b4',
  body: '#f4a964',
  bodyEdge: '#e0824a',
  bodySide: '#c4673d',
  binding: '#fff4e2',
  rosette: '#9d8ae0',
  rosetteDot: '#f6c95f',
  /** Lubang suara (gelap, sedikit lebih terang di tengah). */
  hole: '#3a2a40',
  holeInner: '#6a4560',
  sparkle: '#ffffff',
  /** Papan fret ungu tua (lebih gelap dari kepala) supaya bulatan jari berwarna kontras di atasnya. */
  fretboard: '#41327a',
  fretboardLight: '#574797',
  neckSide: '#2a2052',
  head: '#8e7bdc',
  headLight: '#b9abf2',
  headSide: '#6150b5',
  fret: '#f7dfab',
  /** Diagram kecil di kartu Belajar Chord: papan krem terang dengan fret, senar, dan nut yang lebih gelap. */
  cardBoard: '#fbf0dc',
  cardBoardEdge: '#ead7b6',
  cardFret: '#c8ad86',
  cardStringWound: '#b08a4e',
  cardStringPlain: '#9b91a3',
  cardNut: '#41327a',
  /** Bintang: lambang di kepala dan penanda fret. */
  marker: '#f6c95f',
  nut: '#fff6e6',
  peg: '#f2be4e',
  pegLight: '#fde9b5',
  pegShade: '#c98f25',
  stringWound: '#f3d197',
  stringPlain: '#fffaf2',
  stringShadow: 'rgba(58, 42, 64, 0.25)',
  bridge: '#4a3352',
  pin: '#fff6e6',
  glow: '#ff9a4d',
  /** Inti senar yang menyala (hampir putih). */
  glowCore: '#fff1e0',
  ground: 'rgba(58, 42, 64, 0.16)',
  finger1: '#e0602a',
  finger2: '#eaa92c',
  finger3: '#7562d2',
  finger4: '#b84f86',
} as const;

export const font = {
  /** Huruf membulat bawaan sistem (SF Pro Rounded di iPhone/Mac), tanpa unduhan; cadangan huruf sistem biasa. */
  sans: "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  /** Tanda musik ♭ ♯. */
  music: "'Times New Roman', serif",
  /**
   * Tulisan logo (nama aplikasi + tagline): Fraunces, serif retro yang sedikit bergelombang (Google Fonts, pilihan user
   * 2026-12-03). Berkasnya disimpan di aplikasi (src/app/fonts, @font-face di styles.css) supaya sama di semua HP dan
   * jalan tanpa internet; lisensi SIL OFL ikut dipasang (public/fonts/OFL-Fraunces.txt).
   */
  logo: "Fraunces, 'American Typewriter', Georgia, serif",
} as const;

/** Skala ukuran huruf. 1rem = 16 px. */
export const fontSize = {
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  md: '1.125rem',
  lg: '1.25rem',
  xl: '1.375rem',
  '2xl': '1.5rem',
  '3xl': '2rem',
  '4xl': '3rem',
  display: '12rem',
} as const;

export const fontWeight = {
  light: '300',
  regular: '400',
  semibold: '600',
  bold: '700',
  /** Nama aplikasi di logo (Fraunces paling tebal). */
  black: '900',
} as const;

/** Skala jarak (kelipatan 4 px). */
export const space = {
  '1': '4px',
  '2': '8px',
  '3': '12px',
  '4': '16px',
  '5': '24px',
  '6': '32px',
} as const;

export const radius = {
  sm: '10px',
  /** Tombol dan sel. */
  md: '16px',
  /** Kartu dan panel. */
  lg: '24px',
  pill: '999px',
  round: '50%',
} as const;

export const shadow = {
  /** Kenop sakelar. */
  sm: '0 1px 3px rgba(0, 0, 0, 0.4)',
  /** Benda kecil di atas permukaan (lingkaran nada, tombol pil di atas warna). */
  md: '0 3px 10px rgba(0, 0, 0, 0.35)',
  /** Benda mengambang di atas halaman (popup, banner). */
  lg: '0 12px 32px rgba(0, 0, 0, 0.55)',
  /** Kartu di atas latar: bayangan gelap lembut. */
  card: '0 1px 2px rgba(0, 0, 0, 0.3), 0 8px 24px rgba(0, 0, 0, 0.22)',
  /** Benda jingga yang sedang aktif. */
  accent: '0 6px 16px rgba(232, 105, 47, 0.35)',
  /** Benda ungu yang sedang aktif. */
  violet: '0 6px 16px rgba(117, 98, 210, 0.35)',
  /** Benda emas yang sedang aktif. */
  gold: '0 6px 16px rgba(237, 166, 42, 0.4)',
  /** Gelembung selisih setem. */
  bubble: '0 6px 16px rgba(91, 71, 184, 0.3)',
  /** Gelembung saat pas. */
  ok: '0 6px 16px rgba(46, 155, 98, 0.32)',
} as const;

/** Bayangan mode terang: lebih tipis dan berwarna tinta (di atas krem, hitam pekat terlihat kotor). */
export const shadowLight: Record<keyof typeof shadow, string> = {
  sm: '0 1px 3px rgba(51, 36, 58, 0.18)',
  md: '0 3px 10px rgba(51, 36, 58, 0.14)',
  lg: '0 12px 32px rgba(51, 36, 58, 0.2)',
  card: '0 1px 2px rgba(51, 36, 58, 0.06), 0 8px 24px rgba(51, 36, 58, 0.09)',
  accent: '0 6px 16px rgba(232, 105, 47, 0.3)',
  violet: '0 6px 16px rgba(117, 98, 210, 0.3)',
  gold: '0 6px 16px rgba(237, 166, 42, 0.35)',
  bubble: '0 6px 16px rgba(91, 71, 184, 0.25)',
  ok: '0 6px 16px rgba(46, 155, 98, 0.28)',
};

/** Lama transisi antarmuka. */
export const duration = {
  /** Tekan tombol, kedip ketukan. */
  press: '0.08s',
  /** Jarum/gelembung mengikuti nada. */
  follow: '0.12s',
  base: '0.15s',
  slow: '0.2s',
  /** Getar senar di diagram 2D (juga dipakai pewaktu di diagram2d.ts). */
  vibrate: '0.8s',
  /** Panah genjreng di diagram 2D dan denyut kunci berikutnya. */
  stroke: '0.5s',
  /** Grid panggung setem bergeser turun satu kotak (26 px): pelan, seperti aliran jejak nada. */
  drift: '2.6s',
  /** Pembukaan aplikasi: pick menggenjreng gitar dari dekat lubang suara, lalu mundur ke layar utama (src/ui/homeIntro.ts). */
  intro: '1.9s',
} as const;

/** Durasi token dalam milidetik, untuk pewaktu di kode: ms(duration.vibrate) → 800. */
export function ms(d: string): number {
  return Math.round(parseFloat(d) * (d.endsWith('ms') ? 1 : 1000));
}

/** Ukuran sentuh dan lapisan. */
export const size = {
  /** Bidang sentuh minimum. */
  tap: '48px',
  /** Jarak kiri-kanan halaman dari tepi layar (juga lebar "keluar" untuk bagian selebar layar). */
  gutter: '20px',
} as const;

export const zIndex = {
  /** Hiasan latar (pita warna di belakang kepala halaman). */
  behind: '-1',
  labels: '1',
  note: '2',
  banner: '10',
  toast: '20',
  overlay: '21',
} as const;

/** Semua kelompok yang punya pasangan di tokens.css, dengan awalan nama variabel CSS-nya. */
export const CSS_GROUPS = {
  color,
  font,
  'font-size': fontSize,
  'font-weight': fontWeight,
  space,
  radius,
  shadow,
  duration,
  size,
  z: zIndex,
} as const;

/** Kelompok yang ditimpa di mode terang (`:root[data-theme="light"]`). */
export const LIGHT_GROUPS = {
  color: colorLight,
  shadow: shadowLight,
} as const;

/** Nama variabel CSS untuk sebuah token: cssVar('color', 'accentInk') → '--color-accent-ink'. */
export function cssVar(group: string, key: string): string {
  return `--${group}-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
}
