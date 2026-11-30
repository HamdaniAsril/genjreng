import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import { COMMON, TUNER, tunerHint } from '../copy';
import type { GuitarView } from '../guitar/view';
import { tapAction } from '../lesson/tunerTap';
import { detectPitch } from '../mic/yin';
import { TunerModel, type TunerReading } from '../mic/tuner';
import type { StrIdx } from '../music/theory';
import { TUNINGS, tuningById, tuningFretOffset, tuningHz, tuningLetters, type Tuning, type TuningId } from '../music/tunings';

// Layar setem, satu layar penuh tanpa gulir: kepala (kembali + judul), pilihan jenis setem, bar setem,
// petunjuk, lalu kepala gitar dengan tombol nada di samping pasak. Mikrofon menyala sendiri; mengetuk
// huruf menjeda mikrofon, membunyikan nadanya, lalu mikrofon menyala lagi.

const STRINGS: StrIdx[] = [0, 1, 2, 3, 4, 5];
const ADVANCE_MS = 1200;
const FRAME_MS = 40;
const METER_RANGE = 50;
const METER_STEP = 5;
/** Lama mikrofon dijeda setelah nada contoh dibunyikan. */
const RESUME_MS = 2500;
/** Lama popup masalah mikrofon terlihat. */
const TOAST_MS = 8000;

