import type { ScreenMount } from '../app/router';
import { ABOUT } from '../copy';
import { pageHead } from '../ui/pageHead';

function link(text: string, href: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

function credit(text: string, source: string): HTMLElement {
  const p = document.createElement('p');
  p.className = 'credit';
  p.append(text, document.createElement('br'), link(ABOUT.sourceLink, source), ' · ', link(ABOUT.licenseLink, ABOUT.licenseUrl));
  return p;
}

export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen about';
  const privacy = document.createElement('p');
  privacy.textContent = ABOUT.privacy;
  main.append(
    pageHead({ title: ABOUT.title, onBack: () => ctx.navigate('#/pengaturan') }),
    credit(ABOUT.creditSound, ABOUT.soundSourceUrl),
    credit(ABOUT.creditModel, ABOUT.modelSourceUrl),
    privacy,
  );
  root.replaceChildren(main);
  return () => {};
};
