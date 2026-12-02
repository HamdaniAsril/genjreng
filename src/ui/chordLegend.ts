import { CHORD_LIST } from '../copy';
import { handLegendSvg, legendMarkSvg } from '../guitar/chordCard';

/**
 * Legenda tanda gambar kunci (Belajar Chord dan halaman tiap kunci): ikon tangan yang jari-jarinya berwarna sama dengan
 * bulatan jari di senar, lalu ○ dan ✕ — digambar sama dengan di diagram. Pembaca layar
 * mendapat teks lengkapnya.
 */
export function chordLegend(o: { leftHanded?: boolean } = {}): HTMLElement {
  const legend = document.createElement('ul');
  legend.className = 'chord-legend';
  legend.setAttribute('aria-label', CHORD_LIST.legend.aria);

  const hand = document.createElement('li');
  hand.className = 'legend-hand-item';
  hand.innerHTML = handLegendSvg({ leftHanded: !!o.leftHanded });
  const handText = document.createElement('span');
  handText.className = 'sr-only';
  handText.textContent = CHORD_LIST.legend.fingers.map((name, i) => `${CHORD_LIST.legend.fingerColors[i]} ${name}`).join(', ');
  hand.append(handText);

  const marks = document.createElement('li');
  marks.className = 'legend-marks';
  const mark = (svg: string, spoken: string, meaning: string) => {
    const row = document.createElement('span');
    row.className = 'legend-mark-row';
    row.innerHTML = svg;
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = `${spoken} `;
    const t = document.createElement('span');
    t.textContent = `= ${meaning}`;
    row.append(sr, t);
    marks.append(row);
  };
  mark(legendMarkSvg('open'), CHORD_LIST.legend.openMark, CHORD_LIST.legend.open);
  mark(legendMarkSvg('mute'), CHORD_LIST.legend.muteMark, CHORD_LIST.legend.mute);

  legend.append(hand, marks);
  return legend;
}
