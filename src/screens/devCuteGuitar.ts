import type { ScreenMount } from '../app/router';
import { DEV_CUTE } from '../copy';
import { renderCuteGuitar, type CuteGuitarOptions } from '../guitar/cuteGuitar';
import { CHORDS } from '../music/chords';
import { pageHead } from '../ui/pageHead';

const SING_MS = 1400;

/** Rute uji, tidak ditautkan: #/uji-gitar-lucu. Semua tampilan gitar lucu 2D dalam satu halaman. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen dev-cute';
  main.append(pageHead({ title: DEV_CUTE.title, onBack: () => ctx.navigate('#/') }));

  const figure = (caption: string, opts: CuteGuitarOptions, cls = '') => {
    const fig = document.createElement('figure');
    fig.className = `cute-fig ${cls}`.trim();
    fig.innerHTML = renderCuteGuitar(opts);
    const cap = document.createElement('figcaption');
    cap.textContent = caption;
    fig.append(cap);
    main.append(fig);
    return fig;
  };

  const full = figure(DEV_CUTE.full, { view: 'full', id: 'g1' });
  let timer = 0;
  full.addEventListener('click', () => {
    full.firstElementChild!.outerHTML = renderCuteGuitar({ view: 'full', id: 'g1', glow: [0, 1, 2, 3, 4, 5] });
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      full.firstElementChild!.outerHTML = renderCuteGuitar({ view: 'full', id: 'g1' });
    }, SING_MS);
  });
  figure(DEV_CUTE.sing, { view: 'full', id: 'g2', glow: [1, 2, 3, 4, 5], chord: CHORDS.A });
  figure(DEV_CUTE.neckA, { view: 'neck', id: 'g3', chord: CHORDS.A });
  figure(DEV_CUTE.neckB, { view: 'neck', id: 'g4', chord: CHORDS.B, lastFret: 4 });
  const pair = document.createElement('div');
  pair.className = 'cute-pair';
  main.append(pair);
  const body = figure(DEV_CUTE.body, { view: 'body', id: 'g5', glow: [0, 1, 2, 3, 4, 5], chord: CHORDS.Em });
  const head = figure(DEV_CUTE.head, { view: 'head', id: 'g6', glow: [3] });
  pair.append(body, head);

  root.replaceChildren(main);
  return () => clearTimeout(timer);
};
