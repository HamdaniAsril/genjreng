import type { ScreenMount } from '../app/router';
import { CHORD_INTRO } from '../copy';
import { bigButton } from '../ui/components';
import { pageHead, pageSubtitle } from '../ui/pageHead';

export const mount: ScreenMount = (root, ctx) => {
  const cards = CHORD_INTRO.cards;
  let index = 0;

  const main = document.createElement('main');
  main.className = 'screen chord-intro';
  root.replaceChildren(main);

  const render = () => {
    const card = cards[index];
    const last = index === cards.length - 1;
    // Kembali: ke kartu sebelumnya, atau ke layar utama dari kartu pertama.
    const head = pageHead({
      title: card.title,
      below: pageSubtitle(CHORD_INTRO.progress(index + 1, cards.length)),
      onBack: () => {
        if (index === 0) return ctx.navigate('#/');
        index--;
        render();
      },
    });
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
    main.replaceChildren(head, body, btn);
  };
  render();

  return () => {};
};
