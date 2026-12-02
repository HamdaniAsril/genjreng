import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import { COMMON, TUNER, tunerHint } from '../copy';
import type { GuitarView } from '../guitar/view';
import { tapAction } from '../lesson/tunerTap';
import { detectPitch } from '../mic/yin';
import { TunerModel, isClearPitch, type TunerReading } from '../mic/tuner';
import { AutoStringPicker } from '../lesson/autoString';
import { TunerStage } from '../ui/tunerStage';
import { pageHead, titlePicker } from '../ui/pageHead';
import { playTunedChime } from '../audio/chime';
import type { StrIdx } from '../music/theory';
import { TUNINGS, tuningById, tuningFretOffset, tuningHz, tuningLetters, type Tuning, type TuningId } from '../music/tunings';

// Layar setem, satu layar penuh tanpa gulir: kepala (kembali + judul), pilihan jenis setem, bar setem,
// petunjuk, lalu kepala gitar dengan tombol nada di samping pasak. Mikrofon menyala sendiri; mengetuk
// huruf menjeda mikrofon, membunyikan nadanya, lalu mikrofon menyala lagi.

const STRINGS: StrIdx[] = [0, 1, 2, 3, 4, 5];
const ADVANCE_MS = 1200;
const FRAME_MS = 40;
/** Lama mikrofon dijeda setelah nada contoh dibunyikan. */
const RESUME_MS = 2500;
/** Frame jelas tak cocok berturut-turut (±0,5 detik) sebelum Auto menyarankan mengetuk huruf senar. */
const AUTO_UNSURE_FRAMES = 12;
/** Lama popup masalah mikrofon terlihat. */
const TOAST_MS = 8000;
/** Mikrofon diminta tapi belum ada jawaban selama ini (ms): tampilkan "Menunggu izin mikrofon…" + Izinkan. */
const WAIT_MIC_MS = 1200;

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
  let waitTimer = 0;
  let session = 0; // naik setiap mikrofon dihentikan: start yang selesai belakangan diabaikan
  let voiceUsed = false;
  let tapSeq = 0; // ketukan huruf terakhir: ketukan lama yang selesai belakangan diabaikan
  let watchedCtx: AudioContext | null = null;
  let auto = ctx.settings.get().tunerAuto;
  const picker = new AutoStringPicker();
  const targetsHz = () => STRINGS.map((i) => tuningHz(tuning, i));
  let unfit = 0; // frame jelas berturut-turut yang tidak cocok dengan senar mana pun (mode Auto)
  let quiet = 0; // frame tanpa nada jelas berturut-turut: setelah hening, saran 'ketuk huruf' hilang
  let toneUntil = 0; // performance.now() sampai nada contoh selesai: mic jangan dinyalakan dulu
  const buf = new Float32Array(4096);

  // ---- tampilan ----

  const main = el('main', 'screen tuner');

  // Sakelar Auto: senar yang dipetik dikenali sendiri. Mati = senar dipilih lewat huruf di samping pasak.
  const autoBtn = el('button', 'auto-switch');
  autoBtn.type = 'button';
  autoBtn.setAttribute('role', 'switch');
  autoBtn.setAttribute('aria-label', TUNER.autoAria);
  autoBtn.append(el('span', 'auto-switch-label', TUNER.autoLabel), el('span', 'auto-switch-track'));
  autoBtn.addEventListener('click', () => setAuto(!auto));
  const pick = titlePicker({
    options: TUNINGS.map((t) => ({ value: t.id, label: t.name })),
    value: tuning.id,
    ariaLabel: TUNER.tuningAria,
    onChange: (id) => changeTuning(id),
  });
  // Judul rata kiri di samping tombol kembali, pilihan jenis setem tepat di bawahnya, sakelar Auto di kanan.
  const head = pageHead({ title: TUNER.title, onBack: () => ctx.navigate('#/'), below: pick.el, right: autoBtn });

  // Panggung setem (grid, ♭/♯, gelembung, jejak nada, lingkaran nada target) — lihat ui/tunerStage.
  const stage = new TunerStage();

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
  // Tombol di popup (Izinkan / Coba lagi): meminta mikrofon lagi dari ketukan, supaya HP memunculkan pertanyaan izin.
  const toastAction = el('button', 'toast-action');
  toastAction.type = 'button';
  toastAction.hidden = true;
  toastAction.addEventListener('click', () => retryMic());
  const hideToast = () => {
    window.clearTimeout(toastTimer);
    toast.hidden = true;
  };
  toastClose.addEventListener('click', hideToast);
  toast.append(toastText, toastAction, toastClose);
  /** `sticky`: tetap tampil sampai ditutup atau keadaannya selesai. `action`: teks tombol minta mikrofon lagi. */
  const showToast = (text: string, sticky = false, action?: string) => {
    toastText.textContent = text;
    toastAction.hidden = !action;
    toastAction.textContent = action ?? '';
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    if (!sticky) toastTimer = window.setTimeout(hideToast, TOAST_MS);
  };

  main.append(head, stage.el, holder, toast);
  root.replaceChildren(main);

  document.documentElement.classList.add('no-scroll');

  // Ketukan di mana saja membuka audio (iOS hanya mengizinkannya pada click/touchend, bukan pointerdown).
  // Perlu kalau mikrofon sudah menyala tapi audio masih terkunci: tanpa itu mikrofon hanya membaca sunyi.
  const onTap = () => void engine.unlock();
  main.addEventListener('click', onTap);

  /** Popup "Ketuk layar…" tampil tepat selama mikrofon menyala tapi audio belum berjalan. */
  const syncAudioNote = () => {
    if (disposed) return;
    const showing = !toast.hidden && toastText.textContent === TUNER.tapToStart;
    if (listening && !engine.running) {
      if (!showing) showToast(TUNER.tapToStart, true);
    } else if (showing) hideToast();
  };
  const watchAudio = () => {
    const c = engine.ctx;
    if (c === watchedCtx) return;
    watchedCtx?.removeEventListener('statechange', syncAudioNote);
    watchedCtx = c;
    c.addEventListener('statechange', syncAudioNote);
  };

  const setHint = (text: string) => stage.setHint(text);

  function setAuto(on: boolean) {
    auto = on;
    autoBtn.setAttribute('aria-checked', String(on));
    autoBtn.classList.toggle('on', on);
    picker.reset();
    if (ctx.settings.get().tunerAuto !== on) ctx.settings.set({ tunerAuto: on });
    unfit = 0;
    // Jangan menyalakan mic selama nada contoh masih berbunyi (mic akan mendengar nada aplikasi sendiri);
    // timer lanjutan dari ketukan huruf yang menyalakannya nanti.
    if (on && performance.now() >= toneUntil) startListening();
  }

  const renderStrings = () => {
    view?.showStringLabels({ onTap: tapString, done: [...done], letters });
  };

  const showReading = (r: TunerReading) => {
    stage.show(r, letters[target]);
    if (!finished) setHint(auto && unfit >= AUTO_UNSURE_FRAMES ? TUNER.autoUnsure : tunerHint(r, target));
  };

  const idleReading = () => showReading({ state: 'menunggu', cents: null, needle: null, tuned: false });

  const setTarget = (i: StrIdx) => {
    target = i;
    stage.clearTrace(); // jejak lama diukur terhadap senar sebelumnya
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
    const clear = isClearPitch(p);
    quiet = clear ? 0 : quiet + 1;
    if (quiet >= AUTO_UNSURE_FRAMES) unfit = 0;
    let heard = p;
    if (auto) {
      if (advanceTimer) picker.reset();
      else {
        const a = picker.push(clear ? p.hz : null, target, targetsHz());
        if (a.switchTo !== null) setTarget(a.switchTo);
        // Nada yang tidak cocok dengan senar mana pun tidak dinilai: lebih baik diam daripada saran yang salah arah.
        if (!a.fits) {
          heard = { ...p, hz: null };
          unfit++;
        } else if (clear) unfit = 0;
      }
    }
    const r = model.push({ t: nowMs / 1000, ...heard });
    if (advanceTimer) return;
    stage.pushTrace(model.lastAccepted ? r.cents : null);
    showReading(r);
    if (r.tuned && !done.has(target)) {
      done.add(target);
      playTunedChime(engine); // penanda "pas"; selama jeda setelahnya bacaan mic diabaikan
      stage.celebrate();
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
    // Belum ada jawaban sebentar kemudian: pertanyaan izin mungkin tidak muncul (iPhone kadang hanya bertanya
    // kalau diminta dari ketukan). Tampilkan status + tombol Izinkan yang meminta ulang dari ketukan.
    window.clearTimeout(waitTimer);
    waitTimer = window.setTimeout(() => {
      if (!disposed && starting && mine === session) showToast(TUNER.waitingMic, true, TUNER.allowMic);
    }, WAIT_MIC_MS);
    void (async () => {
      const result = await opening;
      starting = false;
      window.clearTimeout(waitTimer);
      if (!toast.hidden && toastText.textContent === TUNER.waitingMic) hideToast();
      const cancelled = !result.ok && result.error === 'dibatalkan';
      if (disposed || cancelled || mine !== session) {
        if (!disposed && !cancelled && result.ok) mic.stop();
        return;
      }
      if (!result.ok) {
        // Ditolak, tidak ada mikrofon, atau tidak didukung: tetap. Galat lain (mis. mikrofon sedang dipakai
        // aplikasi lain) dicoba lagi saat halaman kembali terlihat atau setelah huruf diketuk.
        if (result.error !== 'lainnya') canListen = false;
        const problem =
          result.error === 'ditolak'
            ? TUNER.denied
            : result.error === 'tidakDidukung'
              ? TUNER.noMicApi
              : result.error === 'tidakAda'
                ? TUNER.noMic
                : TUNER.micFailed(result.code);
        // Sekali saja, tidak tiap kali dicoba lagi. Tetap tampil dengan tombol Coba lagi (mis. setelah izin diubah).
        if (problem !== micProblem) showToast(problem, true, TUNER.retryMic);
        micProblem = problem;
        return;
      }
      micProblem = '';
      listening = true;
      lastFrameMs = 0;
      model.setTarget(tuningHz(tuning, target));
      raf = requestAnimationFrame(frame);
      watchAudio();
      syncAudioNote();
    })();
  }

  /** Dari ketukan tombol Izinkan / Coba lagi: minta mikrofon dari awal, di dalam ketukan. */
  function retryMic() {
    hideToast();
    stopListening();
    canListen = true;
    micProblem = '';
    finished = false;
    toneUntil = 0;
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    startListening();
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
    stage.clearTrace();
    ctx.progress.markDone('setem');
    idleReading();
    setHint(TUNER.allDone);
  };

  const advance = () => {
    advanceTimer = 0;
    if (done.size === STRINGS.length) return finish();
    if (auto) return; // Auto: tunggu senar berikutnya dipetik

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
    if (auto) setAuto(false); // memilih senar sendiri = mode manual
    toneUntil = performance.now() + RESUME_MS;
    finished = false;
    setTarget(i);
    if (act.pauseMic) stopListening();
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    void (async () => {
      try {
        await unlocking;
      } catch {
        return;
      }
      if (disposed || mine !== tapSeq) return;
      if (engine.micActive) return;
      const when = engine.ctx.currentTime + 0.05;
      ctx.getVoice().pluck(i, tuningFretOffset(tuning, i), when, 0.8);
      view?.vibrate(i, 0, when);
      voiceUsed = true;
      if (act.resumeMic) resumeTimer = window.setTimeout(startListening, RESUME_MS);
    })();
  }

  // ---- siklus hidup ----

  const offHidden = onPageHidden(() => {
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    if (listening || starting) {
      stopListening();
      stage.clearTrace();
      idleReading();
    }
  });
  const onVisible = () => {
    if (document.visibilityState === 'visible') startListening();
  };
  document.addEventListener('visibilitychange', onVisible);

  autoBtn.setAttribute('aria-checked', String(auto));
  autoBtn.classList.toggle('on', auto);
  idleReading();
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
    stage.dispose();
    window.clearTimeout(resumeTimer);
    window.clearTimeout(toastTimer);
    window.clearTimeout(waitTimer);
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
