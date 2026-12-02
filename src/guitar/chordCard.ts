import { color, cute } from '../design/tokens';
import { barres, type ChordShape } from '../music/chords';
import { HAND_PATH, HAND_TIP_PATHS, HAND_TRACE_TRANSFORM } from './handTrace';

// Diagram kunci kecil untuk kartu di grid Belajar Chord. Bahasa gambarnya sama dengan gitar lucu di halaman kunci
// (src/guitar/cuteGuitar.ts) dengan papan krem terang (khusus kartu, permintaan user 2026-12-03), bulatan berwarna per
// jari; dilihat dari mata pemain, kepala gitar di kiri, senar 6 di atas, empat fret, ○ dipetik tanpa
// ditekan, ✕ jangan dipetik, bulatan bernomor = jari. Ukurannya dibuat untuk ±120–170 px lebar, jadi bulatan dan
// angkanya lebih besar dibanding lehernya. Telunjuk yang menekan beberapa senar di fret yang sama digambar
// sebagai satu batang (barre, misalnya F, B).

export const CARD_VB_W = 150;
export const CARD_VB_H = 104;
/** Tanda ✕/○ tepat di belakang nut (nut tebal 4,5 di x 20; celah ±2). */
const MARK_X = 11.5;
const MARK_R = 4.5;
const NUT_X = 20;
export const CARD_FRET_W = 31;
/** Empat fret, sama dengan diagram pelajaran: semua kunci ada di fret 1–4. */
export const CARD_FRETS_SHOWN = 4;
const TOP = 12;
export const CARD_STRING_GAP = 16;
export const CARD_DOT_R = 7.5;

const f = (n: number): string => String(Math.round(n * 10) / 10);
/** Warna tiap jari (sama di gitar, kartu, dan ikon tangan di legenda). */
const FINGER: Record<number, { fill: string }> = {
  1: { fill: color.finger1 },
  2: { fill: color.finger2 },
  3: { fill: color.finger3 },
  4: { fill: color.finger4 },
};
const stringY = (i: number): number => TOP + i * CARD_STRING_GAP;

/** Ruang di atas papan untuk angka fret (kalau diminta). */
const FRETNUM_SPACE = 16;

