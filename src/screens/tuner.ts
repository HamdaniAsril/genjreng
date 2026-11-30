import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import { COMMON, TUNER, tunerHint } from '../copy';
import type { GuitarView } from '../guitar/view';
import { detectPitch } from '../mic/yin';
import { TunerModel } from '../mic/tuner';
import { tapAction } from '../lesson/tunerTap';
import { OPEN_STRING_HZ, OPEN_STRING_LETTER, type StrIdx } from '../music/theory';
import { bigButton } from '../ui/components';

const STRINGS: StrIdx[] = [0, 1, 2, 3, 4, 5];
const ADVANCE_MS = 1200;
const EAR_INTERVAL_MS = 2500;
const FRAME_MS = 40;
const METER_RANGE = 50;
const METER_STEP = 5;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const mount: ScreenMount = (root, ctx) => {
  const { engine, mic } = ctx;
  const model = new TunerModel(OPEN_STRING_HZ[0]);
  const done = new Set<StrIdx>();
  let target: StrIdx = 0;
  let disposed = false;
  let view: GuitarView | null = null;
  let listening = false;
  let raf = 0;
  let lastFrameMs = 0;
  let advanceTimer = 0;
  let earOn = false;
  let session = 0; // naik setiap berhenti/telinga/tersembunyi: start mikrofon yang selesai belakangan dimatikan
  let earTimer = 0;
  let voiceUsed = false;
  let finished = false;
  const buf = new Float32Array(4096);

  const main = el('main', 'screen tuner');
  const h1 = el('h1', '', TUNER.title);
  const holder = el('div', 'tuner-guitar');
  const loading = el('div', 'tuner-guitar-loading', TUNER.loadingGuitar);
  holder.append(loading);
  const intro = el('p', '', TUNER.intro);

  // Bar setem: garis tegak tiap 5 sen (−50…+50), garis tengah = pas. Gelembung menunjukkan selisihnya.
  const needleTrack = el('div', 'meter');
  needleTrack.setAttribute('role', 'img');
  needleTrack.setAttribute('aria-label', TUNER.needleAria);
  for (let c = -METER_RANGE; c <= METER_RANGE; c += METER_STEP) {
    const tick = el('span', c === 0 ? 'meter-tick meter-mid' : c % 10 === 0 ? 'meter-tick meter-major' : 'meter-tick');
    tick.style.left = `${50 + (c / METER_RANGE) * 50}%`;
    needleTrack.append(tick);
  }
  const needle = el('div', 'meter-pointer');
  const bubble = el('div', 'meter-bubble');
  needle.append(bubble, el('div', 'meter-stem'));
  needleTrack.append(needle);

  const hint = el('p', 'tuner-hint');
  hint.setAttribute('role', 'status');
  const note = el('p', 'tuner-note');
  note.setAttribute('role', 'status');

  const startBtn = bigButton(TUNER.start, () => onStart(), 'utama');
  const chordBtn = bigButton(TUNER.toChord, () => ctx.navigate('#/chord'), 'utama');
  chordBtn.hidden = true;

  const earPanel = el('section', 'ear-panel');
  earPanel.hidden = true;
  const earHelp = el('p', '', TUNER.earHelp);
  const earBtn = bigButton(TUNER.earPlay, () => void toggleEar());
  earBtn.classList.add('toggle');
  earPanel.append(el('h2', '', TUNER.earLink), earHelp, earBtn);
  const earLink = el('button', 'link-btn', TUNER.earLink);
  earLink.type = 'button';
  earLink.addEventListener('click', () => {
    earPanel.hidden = !earPanel.hidden;
  });

  const back = bigButton(COMMON.back, () => ctx.navigate('#/'));

  main.append(h1, needleTrack, hint, note, holder, startBtn, chordBtn, intro, earLink, earPanel, back);
  root.replaceChildren(main);

  const renderStrings = () => {
    view?.showStringLabels({ onTap: tapString, done: [...done] });
  };

  const setHint = (text: string) => {
    if (hint.textContent !== text) hint.textContent = text;
  };

  const showReading = (r: ReturnType<TunerModel['push']>) => {
    needle.style.left = r.needle === null ? '50%' : `${50 + (r.needle / METER_RANGE) * 50}%`;
    needle.classList.toggle('meter-off', r.needle === null);
    needle.classList.toggle('meter-ok', r.state === 'pas');
    const text = r.cents === null ? OPEN_STRING_LETTER[target] : TUNER.cents(r.cents);
    if (bubble.textContent !== text) {
      bubble.textContent = text;
      needleTrack.setAttribute('aria-label', r.cents === null ? TUNER.needleAria : `${TUNER.needleAria}: ${text} sen`);
    }
    // Di ujung bar, gelembung digeser ke dalam supaya tidak keluar layar.
    const edge = r.needle === null ? 0 : r.needle >= METER_RANGE * 0.8 ? 1 : r.needle <= -METER_RANGE * 0.8 ? -1 : 0;
    bubble.style.setProperty('--bubble-shift', edge === 1 ? 'calc(-100% + 12px)' : edge === -1 ? '-12px' : '-50%');
    setHint(tunerHint(r, target));
  };

  const idleReading = () => showReading({ state: 'menunggu', cents: null, needle: null, tuned: false });

  const setTarget = (i: StrIdx) => {
    target = i;
    view?.highlightString(i, 'aktif');
    model.setTarget(OPEN_STRING_HZ[i]);
    window.clearTimeout(advanceTimer);
    advanceTimer = 0;
    renderStrings();
    idleReading();
  };

  function selectString(i: StrIdx) {
    if (finished) return;
    setTarget(i);
    if (earOn) restartEar();
  }

  const micBusy = () => listening || startBtn.disabled || engine.micActive;

  /** Ketukan huruf nada di gambar: pilih senar itu dan bunyikan nadanya sekali (lihat tapAction). */
  function tapString(i: StrIdx) {
    const unlocking = engine.unlock(); // dalam ketukan, supaya iOS mengizinkan suara
    const act = tapAction({ finished, earOn, micBusy: micBusy() });
    if (act.select) selectString(i);
    else view?.highlightString(i, 'aktif'); // setelah selesai: sorot senar yang dibunyikan
    if (act.micNote) note.textContent = TUNER.micNoTone;
    if (!act.play) return;
    void (async () => {
      try {
        await unlocking;
      } catch {
        return;
      }
      if (disposed || micBusy()) return;
      const when = engine.ctx.currentTime + 0.05;
      ctx.getVoice().pluck(i, 0, when, 0.8);
      view?.vibrate(i, 0, when);
      voiceUsed = true;
    })();
  }

  const finish = () => {
    finished = true;
    stopListening();
    ctx.progress.markDone('setem');
    needleTrack.hidden = true;
    startBtn.hidden = true;
    note.textContent = '';
    hint.textContent = TUNER.allDone;
    chordBtn.hidden = false;
  };

  const advance = () => {
    advanceTimer = 0;
    if (done.size === STRINGS.length) return finish();
    for (let k = 1; k <= STRINGS.length; k++) {
      const next = STRINGS[(target + k) % STRINGS.length];
      if (!done.has(next)) return setTarget(next);
    }
  };

  const frame = (nowMs: number) => {
    if (!listening) return;
    raf = requestAnimationFrame(frame);
    if (nowMs - lastFrameMs < FRAME_MS) return;
    lastFrameMs = nowMs;
    mic.readTimeDomain(buf);
    const p = detectPitch(buf, mic.sampleRate);
    const r = model.push({ t: nowMs / 1000, ...p });
    if (advanceTimer) return;
    showReading(r);
    if (r.tuned) {
      done.add(target);
      renderStrings();
      advanceTimer = window.setTimeout(advance, ADVANCE_MS);
    }
  };

  function stopListening() {
    session++;
    listening = false;
    cancelAnimationFrame(raf);
    mic.stop();
    window.clearTimeout(advanceTimer);
    advanceTimer = 0;
  }

  const stopEar = () => {
    earOn = false;
    window.clearInterval(earTimer);
    earTimer = 0;
    earBtn.textContent = TUNER.earPlay;
    earBtn.classList.remove('on');
    earBtn.setAttribute('aria-pressed', 'false');
    if (voiceUsed) ctx.getVoice().stopAll();
  };

  const playEarTone = () => {
    if (disposed || !earOn) return;
    const when = engine.ctx.currentTime + 0.05;
    ctx.getVoice().pluck(target, 0, when, 0.8);
    view?.vibrate(target, 0, when);
    voiceUsed = true;
  };

  function restartEar() {
    window.clearInterval(earTimer);
    playEarTone();
    earTimer = window.setInterval(playEarTone, EAR_INTERVAL_MS);
  }

  async function toggleEar() {
    if (earOn) return stopEar();
    session++;
    const unlocking = engine.unlock();
    earOn = true;
    earBtn.textContent = TUNER.earStop;
    earBtn.classList.add('on');
    earBtn.setAttribute('aria-pressed', 'true');
    await unlocking;
    if (disposed || !earOn) return;
    // Mikrofon harus mati supaya pluck bersuara.
    stopListening();
    startBtn.hidden = finished;
    note.textContent = '';
    restartEar();
  }

  function onStart() {
    if (earOn) stopEar();
    // unlock dan start dimulai tanpa await di antaranya, supaya iOS menganggap getUserMedia berasal dari ketukan.
    const unlocking = engine.unlock();
    const starting = mic.start();
    const mine = session;
    startBtn.disabled = true;
    note.textContent = TUNER.starting;
    void (async () => {
      try {
        await unlocking;
      } catch {
        // mic.start melaporkan kegagalannya sendiri
      }
      const result = await starting;
      const cancelled = !result.ok && result.error === 'dibatalkan';
      if (disposed) return;
      if (cancelled || mine !== session || earOn || document.visibilityState === 'hidden') {
        if (!cancelled) mic.stop();
        startBtn.disabled = false;
        if (note.textContent === TUNER.starting) note.textContent = '';
        return;
      }
      startBtn.disabled = false;
      if (!result.ok) {
        note.textContent = result.error === 'ditolak' ? TUNER.denied : TUNER.unavailable;
        earPanel.hidden = false;
        return;
      }
      note.textContent = TUNER.listening;
      startBtn.hidden = true;
      listening = true;
      lastFrameMs = 0;
      model.setTarget(OPEN_STRING_HZ[target]);
      raf = requestAnimationFrame(frame);
    })();
  }

  const offHidden = onPageHidden(() => {
    session++;
    stopEar();
    if (listening) {
      stopListening();
      startBtn.hidden = finished;
      note.textContent = '';
      idleReading();
    }
  });

  renderStrings();
  idleReading();

  void ctx.getView().then((v) => {
    if (disposed) return;
    view = v;
    v.setPreset('head');
    loading.remove();
    v.mount(holder);
    v.showChord(null);
    renderStrings();
    v.highlightString(target, 'aktif');
  });

  return () => {
    disposed = true;
    if (view) {
      view.highlightString(null);
      view.showStringLabels(null);
      view.unmount();
    }
    offHidden();
    stopEar();
    stopListening();
  };
};
