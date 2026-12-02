import { CHORD_LIST } from '../copy';
import { legendMarkSvg } from '../guitar/chordCard';

/**
 * Legenda tanda gambar kunci (Belajar Chord dan halaman tiap kunci): bulatan jari bernomor, ○, ✕ — digambar sama
 * dengan di diagram — lalu "= telunjuk". Tanda menggantikan sisi kiri; pembaca layar mendapat teks lengkapnya.
 */
export function chordLegend(): HTMLElement {
  const legend = document.createElement('ul');
  legend.className = 'chord-legend';
  legend.setAttribute('aria-label', CHORD_LIST.legend.aria);
  const item = (mark: string, spoken: string, meaning: string) => {
    const li = document.createElement('li');
    li.innerHTML = mark;
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = `${spoken} `;
    const t = document.createElement('span');
    t.textContent = `= ${meaning}`;
    li.append(sr, t);
    legend.append(li);
  };
  CHORD_LIST.legend.fingers.forEach((name, i) => item(legendMarkSvg('finger', i + 1), String(i + 1), name));
  item(legendMarkSvg('open'), CHORD_LIST.legend.openMark, CHORD_LIST.legend.open);
  item(legendMarkSvg('mute'), CHORD_LIST.legend.muteMark, CHORD_LIST.legend.mute);
  return legend;
}
