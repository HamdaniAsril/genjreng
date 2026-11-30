import type { ScreenMount } from '../app/router';
import { COMMON, SEGERA } from '../copy';
import { bigButton } from '../ui/components';

export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen';
  const h1 = document.createElement('h1');
  h1.textContent = SEGERA.title;
  const p = document.createElement('p');
  p.textContent = SEGERA.body;
  main.append(h1, p, bigButton(COMMON.back, () => ctx.navigate('#/')));
  root.replaceChildren(main);
  return () => {};
};
