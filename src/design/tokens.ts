// Token desain Genjreng: satu-satunya tempat nilai desain (warna, huruf, jarak, sudut, bayangan, gerak) ditulis.
// - CSS memakai pasangannya di src/app/tokens.css (nama: --{kelompok}-{nama-kebab}); tes menjaga keduanya sama.
// - Kode kanvas, 3D, dan SVG mengimpor dari sini, tidak menulis warna sendiri.
// Aturan pemakaian: docs/design/aturan-desain.md.

/** Warna antarmuka, menurut peran (bukan menurut rupa). */
export const color = {
  /** Latar halaman. */
  bg: '#ffffff',
  /** Permukaan tenang: tombol biasa, sel, kotak muat. */
  surface: '#f4f4f5',
  /** Teks utama dan ikon. */
  ink: '#1c1c1e',
  /** Teks pendukung (kontras 5,3:1 di atas putih). */
  inkMuted: '#6b6b70',
  /** Garis tipis pemisah. */
  line: 'rgba(28, 28, 30, 0.12)',
  /** Garis yang perlu terlihat. */
  lineStrong: 'rgba(28, 28, 30, 0.22)',
  /** Grid latar panggung setem. */
  grid: 'rgba(28, 28, 30, 0.06)',
  /** Aksen utama: aksi, "sedang aktif", arah setem. Teks putih di atasnya hanya untuk teks tebal ≥ 19 px (3,6:1). */
  accent: '#e8590c',
  /** Oranye tua: teks/tautan oranye dan isi oranye di bawah teks kecil (5,2:1). */
  accentInk: '#c2410c',
  /** Latar oranye pucat: tanda "sudah" di daftar. */
  accentSoft: '#fff1e6',
  onAccent: '#ffffff',
  /** Tanda "pas"/berhasil: tosca. Isi + teks putih tebal besar (3,7:1). */
  ok: '#0d9488',
  /** Teks tosca di atas putih (5,5:1). */
  okInk: '#0f766e',
  onOk: '#ffffff',
  /** Tanda "ada masalah" pada senar (cek chord): ungu, jauh dari oranye dan tosca. */
  problem: '#7a1fa2',
  /** Sakelar dalam keadaan mati. */
  switchOff: '#d4d4d8',
  /** Kenop sakelar, lingkaran putih di atas warna. */
  knob: '#ffffff',
  /** Latar gelap transparan di atas halaman (hitung mundur). */
  scrim: 'rgba(0, 0, 0, 0.45)',
  /** Teks/ikon di atas latar gelap (popup, scrim). */
  onDark: '#ffffff',
  /** Tombol mengambang di atas gambar. */
  glass: 'rgba(255, 255, 255, 0.92)',
} as const;

/** Warna ilustrasi gitar (3D dan diagram 2D). Bukan warna antarmuka: jangan dipakai untuk tombol atau teks. */
export const guitar = {
  wood: '#5a3a22',
  woodInk: '#2b2118',
  fret: '#b8a98f',
  nut: '#fffaf0',
  stringWound: '#b08d57',
  stringPlain: '#d9d9d9',
  stringDiagram: '#c9b48a',
  stringNeck: '#6b5d4f',
  key: '#c9b48a',
  post: '#d9d9d9',
  dotStroke: '#9a3412',
  markInk: 'rgba(43, 33, 24, 0.85)',
  markFill: '#fffaf0',
  /** Bayangan senar, titik jari, dan pick di atas badan gitar (gitar layar utama). */
  stringShadow: 'rgba(43, 33, 24, 0.16)',
  /** Emisi material 3D saat tidak disorot; juga latar sinar senar (hitam = tidak menambah cahaya). */
  emissiveOff: '#000000',
  /** Sinar senar saat dipetik (gitar 3D): pendar oranye hangat di sekeliling, inti hampir putih di tengah senar. */
  pluckGlow: '#ff7a1a',
  pluckCore: '#fff1e0',
} as const;

export const font = {
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  /** Tanda musik ♭ ♯. */
  music: "'Times New Roman', serif",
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
  sm: '8px',
  md: '12px',
  pill: '999px',
  round: '50%',
} as const;

export const shadow = {
  /** Kenop sakelar. */
  sm: '0 1px 3px rgba(0, 0, 0, 0.25)',
  /** Benda kecil di atas permukaan (lingkaran nada, tombol di atas gambar). */
  md: '0 2px 8px rgba(0, 0, 0, 0.08)',
  /** Benda mengambang di atas halaman (popup, banner). */
  lg: '0 4px 16px rgba(0, 0, 0, 0.2)',
  /** Benda oranye yang sedang aktif. */
  accent: '0 4px 12px rgba(232, 89, 12, 0.35)',
  /** Gelembung selisih setem. */
  bubble: '0 6px 16px rgba(194, 65, 12, 0.28)',
  /** Gelembung saat pas. */
  ok: '0 6px 16px rgba(13, 148, 136, 0.3)',
} as const;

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
} as const;

/** Durasi token dalam milidetik, untuk pewaktu di kode: ms(duration.vibrate) → 800. */
export function ms(d: string): number {
  return Math.round(parseFloat(d) * (d.endsWith('ms') ? 1 : 1000));
}

/** Ukuran sentuh dan lapisan. */
export const size = {
  /** Bidang sentuh minimum. */
  tap: '48px',
} as const;

export const zIndex = {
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

/** Nama variabel CSS untuk sebuah token: cssVar('color', 'accentInk') → '--color-accent-ink'. */
export function cssVar(group: string, key: string): string {
  return `--${group}-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
}
