import type { ScreenMount } from '../app/router';
import { CHORD_LIST } from '../copy';
import { legendMarkSvg, renderChordCardSvg } from '../guitar/chordCard';
import { CHORDS, CHORD_ORDER, chordHash } from '../music/chords';
import { iconSvg } from '../ui/icons';
import { introPopup } from '../ui/introPopup';
import { iconButton, pageHead } from '../ui/pageHead';

/** Belajar Chord: semua kunci dalam grid urut abjad (A, Am, B, Bm, …), tiap kartu dengan gambar posisi jarinya. Ketuk kartu = buka pelajarannya. */
export const mount: ScreenMount = (root, ctx) => {
  const { leftHanded } = ctx.settings.get();
  const main = document.createElement('main');
  main.className = 'screen chord-list';

  const grid = document.createElement('ul');
  grid.className = 'chord-grid';
  // Grid urut abjad supaya mudah dicari.
  for (const name of CHORD_ORDER) {
    const done = ctx.progress.isDone(`chord:${name}`);
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chord-card';
    b.classList.toggle('done', done);
    b.setAttribute('aria-label', CHORD_LIST.itemAria(name, done));
    const top = document.createElement('span');
    top.className = 'chord-card-top';
    const title = document.createElement('span');
    title.className = 'chord-card-name';
    title.textContent = name;
    top.append(title);
    if (done) {
      const check = document.createElement('span');
      check.className = 'chord-card-check';
      check.innerHTML = iconSvg('check', 16, 3);
      top.append(check);
    }
    b.append(top);
    b.insertAdjacentHTML('beforeend', renderChordCardSvg(CHORDS[name], { leftHanded }));
    b.addEventListener('click', () => ctx.navigate(chordHash(name)));
    li.append(b);
    grid.append(li);
  }

  // Legenda di atas grid: 1 = telunjuk, 2 = tengah, …, ○ dan ✕, dengan tanda yang sama seperti di gambar kunci.
  const legend = document.createElement('ul');
  legend.className = 'chord-legend';
  legend.setAttribute('aria-label', CHORD_LIST.legend.aria);
  // Tanda menggantikan sisi kiri "1 = telunjuk"; pembaca layar mendapat teks lengkapnya.
  const legendItem = (mark: string, spoken: string, meaning: string) => {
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
  CHORD_LIST.legend.fingers.forEach((name, i) => legendItem(legendMarkSvg('finger', i + 1), String(i + 1), name));
  legendItem(legendMarkSvg('open'), CHORD_LIST.legend.openMark, CHORD_LIST.legend.open);
  legendItem(legendMarkSvg('mute'), CHORD_LIST.legend.muteMark, CHORD_LIST.legend.mute);

  // Pengantar lagi: ikon ? di kanan atas, seperti sakelar Auto di layar setem.
  const again = iconButton('help', CHORD_LIST.introAgain, () => showIntro());
  main.append(pageHead({ title: CHORD_LIST.title, onBack: () => ctx.navigate('#/'), right: again }), legend, grid);
  root.replaceChildren(main);

  // Pengantar: popup di atas layar saat pertama kali dibuka, atau lewat "Lihat pengantar lagi".
  let pop: ReturnType<typeof introPopup> | null = null;
  const showIntro = () => {
    pop?.close();
    pop = introPopup(() => {
      ctx.progress.markDone('pengantar');
      pop = null;
    });
    main.append(pop.el);
  };
  if (!ctx.progress.isDone('pengantar') || takeIntroRequest()) showIntro();
  return () => pop?.close();
};

/** Diminta dari halaman lain ("Lihat pengantar lagi" di pelajaran kunci): buka popup sekali saat grid dimuat. */
let introRequested = false;
function takeIntroRequest(): boolean {
  const r = introRequested;
  introRequested = false;
  return r;
}

/** Alamat `#/chord/pengantar` (dulu halaman sendiri) → grid Belajar Chord dengan popup pengantar terbuka. */
export const mountIntro: ScreenMount = () => {
  introRequested = true;
  location.replace('#/chord');
  return () => {};
};
