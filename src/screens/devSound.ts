import type { ScreenMount } from '../app/router';
import { COMMON, DEV_SOUND } from '../copy';
import type { GuitarVoice } from '../audio/guitarVoice';
import { CHORDS, CHORD_ORDER } from '../music/chords';
import { bigButton } from '../ui/components';
import { StepScheduler } from '../audio/scheduler';
import { scheduleTick } from '../audio/metronome';
import { onPageHidden } from '../app/pageHidden';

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

  // Metronom: tik di tiap ketukan (langkah genap), aksen di ketukan pertama tiap birama 4 ketukan.
  const scheduler = new StepScheduler(() => ctx.engine.ctx.currentTime, window);
  let bpm = 60;
  const metroBtn = bigButton(DEV_SOUND.metronomeStart, () => void toggleMetronome());
  const stopMetronome = () => {
    scheduler.stop();
    metroBtn.textContent = DEV_SOUND.metronomeStart;
  };
  const toggleMetronome = async () => {
    if (scheduler.running) return stopMetronome();
    await ctx.engine.unlock();
    scheduler.start(bpm, ctx.engine.ctx.currentTime + 0.1, (step, time) => {
      if (step % 2 === 0) scheduleTick(ctx.engine, time, (step / 2) % 4 === 0);
    });
    metroBtn.textContent = DEV_SOUND.metronomeStop;
  };
  const tempoButtons = [60, 120].map((v) =>
    bigButton(DEV_SOUND.tempo(v), () => {
      bpm = v;
      scheduler.setBpm(v);
    }),
  );
  const offHidden = onPageHidden(stopMetronome);

  main.append(h1, ...buttons, metroBtn, ...tempoButtons, status, bigButton(COMMON.back, () => ctx.navigate('#/')));
  root.replaceChildren(main);
  render();
  return () => {
    unsubscribe();
    offHidden();
    scheduler.stop();
    used?.stopAll();
  };
};
