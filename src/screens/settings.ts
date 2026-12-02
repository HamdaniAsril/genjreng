import type { ScreenMount } from '../app/router';
import type { Settings } from '../app/storage';
import { SETTINGS } from '../copy';
import { renderCuteGuitar } from '../guitar/cuteGuitar';
import { pageHead } from '../ui/pageHead';

/** Baris setelan nyala/mati: judul + keterangan di kiri, sakelar pil (Nyala/Mati) di kanan. */
function switchRow(id: string, label: string, hint: string, onToggle: () => void) {
  const row = document.createElement('div');
  row.className = 'settings-row';
  const texts = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'section-title';
  title.id = id;
  title.textContent = label;
  const note = document.createElement('p');
  note.className = 'settings-hint';
  note.textContent = hint;
  texts.append(title, note);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'auto-switch';
  btn.setAttribute('role', 'switch');
  btn.setAttribute('aria-labelledby', id);
  const state = document.createElement('span');
  const track = document.createElement('span');
  track.className = 'auto-switch-track';
  btn.append(state, track);
  btn.addEventListener('click', onToggle);
  row.append(texts, btn);
  const render = (on: boolean) => {
    state.textContent = on ? SETTINGS.on : SETTINGS.off;
    btn.setAttribute('aria-checked', String(on));
    btn.classList.toggle('on', on);
  };
  return { row, render };
}

/** Pengaturan: mode kidal (dengan gambar gitar kecil yang ikut bercermin), mode terang, lalu tautan Tentang. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen settings';

  const left = switchRow('set-left', SETTINGS.leftHanded, SETTINGS.leftHandedHint, () =>
    ctx.settings.set({ leftHanded: !ctx.settings.get().leftHanded }),
  );
  const preview = document.createElement('div');
  preview.className = 'settings-preview';
  const leftCard = document.createElement('section');
  leftCard.className = 'settings-card';
  leftCard.append(left.row, preview);

  // Mode terang: langsung berlaku di seluruh aplikasi (src/app/theme.ts).
  const light = switchRow('set-light', SETTINGS.lightMode, SETTINGS.lightModeHint, () =>
    ctx.settings.set({ theme: ctx.settings.get().theme === 'light' ? 'dark' : 'light' }),
  );
  const lightCard = document.createElement('section');
  lightCard.className = 'settings-card';
  lightCard.append(light.row);

  const render = (s: Settings) => {
    left.render(s.leftHanded);
    light.render(s.theme === 'light');
    preview.innerHTML = renderCuteGuitar({ view: 'full', leftHanded: s.leftHanded, id: 'set' });
  };
  render(ctx.settings.get());
  const off = ctx.settings.subscribe(render);

  const about = document.createElement('button');
  about.type = 'button';
  about.className = 'link-btn';
  about.textContent = SETTINGS.aboutLink;
  about.addEventListener('click', () => ctx.navigate('#/tentang'));
  main.append(pageHead({ title: SETTINGS.title, onBack: () => ctx.navigate('#/') }), leftCard, lightCard, about);
  root.replaceChildren(main);
  return off;
};
