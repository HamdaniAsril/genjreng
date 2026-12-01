import type { ScreenMount } from '../app/router';
import { CHORD_LIST } from '../copy';
import { renderChordCardSvg } from '../guitar/chordCard';
import { CHORDS, CHORD_ORDER, LEARN_ORDER } from '../music/chords';
import { iconSvg } from '../ui/icons';
import { pageHead } from '../ui/pageHead';

/** Belajar Chord: semua kunci dalam grid urut abjad (A, Am, B, Bm, …), tiap kartu dengan gambar posisi jarinya. Ketuk kartu = buka pelajarannya. */
export const mount: ScreenMount = (root, ctx) => {
  if (!ctx.progress.isDone('pengantar')) {
    location.replace('#/chord/pengantar');
    return () => {};
  }
  const { leftHanded } = ctx.settings.get();
  const main = document.createElement('main');
  main.className = 'screen chord-list';
  const intro = document.createElement('p');
  intro.className = 'page-lead';
  intro.textContent = CHORD_LIST.intro;

  const grid = document.createElement('ul');
  grid.className = 'chord-grid';
  // Grid urut abjad supaya mudah dicari; kunci "berikutnya" mengikuti urutan belajar (Em dulu).
  const next = LEARN_ORDER.find((n) => !ctx.progress.isDone(`chord:${n}`));
  for (const name of CHORD_ORDER) {
    const done = ctx.progress.isDone(`chord:${name}`);
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chord-card';
    b.classList.toggle('done', done);
    b.classList.toggle('next', name === next);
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
    b.addEventListener('click', () => ctx.navigate(`#/chord/${name}`));
    li.append(b);
    grid.append(li);
  }

  const legend = document.createElement('p');
  legend.className = 'chord-legend';
  legend.textContent = CHORD_LIST.legend;

  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'link-btn';
  again.textContent = CHORD_LIST.introAgain;
  again.addEventListener('click', () => ctx.navigate('#/chord/pengantar'));
  main.append(pageHead({ title: CHORD_LIST.title, onBack: () => ctx.navigate('#/') }), intro, grid, legend, again);
  root.replaceChildren(main);
  return () => {};
};
