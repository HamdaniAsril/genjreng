import type { ScreenMount } from '../app/router';
import type { ProgressKey } from '../app/storage';
import { COMMON, STRUM_LIST } from '../copy';
import { bigButton } from '../ui/components';
import { pageHead } from '../ui/pageHead';

const ITEMS: { key: ProgressKey; label: string; to: string }[] = [
  { key: 'genjreng:turun', label: STRUM_LIST.items.turun, to: '#/genjreng/pola/turun' },
  { key: 'genjreng:pola', label: STRUM_LIST.items.pola, to: '#/genjreng/pola/pola' },
  { key: 'genjreng:pindah', label: STRUM_LIST.items.pindah, to: '#/genjreng/pindah' },
  { key: 'genjreng:rangkaian', label: STRUM_LIST.items.rangkaian, to: '#/genjreng/rangkaian' },
];

export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen';
  const list = document.createElement('div');
  list.className = 'item-list';
  for (const it of ITEMS) {
    const done = ctx.progress.isDone(it.key);
    const b = bigButton(`${done ? COMMON.done : COMMON.notDone} ${it.label}`, () => ctx.navigate(it.to));
    b.classList.add('list-item');
    if (done) b.classList.add('item-done');
    b.setAttribute('aria-label', STRUM_LIST.itemAria(it.label, done));
    list.append(b);
  }
  main.append(pageHead({ title: STRUM_LIST.title, onBack: () => ctx.navigate('#/') }), list);
  root.replaceChildren(main);
  return () => {};
};
