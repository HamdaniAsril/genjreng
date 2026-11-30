import type { ScreenMount } from '../app/router';
import type { Settings } from '../app/storage';
import { COMMON, SETTINGS } from '../copy';
import { viewChoicePatch } from '../guitar/view';
import { bigButton } from '../ui/components';

const VIEWS: Settings['view'][] = ['otomatis', '3d', '2d'];

export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen settings';
  const h1 = document.createElement('h1');
  h1.textContent = SETTINGS.title;

  const leftLabel = document.createElement('h2');
  leftLabel.className = 'section-title';
  leftLabel.textContent = SETTINGS.leftHanded;
  const leftBtn = document.createElement('button');
  leftBtn.type = 'button';
  leftBtn.className = 'btn toggle';
  leftBtn.setAttribute('role', 'switch');
  leftBtn.addEventListener('click', () => ctx.settings.set({ leftHanded: !ctx.settings.get().leftHanded }));

  const viewLabel = document.createElement('h2');
  viewLabel.className = 'section-title';
  viewLabel.textContent = SETTINGS.view;
  const group = document.createElement('div');
  group.className = 'segmented';
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', SETTINGS.view);
  const viewBtns = new Map<Settings['view'], HTMLButtonElement>();
  for (const v of VIEWS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn seg';
    b.setAttribute('role', 'radio');
    b.addEventListener('click', () => ctx.settings.set(viewChoicePatch(v)));
    viewBtns.set(v, b);
    group.append(b);
  }

  const render = (s: Settings) => {
    leftBtn.textContent = s.leftHanded ? SETTINGS.on : SETTINGS.off;
    leftBtn.setAttribute('aria-checked', String(s.leftHanded));
    leftBtn.classList.toggle('on', s.leftHanded);
    for (const [v, b] of viewBtns) {
      b.textContent =
        v === 'otomatis' && s.autoFellBack ? SETTINGS.autoFellBack : SETTINGS.viewOptions[v];
      b.setAttribute('aria-checked', String(s.view === v));
      b.classList.toggle('on', s.view === v);
    }
  };
  render(ctx.settings.get());
  const off = ctx.settings.subscribe(render);

  const about = document.createElement('button');
  about.type = 'button';
  about.className = 'link-btn';
  about.textContent = SETTINGS.aboutLink;
  about.addEventListener('click', () => ctx.navigate('#/tentang'));
  main.append(h1, leftLabel, leftBtn, viewLabel, group, about, bigButton(COMMON.back, () => ctx.navigate('#/')));
  root.replaceChildren(main);
  return off;
};
