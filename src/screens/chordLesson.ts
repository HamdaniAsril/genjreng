import type { ScreenMount } from '../app/router';
import type { GuitarVoice } from '../audio/guitarVoice';
import type { GuitarView } from '../guitar/view';
import { CHORD_LESSON } from '../copy';
import { CHORDS, neighborChord, soundingNotes, type ChordName } from '../music/chords';
import { bigButton } from '../ui/components';

const STRUM_GAP_S = 0.016;
const STRUM_AT_S = 0.05;
const ARPEGGIO_AT_S = 1.4;
const ARPEGGIO_STEP_S = 0.38;

export const mount: ScreenMount = (root, ctx, params) => {
  if (!Object.prototype.hasOwnProperty.call(CHORDS, params.name)) {
    location.replace('#/chord/Em');
    return () => {};
  }
  const name = params.name as ChordName;
  const chord = CHORDS[name];

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;

  const main = document.createElement('main');
  main.className = 'screen chord-lesson';

  const header = document.createElement('div');
  header.className = 'lesson-header';
  const prev = bigButton('←', () => ctx.navigate(`#/chord/${neighborChord(name, -1)}`));
  prev.classList.add('icon-btn');
  prev.setAttribute('aria-label', CHORD_LESSON.prev);
  const next = bigButton('→', () => ctx.navigate(`#/chord/${neighborChord(name, 1)}`));
  next.classList.add('icon-btn');
  next.setAttribute('aria-label', CHORD_LESSON.next);
  const h1 = document.createElement('h1');
  h1.textContent = CHORD_LESSON.title(name);
  header.append(prev, h1, next);

  const holder = document.createElement('div');
  const legend = document.createElement('p');
  legend.className = 'tuner-note';
  legend.textContent = CHORD_LESSON.legend;

  const listen = bigButton(
    CHORD_LESSON.listen,
    () => {
      const unlocking = ctx.engine.unlock();
      void play(unlocking);
    },
    'utama',
  );

  const label = document.createElement('label');
  label.className = 'check-row';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = ctx.progress.isDone(`chord:${name}`);
  box.addEventListener('change', () => {
    if (box.checked) ctx.progress.markDone(`chord:${name}`);
    else ctx.progress.unmarkDone(`chord:${name}`);
  });
  label.append(box, document.createTextNode(CHORD_LESSON.canDo));

  const slot = document.createElement('section');
  slot.dataset.slot = 'pengecek';

  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'link-btn';
  again.textContent = CHORD_LESSON.introAgain;
  again.addEventListener('click', () => ctx.navigate('#/chord/pengantar'));
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'link-btn';
  all.textContent = CHORD_LESSON.allChords;
  all.addEventListener('click', () => ctx.navigate('#/chord'));

  main.append(header, holder, legend, listen, label, slot, again, all);
  root.replaceChildren(main);

  async function play(unlocking: Promise<unknown>): Promise<void> {
    try {
      await unlocking;
    } catch {
      return;
    }
    if (!alive) return;
    const v = (voice = ctx.getVoice());
    const t = ctx.engine.ctx.currentTime;
    if (ctx.engine.micActive) return;
    const strumAt = t + STRUM_AT_S;
    const arpAt = t + ARPEGGIO_AT_S;
    v.strum(chord, 'D', strumAt);
    v.arpeggio(chord, arpAt, ARPEGGIO_STEP_S);
    if (!view) return;
    view.strumArrow('D', strumAt);
    soundingNotes(chord).forEach((n, k) => {
      view!.vibrate(n.idx, n.fret, strumAt + k * STRUM_GAP_S);
      view!.vibrate(n.idx, n.fret, arpAt + k * ARPEGGIO_STEP_S);
    });
  }

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset('neck');
    v.mount(holder);
    v.showChord(chord);
  });

  return () => {
    alive = false;
    if (view) {
      view.showChord(null);
      view.unmount();
    }
    voice?.stopAll();
  };
};
