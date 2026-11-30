import type { ScreenMount } from '../app/router';
import { CHORD_LIST, COMMON } from '../copy';
import { CHORD_ORDER } from '../music/chords';
import { bigButton } from '../ui/components';

export const mount: ScreenMount = (root, ctx) => {
  if (!ctx.progress.isDone('pengantar')) {
    location.replace('#/chord/pengantar');
    return () => {};
  }
  const main = document.createElement('main');
  main.className = 'screen';
  const h1 = document.createElement('h1');
  h1.textContent = CHORD_LIST.title;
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
  main.append(h1, intro, list, again, bigButton(COMMON.back, () => ctx.navigate('#/')));
  root.replaceChildren(main);
  return () => {};
};
