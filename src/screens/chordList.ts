import type { ScreenMount } from '../app/router';
import { CHORD_LIST } from '../copy';
import { renderChordCardSvg } from '../guitar/chordCard';
import { chordLegend } from '../ui/chordLegend';
import { CHORDS, CHORD_ORDER, chordHash } from '../music/chords';
import { introPopup } from '../ui/introPopup';
import { iconButton, pageHead } from '../ui/pageHead';

/**
 * Buku Chord: semua kunci dalam grid urut abjad (A, Am, B, Bm, …), tiap kartu dengan gambar posisi jarinya. Dibuka
 * dari halaman kunci (menu Belajar Chord langsung membuka halaman kunci). Ketuk kartu = buka pelajarannya.
 */
export const mount: ScreenMount = (root, ctx) => {
  const { leftHanded } = ctx.settings.get();
  const main = document.createElement('main');
  main.className = 'screen chord-list';
  document.documentElement.classList.add('no-scroll');

  const grid = document.createElement('ul');
  grid.className = 'chord-grid';
  // Grid urut abjad supaya mudah dicari.
  for (const name of CHORD_ORDER) {
    // Semua kartu sama: tanda "sudah bisa" (hijau + centang) dihapus bersama Cek genjreng, yang dulu menandainya.
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chord-card';
    b.setAttribute('aria-label', CHORD_LIST.itemAria(name));
    const top = document.createElement('span');
    top.className = 'chord-card-top';
    const title = document.createElement('span');
    title.className = 'chord-card-name';
    title.textContent = name;
    top.append(title);
    b.append(top);
    b.insertAdjacentHTML('beforeend', renderChordCardSvg(CHORDS[name], { leftHanded, fretNumbers: true }));
    b.addEventListener('click', () => ctx.navigate(chordHash(name)));
    li.append(b);
    grid.append(li);
  }

  // Legenda di atas grid: 1 = telunjuk, 2 = tengah, …, ○ dan ✕, dengan tanda yang sama seperti di gambar kunci.
  const legend = chordLegend({ leftHanded: ctx.settings.get().leftHanded });

  // Pengantar lagi: ikon ? di kanan atas, seperti sakelar Auto di layar setem.
  const again = iconButton('help', CHORD_LIST.introAgain, () => showIntro());
  // Judul dan legenda tetap di atas; hanya grid kunci yang digulir, di wadahnya sendiri. Kartu yang lewat di bawah
  // legenda memudar perlahan (gradasi transparan pada wadah), bukan terpotong.
  const top = document.createElement('div');
  top.className = 'chord-list-top';
  top.append(pageHead({ title: CHORD_LIST.title, onBack: () => ctx.navigate(chordHash(ctx.settings.get().lastChord)), right: again }), legend);
  const scroller = document.createElement('div');
  scroller.className = 'chord-scroll';
  scroller.append(grid);
  main.append(top, scroller);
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
  if (takeIntroRequest()) showIntro();
  return () => {
    pop?.close();
    document.documentElement.classList.remove('no-scroll');
  };
};

/** Diminta dari halaman lain ("Lihat pengantar lagi" di pelajaran kunci): buka popup sekali saat grid dimuat. */
let introRequested = false;
function takeIntroRequest(): boolean {
  const r = introRequested;
  introRequested = false;
  return r;
}

/** Alamat `#/chord/pengantar` (dulu halaman sendiri) → Buku Chord dengan popup pengantar terbuka. */
export const mountIntro: ScreenMount = () => {
  introRequested = true;
  location.replace('#/buku-chord');
  return () => {};
};
