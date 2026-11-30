import type { ScreenMount } from '../app/router';
import { CHORD_LIST, COMMON } from '../copy';
import { CHORD_ORDER } from '../music/chords';
import { bigButton } from '../ui/components';
import { pageHead } from '../ui/pageHead';

export const mount: ScreenMount = (root, ctx) => {
  if (!ctx.progress.isDone('pengantar')) {
    location.replace('#/chord/pengantar');
    return () => {};
  }
  const main = document.createElement('main');
  main.className = 'screen';
  const intro = document.createElement('p');
  intro.textContent = CHORD_LIST.intro;
  const list = document.createElement('div');
  list.className = 'item-list';
  for (const name of CHORD_ORDER) {
    const done = ctx.progress.isDone(`chord:${name}`);
    const b = bigButton(`${done ? COMMON.done : COMMON.notDone} ${name}`, () => ctx.navigate(`#/chord/${name}`));
    b.classList.add('list-item');
    if (done) b.classList.add('item-done');
    b.setAttribute('aria-label', CHORD_LIST.itemAria(name, done));
    list.append(b);
  }
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'link-btn';
  again.textContent = CHORD_LIST.introAgain;
  again.addEventListener('click', () => ctx.navigate('#/chord/pengantar'));
  main.append(pageHead({ title: CHORD_LIST.title, onBack: () => ctx.navigate('#/') }), intro, list, again);
  root.replaceChildren(main);
  return () => {};
};
