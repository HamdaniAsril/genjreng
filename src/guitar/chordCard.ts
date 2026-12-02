import { color, guitar } from '../design/tokens';
import { barres, type ChordShape } from '../music/chords';

// Diagram kunci kecil untuk kartu di grid Belajar Chord. Bahasa gambarnya sama dengan diagram 2D pelajaran
// (src/guitar/diagram2d.ts): dilihat dari mata pemain, kepala gitar di kiri, senar 6 di atas, empat fret, ○ dipetik tanpa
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
const stringY = (i: number): number => TOP + i * CARD_STRING_GAP;

export function renderChordCardSvg(c: ChordShape, o: { leftHanded: boolean }): string {
  const x = (px: number): number => (o.leftHanded ? CARD_VB_W - px : px);
  const lastX = NUT_X + CARD_FRETS_SHOWN * CARD_FRET_W;
  const top = stringY(0);
  const bottom = stringY(5);
  const ink = guitar.woodInk;
  const parts: string[] = [];

  for (let k = 1; k <= CARD_FRETS_SHOWN; k++) {
    const fx = f(x(NUT_X + k * CARD_FRET_W));
    parts.push(`<line class="fret" x1="${fx}" y1="${top - 5}" x2="${fx}" y2="${bottom + 5}" stroke="${guitar.fret}" stroke-width="2"/>`);
  }
  for (let i = 0; i < 6; i++) {
    const y = stringY(i);
    parts.push(
      `<line class="str" x1="${f(x(NUT_X))}" y1="${y}" x2="${f(x(lastX + 6))}" y2="${y}" stroke="${guitar.stringNeck}" stroke-width="${f(1.9 - i * 0.22)}"/>`,
    );
  }
  parts.push(`<line class="nut" x1="${f(x(NUT_X))}" y1="${top - 6}" x2="${f(x(NUT_X))}" y2="${bottom + 6}" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`);

  const dotX = (fret: number) => x(NUT_X + (fret - 0.5) * CARD_FRET_W);
  const label = (cx: string, y: number, finger: number) =>
    `<text x="${cx}" y="${f(y + 0.5)}" fill="${color.onAccent}" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central">${finger}</text>`;
  // Senar yang ditekan batang barre: bulatannya tetap ada (satu per senar), angkanya sekali di tengah batang.
  const inBarre = new Set<number>();
  const barreLabels: string[] = [];
  for (const b of barres(c)) {
    const cx = f(dotX(b.fret));
    for (let i = b.from; i <= b.to; i++) if (c.frets[i] === b.fret && c.fingers[i] === b.finger) inBarre.add(i);
    parts.push(
      `<rect class="barre" x="${f(dotX(b.fret) - CARD_DOT_R)}" y="${f(stringY(b.from) - CARD_DOT_R)}" width="${f(CARD_DOT_R * 2)}" height="${f(stringY(b.to) - stringY(b.from) + CARD_DOT_R * 2)}" rx="${CARD_DOT_R}" fill="${color.accentInk}"/>`,
    );
    barreLabels.push(label(cx, (stringY(b.from) + stringY(b.to)) / 2, b.finger));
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
      parts.push(
        `<g class="dot"><circle cx="${cx}" cy="${y}" r="${CARD_DOT_R}" fill="${color.accentInk}"/>` +
          (finger && !inBarre.has(i) ? label(cx, y, finger) : '') +
          `</g>`,
      );
    }
  }

  parts.push(...barreLabels);
  return `<svg class="chord-card-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_VB_W} ${CARD_VB_H}" aria-hidden="true">${parts.join('')}</svg>`;
}

/**
 * Tanda untuk legenda di atas grid, digambar sama persis dengan di diagram kartu (warna, tebal garis):
 * bulatan jari bernomor, ○ dipetik tanpa ditekan, ✕ jangan dipetik. Ukuran 20×20 px.
 */
export function legendMarkSvg(kind: 'finger' | 'open' | 'mute', finger = 1): string {
  const ink = guitar.woodInk;
  const c = 10;
  const inner =
    kind === 'finger'
      ? `<circle cx="${c}" cy="${c}" r="${CARD_DOT_R + 1.5}" fill="${color.accentInk}"/><text x="${c}" y="${c + 0.5}" fill="${color.onAccent}" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="central">${finger}</text>`
      : kind === 'open'
        ? `<circle cx="${c}" cy="${c}" r="${MARK_R + 1}" fill="none" stroke="${ink}" stroke-width="1.8"/>`
        : `<g stroke="${ink}" stroke-width="2" stroke-linecap="round"><line x1="${c - MARK_R}" y1="${c - MARK_R}" x2="${c + MARK_R}" y2="${c + MARK_R}"/><line x1="${c - MARK_R}" y1="${c + MARK_R}" x2="${c + MARK_R}" y2="${c - MARK_R}"/></g>`;
  return `<svg class="legend-mark" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${inner}</svg>`;
}
