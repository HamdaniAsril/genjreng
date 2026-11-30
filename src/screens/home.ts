import type { ScreenMount } from '../app/router';
import type { ProgressKey } from '../app/storage';
import { CHORD_ORDER } from '../music/chords';
import { APP_NAME, COMMON, HOME, TAGLINE } from '../copy';

const GENJRENG_ITEMS: { key: ProgressKey; label: string; to: string }[] = [
  { key: 'genjreng:turun', label: HOME.items.turun, to: '#/genjreng/pola/turun' },
  { key: 'genjreng:pola', label: HOME.items.pola, to: '#/genjreng/pola/pola' },
  { key: 'genjreng:pindah', label: HOME.items.pindah, to: '#/genjreng/pindah' },
  { key: 'genjreng:rangkaian', label: HOME.items.rangkaian, to: '#/genjreng/rangkaian' },
];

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

export const mount: ScreenMount = (root, ctx) => {
  const main = el('main', 'screen home');

  const header = el('header', 'home-header');
  const titles = el('div', 'home-titles');
  titles.append(el('h1', '', APP_NAME), el('p', 'tagline', TAGLINE));
  const gear = el('button', 'btn icon-btn', '⚙', '#/pengaturan');
  gear.type = 'button';
  gear.setAttribute('aria-label', HOME.settingsLabel);
  header.append(titles, gear);

  const setem = el('button', 'btn btn-primary section-btn', HOME.setem, '#/setem');
  setem.type = 'button';

  const chordSection = el('section', 'section');
  const chordBtn = el('button', 'btn btn-primary section-btn', HOME.chord, '#/chord');
  chordBtn.type = 'button';
  const chips = el('div', 'chips');
  for (const name of CHORD_ORDER) {
    const done = ctx.progress.isDone(`chord:${name}`);
    const chip = el('button', 'btn chip' + (done ? ' chip-done' : ''), `${done ? COMMON.done : COMMON.notDone} ${name}`, `#/chord/${name}`);
    chip.type = 'button';
    chip.setAttribute('aria-label', HOME.chordAria(name, done));
    chips.append(chip);
  }
  chordSection.append(chordBtn, chips);

  const genjrengSection = el('section', 'section');
  genjrengSection.append(el('h2', 'section-title', HOME.genjreng));
  const list = el('div', 'item-list');
  for (const it of GENJRENG_ITEMS) {
    const done = ctx.progress.isDone(it.key);
    const b = el('button', 'btn list-item' + (done ? ' item-done' : ''), `${done ? COMMON.done : COMMON.notDone} ${it.label}`, it.to);
    b.type = 'button';
    list.append(b);
  }
  genjrengSection.append(list);

  const about = el('button', 'link-btn', HOME.aboutLink, '#/tentang');
  about.type = 'button';

  main.append(header, setem, chordSection, genjrengSection, about);
  root.replaceChildren(main);

  const onClick = (e: Event) => {
    const to = (e.target as HTMLElement).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (to) ctx.navigate(to);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
};