export function renderChordCardSvg(c: ChordShape, o: { leftHanded: boolean; fretNumbers?: boolean }): string {
  const x = (px: number): number => (o.leftHanded ? CARD_VB_W - px : px);
  const lastX = NUT_X + CARD_FRETS_SHOWN * CARD_FRET_W;
  const top = stringY(0);
  const bottom = stringY(5);
  /** Tinta mengikuti tema (warna teks kartu, CSS `color`), jadi ○/✕ terbaca di mode gelap maupun terang. */
  const ink = 'currentColor';
  const parts: string[] = [];

  // Papan fret krem terang membulat.
  const boardL = Math.min(x(NUT_X), x(lastX + 8));
  parts.push(`<rect class="board" x="${f(boardL)}" y="${top - 8}" width="${f(lastX + 8 - NUT_X)}" height="${bottom - top + 16}" rx="7" fill="${cute.cardBoard}" stroke="${cute.cardBoardEdge}" stroke-width="1.5"/>`);
  for (let k = 1; k <= CARD_FRETS_SHOWN; k++) {
    const fx = f(x(NUT_X + k * CARD_FRET_W));
    parts.push(`<line class="fret" x1="${fx}" y1="${top - 6}" x2="${fx}" y2="${bottom + 6}" stroke="${cute.cardFret}" stroke-width="2.2" stroke-linecap="round"/>`);
  }
  for (let i = 0; i < 6; i++) {
    const y = stringY(i);
    parts.push(
      `<line class="str" x1="${f(x(NUT_X))}" y1="${y}" x2="${f(x(lastX + 8))}" y2="${y}" stroke="${i < 3 ? cute.cardStringWound : cute.cardStringPlain}" stroke-width="${f(1.9 - i * 0.22)}"/>`,
    );
  }
  parts.push(`<line class="nut" x1="${f(x(NUT_X))}" y1="${top - 7}" x2="${f(x(NUT_X))}" y2="${bottom + 7}" stroke="${cute.cardNut}" stroke-width="5" stroke-linecap="round"/>`);

  const dotX = (fret: number) => x(NUT_X + (fret - 0.5) * CARD_FRET_W);
  // Warna bulatan = jari (tanpa angka sejak 2026-12-03; lihat ikon tangan di legenda). Senar yang ditekan batang
  // barre tetap punya bulatannya sendiri di atas batang.
  for (const b of barres(c)) {
    parts.push(
      `<rect class="barre" x="${f(dotX(b.fret) - CARD_DOT_R)}" y="${f(stringY(b.from) - CARD_DOT_R)}" width="${f(CARD_DOT_R * 2)}" height="${f(stringY(b.to) - stringY(b.from) + CARD_DOT_R * 2)}" rx="${CARD_DOT_R}" fill="${FINGER[b.finger].fill}"/>`,
    );
  }

  for (let i = 0; i < 6; i++) {
    const fret = c.frets[i];
    const y = stringY(i);
    if (fret === null) {
      const cx = x(MARK_X);
      const d = MARK_R;
      parts.push(
        `<g class="mute" stroke="${ink}" stroke-width="2" stroke-linecap="round"><line x1="${f(cx - d)}" y1="${f(y - d)}" x2="${f(cx + d)}" y2="${f(y + d)}"/><line x1="${f(cx - d)}" y1="${f(y + d)}" x2="${f(cx + d)}" y2="${f(y - d)}"/></g>`,
      );
    } else if (fret === 0) {
      parts.push(`<circle class="open" cx="${f(x(MARK_X))}" cy="${y}" r="${MARK_R}" fill="none" stroke="${ink}" stroke-width="1.8"/>`);
    } else if (fret <= CARD_FRETS_SHOWN) {
      const cx = f(dotX(fret));
      const finger = c.fingers[i];
      parts.push(`<g class="dot"><circle cx="${cx}" cy="${y}" r="${CARD_DOT_R}" fill="${finger ? FINGER[finger].fill : ink}"/></g>`);
    }
  }

  // Angka fret kecil di atas papan, di tengah tiap ruang fret (sama seperti angka di atas leher halaman kunci).
  const top0 = o.fretNumbers ? -FRETNUM_SPACE : 0;
  if (o.fretNumbers) {
    for (let k = 1; k <= CARD_FRETS_SHOWN; k++) {
      parts.push(`<text class="fretnum" x="${f(dotX(k))}" y="-1" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${k}</text>`);
    }
  }

  return `<svg class="chord-card-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top0} ${CARD_VB_W} ${CARD_VB_H - top0}" aria-hidden="true">${parts.join('')}</svg>`;
}

/** Tanda ○ (dipetik tanpa ditekan) dan ✕ (jangan dipetik) untuk legenda, digambar sama dengan di diagram kartu. 20×20 px. */
export function legendMarkSvg(kind: 'open' | 'mute'): string {
  const ink = 'currentColor';
  const c = 10;
  const inner =
    kind === 'open'
      ? `<circle cx="${c}" cy="${c}" r="${MARK_R + 1}" fill="none" stroke="${ink}" stroke-width="1.8"/>`
      : `<g stroke="${ink}" stroke-width="2" stroke-linecap="round"><line x1="${c - MARK_R}" y1="${c - MARK_R}" x2="${c + MARK_R}" y2="${c + MARK_R}"/><line x1="${c - MARK_R}" y1="${c + MARK_R}" x2="${c + MARK_R}" y2="${c - MARK_R}"/></g>`;
  return `<svg class="legend-mark" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${inner}</svg>`;
}

/**
 * Ikon tangan untuk legenda jari: tracing gambar referensi user (src/guitar/handTrace.ts) — lencana gelap berisi siluet
 * tangan putih, ujung tiap jari berwarna sama dengan bulatan jarinya: telunjuk jingga, tengah emas, manis ungu,
 * kelingking merah muda. Kidal = dicerminkan.
 */
export function handLegendSvg(o: { leftHanded: boolean; size?: number }): string {
  const tips = HAND_TIP_PATHS.map((d, k) => `<path d="${d}" fill="${FINGER[k + 1].fill}"/>`).join('');
  const hand = `<g transform="${HAND_TRACE_TRANSFORM}"><path d="${HAND_PATH}" fill="${cute.sparkle}" fill-rule="evenodd"/>${tips}</g>`;
  const body = o.leftHanded ? `<g transform="matrix(-1 0 0 1 100 0)">${hand}</g>` : hand;
  const size = o.size ?? 72;
  return `<svg class="legend-hand" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><rect width="100" height="100" rx="24" fill="${cute.ink}"/>${body}</svg>`;
}
