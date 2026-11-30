import type { ScreenMount } from '../app/router';
import { CHORD_INTRO } from '../copy';
import { bigButton } from '../ui/components';

export const mount: ScreenMount = (root, ctx) => {
  const cards = CHORD_INTRO.cards;
  let index = 0;

  const main = document.createElement('main');
  main.className = 'screen chord-intro';
  root.replaceChildren(main);

  const render = () => {
    const card = cards[index];
    const last = index === cards.length - 1;
    const step = document.createElement('p');
    step.className = 'tuner-note';
    step.textContent = CHORD_INTRO.progress(index + 1, cards.length);
    const h1 = document.createElement('h1');
    h1.textContent = card.title;
    const body = document.createElement('p');
    body.className = 'intro-body';
    body.textContent = card.body;
    const btn = bigButton(
      last ? CHORD_INTRO.finish : CHORD_INTRO.next,
      () => {
        if (!last) {
          index++;
          render();
          window.scrollTo(0, 0);
          return;
        }
        ctx.progress.markDone('pengantar');
        ctx.navigate('#/chord/Em');
      },
      'utama',
    );
    main.replaceChildren(step, h1, body, btn);
  };
  render();

  return () => {};
};
