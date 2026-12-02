import type { ScreenMount } from '../app/router';
import type { Settings } from '../app/storage';
import { SETTINGS } from '../copy';
import { renderCuteGuitar } from '../guitar/cuteGuitar';
import { pageHead } from '../ui/pageHead';

/** Pengaturan: mode kidal (dengan gambar gitar kecil yang ikut bercermin), lalu tautan Tentang. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen settings';

  const card = document.createElement('section');
  card.className = 'settings-card';
  const row = document.createElement('div');
  row.className = 'settings-row';
  const texts = document.createElement('div');
  const leftLabel = document.createElement('h2');
  leftLabel.className = 'section-title';
  leftLabel.id = 'set-left';
  leftLabel.textContent = SETTINGS.leftHanded;
  const hint = document.createElement('p');
  hint.className = 'settings-hint';
  hint.textContent = SETTINGS.leftHandedHint;
  texts.append(leftLabel, hint);
  const leftBtn = document.createElement('button');
  leftBtn.type = 'button';
  leftBtn.className = 'auto-switch';
  leftBtn.setAttribute('role', 'switch');
  leftBtn.setAttribute('aria-labelledby', 'set-left');
  const state = document.createElement('span');
  const track = document.createElement('span');
  track.className = 'auto-switch-track';
  leftBtn.append(state, track);
  leftBtn.addEventListener('click', () => ctx.settings.set({ leftHanded: !ctx.settings.get().leftHanded }));
  row.append(texts, leftBtn);
  const preview = document.createElement('div');
  preview.className = 'settings-preview';
  card.append(row, preview);

  const render = (s: Settings) => {
    state.textContent = s.leftHanded ? SETTINGS.on : SETTINGS.off;
    leftBtn.setAttribute('aria-checked', String(s.leftHanded));
    leftBtn.classList.toggle('on', s.leftHanded);
    preview.innerHTML = renderCuteGuitar({ view: 'full', leftHanded: s.leftHanded, id: 'set' });
  };
  render(ctx.settings.get());
  const off = ctx.settings.subscribe(render);

  const about = document.createElement('button');
  about.type = 'button';
  about.className = 'link-btn';
  about.textContent = SETTINGS.aboutLink;
  about.addEventListener('click', () => ctx.navigate('#/tentang'));
  main.append(pageHead({ title: SETTINGS.title, onBack: () => ctx.navigate('#/') }), card, about);
  root.replaceChildren(main);
  return off;
};
