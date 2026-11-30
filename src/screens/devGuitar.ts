import type { ScreenMount } from '../app/router';
import { COMMON, DEV_GUITAR } from '../copy';
import type { GuitarVoice } from '../audio/guitarVoice';
import { getScene3D } from '../guitar/scene3d';
import type { CameraPreset, GuitarView } from '../guitar/view';
import { CHORDS, CHORD_ORDER, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { bigButton } from '../ui/components';

const STRUM_GAP_S = 0.016; // kira-kira jarak antarsenar di GuitarVoice.strum

/** Rute uji, tidak ditautkan dari mana pun: #/uji-gitar. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen dev-guitar';
  const h1 = document.createElement('h1');
  h1.textContent = DEV_GUITAR.title;
  const holder = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = DEV_GUITAR.loading;

  let view: GuitarView | null = null;
  let alive = true;
  let chord: ChordShape = CHORDS.Em;
  let preset: CameraPreset = 'neck';
  let leftHanded = ctx.settings.get().leftHanded;

  const label = (text: string) => {
    const p = document.createElement('p');
    p.className = 'label';
    p.textContent = text;
    return p;
  };
  const row = (buttons: HTMLButtonElement[], className: string) => {
    const div = document.createElement('div');
    div.className = className;
    div.append(...buttons);
    return div;
  };

  const chordButtons = CHORD_ORDER.map((name) => {
    const b = bigButton(name, () => {
      chord = CHORDS[name];
      view?.showChord(chord);
      sync();
    });
    b.classList.add('seg');
    return b;
  });
  const presetButtons = (['neck', 'body'] as const).map((p) => {
    const b = bigButton(DEV_GUITAR.presets[p], () => {
      preset = p;
      view?.setPreset(p);
      sync();
    });
    b.classList.add('seg');
    return b;
  });
  const leftBtn = bigButton(DEV_GUITAR.leftHanded, () => {
    leftHanded = !leftHanded;
    view?.setLeftHanded(leftHanded);
    sync();
  });
  leftBtn.classList.add('toggle');

  let used: GuitarVoice | null = null;
  const strum = (dir: 'D' | 'U') => async () => {
    await ctx.engine.unlock();
    const voice = (used = ctx.getVoice());
    const t = ctx.engine.ctx.currentTime + 0.05;
    voice.strum(chord, dir, t);
    view?.strumArrow(dir, t);
    let order = ([0, 1, 2, 3, 4, 5] as StrIdx[]).filter((i) => chord.frets[i] !== null);
    if (dir === 'U') order = order.filter((i) => i >= 2).reverse();
    order.forEach((i, n) => view?.vibrate(i, chord.frets[i]!, t + n * STRUM_GAP_S));
  };

  function sync(): void {
    chordButtons.forEach((b, k) => b.classList.toggle('on', CHORD_ORDER[k] === chord.name));
    presetButtons.forEach((b, k) => b.classList.toggle('on', (['neck', 'body'] as const)[k] === preset));
    leftBtn.classList.toggle('on', leftHanded);
  }

  main.append(
    h1,
    holder,
    status,
    label(DEV_GUITAR.chord),
    row(chordButtons, 'segmented'),
    label(DEV_GUITAR.preset),
    row(presetButtons, 'segmented'),
    row([bigButton(DEV_GUITAR.strumDown, strum('D'), 'utama'), bigButton(DEV_GUITAR.strumUp, strum('U'), 'utama')].map((b) => (b.classList.add('seg'), b)), 'segmented'),
    leftBtn,
    bigButton(COMMON.back, () => ctx.navigate('#/')),
  );
  root.replaceChildren(main);
  sync();

  getScene3D(ctx.engine).then(
    (v) => {
      if (!alive) return;
      view = v;
      status.textContent = '';
      v.setLeftHanded(leftHanded);
      v.setPreset(preset);
      v.showChord(chord);
      v.highlightString(null);
      v.mount(holder);
    },
    (err) => {
      if (!alive) return;
      console.warn(err);
      status.textContent = DEV_GUITAR.failed;
    },
  );

  return () => {
    alive = false;
    view?.unmount();
    used?.stopAll();
  };
};
