import type { ScreenMount } from '../app/router';
import { COMMON, DEV_SOUND } from '../copy';
import type { GuitarVoice } from '../audio/guitarVoice';
import { CHORDS, CHORD_ORDER } from '../music/chords';
import { bigButton } from '../ui/components';

/** Rute uji, tidak ditautkan dari mana pun: #/uji-suara. */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen dev-sound';
  const h1 = document.createElement('h1');
  h1.textContent = DEV_SOUND.title;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');

  const render = () => {
    const s = ctx.sampleStatus();
    status.textContent =
      s.state === 'loading' ? DEV_SOUND.loading(s.done, s.total)
      : s.state === 'ready' ? DEV_SOUND.ready
      : s.state === 'failed' ? DEV_SOUND.failed
      : '';
  };
  const unsubscribe = ctx.onSampleStatus(render);

  // Setiap ketukan membuka audio (aturan iOS) lalu memutar.
  let used: GuitarVoice | null = null;
  const play = (fn: (voice: GuitarVoice, t: number) => void) => async () => {
    await ctx.engine.unlock();
    const voice = (used = ctx.getVoice());
    render();
    voice.stopAll();
    fn(voice, ctx.engine.ctx.currentTime + 0.05);
  };

  const buttons = CHORD_ORDER.map((name) =>
    bigButton(DEV_SOUND.strum(name), play((v, t) => v.strum(CHORDS[name], 'D', t)), 'utama'),
  );
  buttons.push(bigButton(DEV_SOUND.arpeggio, play((v, t) => v.arpeggio(CHORDS.Em, t))));

  main.append(h1, ...buttons, status, bigButton(COMMON.back, () => ctx.navigate('#/')));
  root.replaceChildren(main);
  render();
  return () => {
    unsubscribe();
    used?.stopAll();
  };
};
