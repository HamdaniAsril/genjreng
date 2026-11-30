import type { ScreenMount } from '../app/router';
import { APP_NAME, HOME, TAGLINE } from '../copy';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
  to?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (text !== undefined) e.textContent = text;
  if (to) e.dataset.to = to;
  return e;
}

/** Layar utama: tiga menu saja. Isi tiap menu ada di halamannya sendiri. */
export const mount: ScreenMount = (root, ctx) => {
  const main = el('main', 'screen home');

  const header = el('header', 'home-header');
  const titles = el('div', 'home-titles');
  titles.append(el('h1', '', APP_NAME), el('p', 'tagline', TAGLINE));
  const gear = el('button', 'btn icon-btn', '⚙', '#/pengaturan');
  gear.type = 'button';
  gear.setAttribute('aria-label', HOME.settingsLabel);
  header.append(titles, gear);

  const menu = el('nav', 'home-menu');
  for (const [text, to] of [
    [HOME.setem, '#/setem'],
    [HOME.chord, '#/chord'],
    [HOME.genjreng, '#/genjreng'],
  ] as const) {
    const b = el('button', 'btn btn-primary section-btn', text, to);
    b.type = 'button';
    menu.append(b);
  }

  main.append(header, menu);
  root.replaceChildren(main);

  const onClick = (e: Event) => {
    const to = (e.target as HTMLElement).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (to) ctx.navigate(to);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
};
