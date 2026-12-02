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
  const card = document.createElement('section');
  card.className = 'settings-card';
  const art = document.createElement('p');
  art.className = 'credit';
  art.textContent = ABOUT.creditArt;
  const fontCredit = document.createElement('p');
  fontCredit.className = 'credit';
  fontCredit.append(ABOUT.creditFont, document.createElement('br'), link(ABOUT.fontLicenseLink, ABOUT.fontLicenseUrl));
  const privacy = document.createElement('p');
  privacy.textContent = ABOUT.privacy;
  card.append(credit(ABOUT.creditSound, ABOUT.soundSourceUrl), art, fontCredit, privacy);
  main.append(pageHead({ title: ABOUT.title, onBack: () => ctx.navigate('#/pengaturan') }), card);
  root.replaceChildren(main);
  return () => {};
};
