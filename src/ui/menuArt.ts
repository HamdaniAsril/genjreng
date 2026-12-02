import { cute } from '../design/tokens';

// Ilustrasi kartu menu layar utama, digambar kode dengan gaya yang sama dengan gitar lucu (src/guitar/cuteGuitar.ts):
// tanah liat lembut — gradasi terang ke gelap, sisi bawah lebih gelap sebagai ketebalan, kilau putih kecil di kiri
// atas, tepi krem. Tiap menu digambar dengan benda gitar tempat pelajarannya terjadi:
//   setem      → kepala gitar ungu dengan kenop emas (tempat senar disetem);
//   chord      → papan fret ungu tua dengan bulatan jari berwarna (posisi jari kunci C);
//   genjreng   → pick jingga madu dengan garis ayunan (alat menggenjreng);
//   pengaturan → kenop ampli dengan garis penunjuk dan skala (tempat mengatur).
// Semua 64 × 64 satuan. Garis ayunan dan skala kenop memakai warna tema (CSS), supaya terbaca di mode gelap dan terang.

export type MenuArt = 'setem' | 'chord' | 'genjreng' | 'pengaturan';

const SIZE = 64;

const grad = (id: string, stops: [number, string][], vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
const radial = (id: string, stops: [number, string][], cx = 0.35, cy = 0.3) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.85">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
/** Kilau kecil di kiri atas benda (ciri gaya tanah liat). */
const shine = (x: number, y: number, rx: number, ry: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${cute.sparkle}" opacity="0.55"/>`;
const star = (x: number, y: number, r: number, fill: string) => {
  const k = r * 0.32;
  return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${fill}"/>`;
};

function setem(p: string): string {
  const knobs = [16, 27, 38]
    .flatMap((y) => [
      `<ellipse cx="11" cy="${y + 1.5}" rx="6" ry="4.6" fill="${cute.pegShade}"/><ellipse cx="11" cy="${y}" rx="6" ry="4.6" fill="url(#${p}peg)"/>`,
      `<ellipse cx="53" cy="${y + 1.5}" rx="6" ry="4.6" fill="${cute.pegShade}"/><ellipse cx="53" cy="${y}" rx="6" ry="4.6" fill="url(#${p}peg)"/>`,
    ])
    .join('');
  const posts = [16, 27, 38].flatMap((y) => [[24, y], [40, y]]);
  const strings = posts
    .map(([x, y], k) => {
      const nx = 27 + (k % 2 ? 6 : 0) + Math.floor(k / 2) * 1.6 * (k % 2 ? -1 : 1);
      return `<path d="M${x} ${y}L${nx.toFixed(1)} 52" stroke="${k < 2 ? cute.stringWound : cute.stringPlain}" stroke-width="1.3" stroke-linecap="round"/>`;
    })
    .join('');
  return `<defs>${grad(`${p}head`, [[0, cute.headLight], [0.6, cute.head], [1, cute.headSide]])}${radial(`${p}peg`, [[0, cute.pegLight], [0.6, cute.peg], [1, cute.pegShade]])}</defs>
<rect x="25" y="50" width="14" height="14" fill="${cute.neckSide}"/>
${knobs}
<rect x="17" y="6" width="30" height="48" rx="13" fill="${cute.headSide}" transform="translate(0 2)"/>
<rect x="17" y="6" width="30" height="48" rx="13" fill="url(#${p}head)" stroke="${cute.binding}" stroke-width="1.6"/>
${shine(25, 12, 5, 2)}
${star(32, 11.5, 3.6, cute.marker)}
${strings}
${posts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${cute.pin}"/>`).join('')}
<rect x="24" y="50" width="16" height="3.4" rx="1.7" fill="${cute.nut}"/>`;
}

function chord(p: string): string {
  const frets = [24, 38, 52].map((x) => `<rect x="${x - 1.1}" y="15" width="2.2" height="34" rx="1.1" fill="${cute.fret}"/>`).join('');
  const strings = [0, 1, 2, 3, 4, 5]
    .map((i) => `<line x1="10" x2="58" y1="${18 + i * 5.6}" y2="${18 + i * 5.6}" stroke="${i < 3 ? cute.stringWound : cute.stringPlain}" stroke-width="${(1.5 - i * 0.14).toFixed(2)}"/>`)
    .join('');
  const dot = (x: number, y: number, c: string, n: number) =>
    `<circle cx="${x}" cy="${y + 1.2}" r="5.6" fill="${cute.ink}" opacity="0.35"/><circle cx="${x}" cy="${y}" r="5.6" fill="url(#${p}f${n})"/>`;
  return `<defs>${grad(`${p}board`, [[0, cute.fretboardLight], [0.45, cute.fretboard], [1, cute.neckSide]])}${[1, 2, 3]
    .map((n) => radial(`${p}f${n}`, [[0, cute.sparkle], [0.3, [cute.finger1, cute.finger2, cute.finger3][n - 1]], [1, [cute.finger1, cute.finger2, cute.finger3][n - 1]]]))
    .join('')}</defs>
<rect x="5" y="14" width="56" height="38" rx="9" fill="${cute.neckSide}" transform="translate(0 3)"/>
<rect x="5" y="12" width="56" height="38" rx="9" fill="url(#${p}board)" stroke="${cute.binding}" stroke-width="1.4"/>
${shine(16, 16, 6, 1.6)}
<rect x="8.5" y="14" width="3.6" height="34" rx="1.8" fill="${cute.nut}"/>
${frets}
${strings}
${dot(17, 40.4, cute.finger1, 1)}${dot(31, 29.2, cute.finger2, 2)}${dot(45, 23.6, cute.finger3, 3)}`;
}

function genjreng(p: string): string {
  // Pick (ujung ke bawah kiri), dengan dua garis ayunan di kanan atas.
  const pick = 'M30 9C40 8 50 13 50 22C50 33 40 47 31 55C28 58 25 57 23 54C16 44 10 31 12 21C14 13 21 9.5 30 9Z';
  return `<defs>${radial(`${p}pick`, [[0, cute.bodyLight], [0.55, cute.body], [1, cute.bodyEdge]], 0.35, 0.25)}</defs>
<path d="M44 8C50 10 55 14 58 20" style="stroke: var(--color-gold-ink)" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.9"/>
<path d="M48 3C55 5 61 10 63 16" style="stroke: var(--color-gold-ink)" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.55"/>
<g transform="rotate(-14 31 32)">
<path d="${pick}" fill="${cute.bodySide}" transform="translate(0 3)"/>
<path d="${pick}" fill="url(#${p}pick)" stroke="${cute.binding}" stroke-width="1.6"/>
${shine(24, 17, 6, 2.6)}
${star(31, 31, 5, cute.binding)}
</g>`;
}

function pengaturan(p: string): string {
  const ticks = Array.from({ length: 9 }, (_, k) => {
    const a = ((-135 + k * 33.75) * Math.PI) / 180;
    const r1 = 27;
    const r2 = k % 4 === 0 ? 31 : 29.6;
    const x = (r: number) => (32 + Math.sin(a) * r).toFixed(1);
    const y = (r: number) => (33 - Math.cos(a) * r).toFixed(1);
    return `<line x1="${x(r1)}" y1="${y(r1)}" x2="${x(r2)}" y2="${y(r2)}" style="stroke: var(${k <= 5 ? '--color-gold-ink' : '--color-ink-muted'})" stroke-width="2.2" stroke-linecap="round"/>`;
  }).join('');
  return `<defs>${radial(`${p}knob`, [[0, cute.headLight], [0.55, cute.head], [1, cute.headSide]])}${radial(`${p}cap`, [[0, cute.pegLight], [0.6, cute.peg], [1, cute.pegShade]])}</defs>
${ticks}
<circle cx="32" cy="36" r="21" fill="${cute.headSide}"/>
<circle cx="32" cy="33" r="21" fill="url(#${p}knob)" stroke="${cute.binding}" stroke-width="1.6"/>
${shine(24, 22, 6, 3)}
<circle cx="32" cy="33" r="9" fill="url(#${p}cap)"/>
<path d="M32 33L43 22" stroke="${cute.binding}" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="32" cy="33" r="2.6" fill="${cute.binding}"/>`;
}

const DRAW: Record<MenuArt, (prefix: string) => string> = { setem, chord, genjreng, pengaturan };

/** Ilustrasi menu sebagai teks SVG (hiasan; nama menu dibaca dari teks kartu). */
export function menuArtSvg(kind: MenuArt): string {
  return `<svg class="menu-art" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${DRAW[kind](`ma-${kind}-`)}</svg>`;
}
