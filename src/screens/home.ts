import type { ScreenMount } from '../app/router';
import { APP_NAME, HOME, TAGLINE } from '../copy';
import { iconSvg, type IconName } from '../ui/icons';
import { iconButton } from '../ui/pageHead';

/** Layar utama: nama aplikasi, tombol pengaturan, dan tiga menu saja. Isi tiap menu ada di halamannya sendiri. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen home';

  const header = document.createElement('header');
  header.className = 'home-header';
  const titles = document.createElement('div');
  titles.className = 'home-titles';
  const h1 = document.createElement('h1');
  h1.textContent = APP_NAME;
  const tagline = document.createElement('p');
  tagline.className = 'home-tagline';
  tagline.textContent = TAGLINE;
  titles.append(h1, tagline);
  header.append(titles, iconButton('settings', HOME.settingsLabel, () => ctx.navigate('#/pengaturan')));

  const menu = document.createElement('nav');
  menu.className = 'home-menu';
  const items: [string, IconName, string][] = [
    [HOME.setem, 'tuner', '#/setem'],
    [HOME.chord, 'chord', '#/chord'],
    [HOME.genjreng, 'strum', '#/genjreng'],
  ];
  for (const [text, icon, to] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'home-item';
    b.innerHTML = `<span class="home-item-icon">${iconSvg(icon, 26, 2)}</span><span class="home-item-text"></span><span class="home-item-go">${iconSvg('chevron', 20, 2.4)}</span>`;
    b.querySelector('.home-item-text')!.textContent = text;
    b.addEventListener('click', () => ctx.navigate(to));
    menu.append(b);
  }

  main.append(header, menu);
  root.replaceChildren(main);
  return () => {};
};