const BACK_ICON =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const mount: ScreenMount = (root, ctx) => {
  const { engine, mic } = ctx;
  let tuning: Tuning = tuningById(ctx.settings.get().tuning);
  let letters = tuningLetters(tuning);
  const model = new TunerModel(tuningHz(tuning, 0));
  const done = new Set<StrIdx>();
  let target: StrIdx = 0;
  let disposed = false;
  let view: GuitarView | null = null;
  let listening = false;
  let starting = false;
  let canListen = true; // false setelah izin ditolak atau mikrofon tidak ada
  let micProblem = ''; // keterangan terakhir yang sudah ditampilkan sebagai popup
  let toastTimer = 0;
  let finished = false;
  let raf = 0;
  let lastFrameMs = 0;
  let advanceTimer = 0;
  let resumeTimer = 0;
  let session = 0; // naik setiap mikrofon dihentikan: start yang selesai belakangan diabaikan
  let voiceUsed = false;
  let tapSeq = 0; // ketukan huruf terakhir: ketukan lama yang selesai belakangan diabaikan
  let watchedCtx: AudioContext | null = null;
  const buf = new Float32Array(4096);

  // ---- tampilan ----

  const main = el('main', 'screen tuner');

  const head = el('header', 'page-head');
  const back = el('button', 'icon-btn page-back');
  back.type = 'button';
  back.innerHTML = BACK_ICON;
  back.setAttribute('aria-label', TUNER.backAria);
  back.addEventListener('click', () => ctx.navigate('#/'));
  head.append(back, el('h1', '', TUNER.title), el('span', 'page-head-spacer'));

  const pick = el('div', 'tuning-pick');
  const select = el('select', 'tuning-select');
  select.setAttribute('aria-label', TUNER.tuningAria);
  for (const t of TUNINGS) {
    const o = el('option', '', TUNER.tuningOption(t.name, tuningLetters(t)));
    o.value = t.id;
    select.append(o);
  }
  select.value = tuning.id;
  select.addEventListener('change', () => changeTuning(select.value as TuningId));
  pick.append(select);

  // Bar setem: garis tegak tiap 5 sen (−50…+50), garis tengah = pas. Gelembung menunjukkan selisihnya.
  const meter = el('div', 'meter');
  meter.setAttribute('role', 'img');
  meter.setAttribute('aria-label', TUNER.needleAria);
  for (let c = -METER_RANGE; c <= METER_RANGE; c += METER_STEP) {
    const tick = el('span', c === 0 ? 'meter-tick meter-mid' : c % 10 === 0 ? 'meter-tick meter-major' : 'meter-tick');
    tick.style.left = `${50 + (c / METER_RANGE) * 50}%`;
    meter.append(tick);
  }
  const pointer = el('div', 'meter-pointer');
  const bubble = el('div', 'meter-bubble');
  pointer.append(bubble, el('div', 'meter-stem'));
  meter.append(pointer);

  const hint = el('p', 'tuner-hint');
  hint.setAttribute('role', 'status');
  const note = el('p', 'tuner-note');
  note.setAttribute('role', 'status');

  const holder = el('div', 'tuner-guitar');
  const loading = el('div', 'tuner-guitar-loading', TUNER.loadingGuitar);
  holder.append(loading);

  // Popup kecil di bawah halaman untuk masalah mikrofon (hilang sendiri, bisa ditutup).
  const toast = el('div', 'toast');
  toast.setAttribute('role', 'status');
  toast.hidden = true;
  const toastText = el('span', 'toast-text');
  const toastClose = el('button', 'toast-close', '×');
  toastClose.type = 'button';
  toastClose.setAttribute('aria-label', COMMON.close);
  const hideToast = () => {
    window.clearTimeout(toastTimer);
    toast.hidden = true;
  };
  toastClose.addEventListener('click', hideToast);
  toast.append(toastText, toastClose);
  const showToast = (text: string) => {
    toastText.textContent = text;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(hideToast, TOAST_MS);
  };

  main.append(head, pick, meter, hint, note, holder, toast);
  root.replaceChildren(main);

  document.documentElement.classList.add('no-scroll');

  // Ketukan di mana saja membuka audio (iOS hanya mengizinkannya pada click/touchend, bukan pointerdown).
  // Perlu kalau mikrofon sudah menyala tapi audio masih terkunci: tanpa itu mikrofon hanya membaca sunyi.
  const onTap = () => void engine.unlock();
  main.addEventListener('click', onTap);

  /** "Ketuk layar…" tampil tepat selama mikrofon menyala tapi audio belum berjalan. */
  const syncAudioNote = () => {
    if (disposed) return;
    if (listening && !engine.running) setNote(TUNER.tapToStart);
    else if (note.textContent === TUNER.tapToStart) setNote(TUNER.tapHelp);
  };
  const watchAudio = () => {
    const c = engine.ctx;
    if (c === watchedCtx) return;
    watchedCtx?.removeEventListener('statechange', syncAudioNote);
    watchedCtx = c;
    c.addEventListener('statechange', syncAudioNote);
  };

  const setHint = (text: string) => {
    if (hint.textContent !== text) hint.textContent = text;
  };
  const setNote = (text: string) => {
    if (note.textContent !== text) note.textContent = text;
  };

  const renderStrings = () => {
    view?.showStringLabels({ onTap: tapString, done: [...done], letters });
  };

  const showReading = (r: TunerReading) => {
    pointer.style.left = r.needle === null ? '50%' : `${50 + (r.needle / METER_RANGE) * 50}%`;
    pointer.classList.toggle('meter-off', r.needle === null);
    pointer.classList.toggle('meter-ok', r.state === 'pas');
    const text = r.cents === null ? letters[target] : TUNER.cents(r.cents);
    if (bubble.textContent !== text) {
      bubble.textContent = text;
      meter.setAttribute('aria-label', r.cents === null ? TUNER.needleAria : `${TUNER.needleAria}: ${text} sen`);
    }
    // Di ujung bar, gelembung digeser ke dalam supaya tidak keluar layar.
    const edge = r.needle === null ? 0 : r.needle >= METER_RANGE * 0.8 ? 1 : r.needle <= -METER_RANGE * 0.8 ? -1 : 0;
    bubble.style.setProperty('--bubble-shift', edge === 1 ? 'calc(-100% + 12px)' : edge === -1 ? '-12px' : '-50%');
    if (!finished) setHint(tunerHint(r, target, letters[target]));
  };

  const idleReading = () => showReading({ state: 'menunggu', cents: null, needle: null, tuned: false });

  const setTarget = (i: StrIdx) => {
    target = i;
    view?.highlightString(i, 'aktif');
    model.setTarget(tuningHz(tuning, i));
    window.clearTimeout(advanceTimer);
    advanceTimer = 0;
    renderStrings();
    idleReading();
  };

  function changeTuning(id: TuningId) {
    tuning = tuningById(id);
    letters = tuningLetters(tuning);
    ctx.settings.set({ tuning: id });
    done.clear();
    finished = false;
    setTarget(target);
    if (note.textContent === TUNER.againHelp) setNote(TUNER.tapHelp);
    startListening(); // tidak berbuat apa-apa kalau mikrofon sudah menyala
  }

  // ---- mikrofon ----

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

  function startListening() {
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    if (disposed || listening || starting || !canListen || finished || document.visibilityState === 'hidden') return;
    // unlock() membuat AudioContext saat itu juga (tanpa ketukan bisa masih terkunci); tidak ditunggu.
    void engine.unlock();
    const opening = mic.start();
    const mine = session;
    starting = true;
    setNote(TUNER.starting);
    void (async () => {
      const result = await opening;
      starting = false;
      const cancelled = !result.ok && result.error === 'dibatalkan';
      if (disposed || cancelled || mine !== session) {
        if (!disposed && !cancelled && result.ok) mic.stop();
        return;
      }
      if (!result.ok) {
        // Ditolak, tidak ada mikrofon, atau tidak didukung: tetap. Galat lain (mis. mikrofon sedang dipakai
        // aplikasi lain) dicoba lagi saat halaman kembali terlihat atau setelah huruf diketuk.
        if (result.error !== 'lainnya') canListen = false;
        const problem = result.error === 'ditolak' ? TUNER.denied : TUNER.unavailable;
        setNote(TUNER.tapHelp);
        if (problem !== micProblem) showToast(problem); // sekali saja, tidak tiap kali dicoba lagi
        micProblem = problem;
        return;
      }
      micProblem = '';
      listening = true;
      lastFrameMs = 0;
      model.setTarget(tuningHz(tuning, target));
      raf = requestAnimationFrame(frame);
      watchAudio();
      setNote(TUNER.tapHelp);
      syncAudioNote();
    })();
  }

  function stopListening() {
    session++;
    listening = false;
    starting = false;
    cancelAnimationFrame(raf);
    mic.stop();
    window.clearTimeout(advanceTimer);
    advanceTimer = 0;
  }

  const finish = () => {
    finished = true;
    stopListening();
    ctx.progress.markDone('setem');
    idleReading();
    setHint(TUNER.allDone);
    setNote(TUNER.againHelp);
  };

  const advance = () => {
    advanceTimer = 0;
    if (done.size === STRINGS.length) return finish();
    for (let k = 1; k <= STRINGS.length; k++) {
      const next = STRINGS[(target + k) % STRINGS.length];
      if (!done.has(next)) return setTarget(next);
    }
  };

  // ---- ketuk huruf nada ----

  function tapString(i: StrIdx) {
    const unlocking = engine.unlock(); // dalam ketukan, supaya iOS mengizinkan suara
    const mine = ++tapSeq;
    const act = tapAction({ micBusy: listening || starting, canListen });
    finished = false;
    setTarget(i);
    if (act.pauseMic) stopListening();
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    setNote(TUNER.playing);
    void (async () => {
      try {
        await unlocking;
      } catch {
        return;
      }
      if (disposed || mine !== tapSeq) return;
      if (engine.micActive) {
        setNote(TUNER.tapHelp);
        return;
      }
      const when = engine.ctx.currentTime + 0.05;
      ctx.getVoice().pluck(i, tuningFretOffset(tuning, i), when, 0.8);
      view?.vibrate(i, 0, when);
      voiceUsed = true;
      if (act.resumeMic) resumeTimer = window.setTimeout(startListening, RESUME_MS);
      else setNote(TUNER.tapHelp);
    })();
  }

  // ---- siklus hidup ----

  const offHidden = onPageHidden(() => {
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    if (listening || starting) {
      stopListening();
      idleReading();
    }
  });
  const onVisible = () => {
    if (document.visibilityState === 'visible') startListening();
  };
  document.addEventListener('visibilitychange', onVisible);

  idleReading();
  setNote(TUNER.tapHelp);
  startListening();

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
    window.clearTimeout(resumeTimer);
    window.clearTimeout(toastTimer);
    main.removeEventListener('click', onTap);
    watchedCtx?.removeEventListener('statechange', syncAudioNote);
    document.documentElement.classList.remove('no-scroll');
    document.removeEventListener('visibilitychange', onVisible);
    offHidden();
    stopListening();
    if (voiceUsed) ctx.getVoice().stopAll();
    if (view) {
      view.highlightString(null);
      view.showStringLabels(null);
      view.unmount();
    }
  };
};
