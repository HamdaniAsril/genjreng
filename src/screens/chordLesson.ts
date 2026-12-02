import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import type { GuitarVoice } from '../audio/guitarVoice';
import type { GuitarView } from '../guitar/view';
import { CHORD_CHECK, CHORD_LESSON } from '../copy';
import { PluckChecker, StrumListener, type PluckStatus, type StrumVerdict } from '../mic/chordCheck';
import { chromaFromSpectrum } from '../mic/chroma';
import { detectPitch } from '../mic/yin';
import { CHORDS, neighborChord, soundingNotes, type ChordName, chordHash } from '../music/chords';
import { stringNo, type StrIdx } from '../music/theory';
import { iconButton, pageHead } from '../ui/pageHead';
import { bigButton } from '../ui/components';

const STRUM_GAP_S = 0.016;
const STRUM_AT_S = 0.05;
const ARPEGGIO_AT_S = 1.4;
const ARPEGGIO_STEP_S = 0.38;

const FRAME_MS = 40;
const READY_AFTER_MS = 8000;
/** fftSize analyser spektrum di MicInput; getFloatFrequencyData mengisi fftSize/2 bin. */
const SPECTRUM_FFT = 8192;

type CheckMode = 'diam' | 'genjreng' | 'senar';
type Tone = 'aktif' | 'masalah';

function rmsOf(buf: Float32Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

export const mount: ScreenMount = (root, ctx, params) => {
  if (!Object.prototype.hasOwnProperty.call(CHORDS, params.name)) {
    location.replace('#/chord/Em');
    return () => {};
  }
  const name = params.name as ChordName;
  const chord = CHORDS[name];
  const { mic } = ctx;

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;

  // Pengecek mikrofon
  let mode: CheckMode = 'diam';
  let starting = false; // mic.start() belum selesai; tombol cek dinonaktifkan
  let session = 0; // naik setiap Selesai/halaman tersembunyi/keluar: start yang selesai belakangan dimatikan
  let startSession = -1;
  let strum: StrumListener | null = null;
  let pluck: PluckChecker | null = null;
  let raf = 0;
  let lastFrameMs = 0;
  let readyTimer = 0;
  let hl: { i: StrIdx | null; tone: Tone } = { i: null, tone: 'aktif' };
  const timeBuf = new Float32Array(4096);
  const specBuf = new Float32Array(SPECTRUM_FFT / 2);
  const chromaBuf = new Float64Array(12);
  const noChroma = new Float64Array(12);

  const main = document.createElement('main');
  main.className = 'screen chord-lesson';

  // Kembali ke daftar kunci; kunci sebelumnya/berikutnya di kanan.
  const actions = document.createElement('div');
  actions.className = 'page-actions';
  actions.append(
    iconButton('prev', CHORD_LESSON.prev, () => ctx.navigate(chordHash(neighborChord(name, -1)))),
    iconButton('next', CHORD_LESSON.next, () => ctx.navigate(chordHash(neighborChord(name, 1)))),
  );
  const header = pageHead({ title: CHORD_LESSON.title(name), onBack: () => ctx.navigate('#/chord'), right: actions });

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
  // Petunjuk kalau suara HP belum menyala setelah Dengarkan diketuk (mis. iPhone sesudah mikrofon dipakai).
  const soundNote = document.createElement('p');
  soundNote.className = 'listen-note';
  soundNote.setAttribute('role', 'status');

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
  slot.className = 'checker';
  const checkTitle = document.createElement('h2');
  checkTitle.textContent = CHORD_CHECK.title;
  const status = document.createElement('p');
  status.className = 'tuner-hint';
  status.setAttribute('role', 'status');
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  const checkRow = document.createElement('div');
  checkRow.className = 'checker-buttons';
  const strumBtn = bigButton(CHORD_CHECK.strum, () => begin('genjreng'));
  const pluckBtn = bigButton(CHORD_CHECK.perString, () => begin('senar'));
  strumBtn.classList.add('toggle');
  pluckBtn.classList.add('toggle');
  checkRow.append(strumBtn, pluckBtn);
  const skipBtn = bigButton(CHORD_CHECK.skip, () => onSkip());
  const stopBtn = bigButton(CHORD_CHECK.stop, () => {
    cancel();
    status.textContent = '';
    message.textContent = '';
    renderControls();
  });
  slot.append(checkTitle, status, message, checkRow, skipBtn, stopBtn);

  main.append(header, holder, legend, listen, soundNote, label, slot);
  root.replaceChildren(main);

  const micBusy = () => starting || mode !== 'diam';

  async function play(unlocking: Promise<unknown>): Promise<void> {
    try {
      await unlocking;
    } catch {
      return;
    }
    if (!alive) return;
    // Aplikasi tidak bersuara saat mikrofon mendengarkan (atau sedang dibuka).
    if (ctx.engine.micActive || micBusy()) return;
    soundNote.textContent = ctx.engine.running ? '' : CHORD_LESSON.noSound;
    if (!ctx.engine.running) {
      const c = ctx.engine.ctx;
      const clear = () => {
        if (c.state !== 'running') return;
        soundNote.textContent = '';
        c.removeEventListener('statechange', clear);
      };
      c.addEventListener('statechange', clear);
    }
    const v = (voice = ctx.getVoice());
    const t = ctx.engine.ctx.currentTime;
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

  function setHighlight(i: StrIdx | null, tone: Tone = 'aktif') {
    hl = { i, tone };
    view?.highlightString(i, tone);
  }

  function renderControls() {
    const listening = mode !== 'diam';
    strumBtn.disabled = pluckBtn.disabled = starting;
    strumBtn.classList.toggle('on', mode === 'genjreng');
    pluckBtn.classList.toggle('on', mode === 'senar');
    strumBtn.setAttribute('aria-pressed', String(mode === 'genjreng'));
    pluckBtn.setAttribute('aria-pressed', String(mode === 'senar'));
    skipBtn.hidden = mode !== 'senar';
    stopBtn.hidden = !(listening || (starting && startSession === session));
    listen.disabled = micBusy();
  }

  function stopListening() {
    mode = 'diam';
    strum = pluck = null;
    cancelAnimationFrame(raf);
    raf = 0;
    window.clearTimeout(readyTimer);
    readyTimer = 0;
    mic.stop();
    setHighlight(null);
  }

  /** Selesai, halaman tersembunyi, atau keluar: hentikan semuanya dan batalkan start yang belum selesai. */
  function cancel() {
    session++;
    stopListening();
  }

  function begin(kind: 'genjreng' | 'senar') {
    if (starting) return;
    // unlock dan start dimulai tanpa await di antaranya, supaya iOS menganggap getUserMedia berasal dari ketukan.
    const unlocking = ctx.engine.unlock();
    const opening = mic.start();
    voice?.stopAll();
    starting = true;
    startSession = session;
    if (mode === 'diam') {
      status.textContent = CHORD_CHECK.starting;
      message.textContent = '';
    }
    renderControls();
    const mine = session;
    void (async () => {
      try {
        await unlocking;
      } catch {
        // mic.start melaporkan kegagalannya sendiri
      }
      const result = await opening;
      starting = false;
      if (!result.ok && result.error === 'dibatalkan') {
        if (alive) renderControls();
        return;
      }
      if (!alive) return;
      if (mine !== session || document.visibilityState === 'hidden') {
        // Selesai ditekan atau halaman tersembunyi selama mikrofon dibuka: langsung matikan lagi.
        cancel();
        renderControls();
        return;
      }
      if (!result.ok) {
        stopListening();
        status.textContent = result.error === 'ditolak' ? CHORD_CHECK.denied : CHORD_CHECK.unavailable;
        message.textContent = '';
        renderControls();
        return;
      }
      voice?.stopAll();
      enterMode(kind);
      if (!raf) {
        lastFrameMs = 0;
        raf = requestAnimationFrame(frame);
      }
    })();
  }

  function enterMode(kind: 'genjreng' | 'senar') {
    window.clearTimeout(readyTimer);
    readyTimer = 0;
    mode = kind;
    message.textContent = '';
    if (kind === 'genjreng') {
      pluck = null;
      strum = new StrumListener(chord);
      setHighlight(null);
      status.textContent = CHORD_CHECK.listening;
      armReady();
    } else {
      strum = null;
      pluck = new PluckChecker(chord);
      promptString();
    }
    renderControls();
  }

  /** 8 detik setelah vonis terakhir (atau sejak mulai), status kembali ke "Siap". Mikrofon tetap menyala. */
  function armReady() {
    window.clearTimeout(readyTimer);
    readyTimer = window.setTimeout(() => {
      readyTimer = 0;
      if (mode !== 'genjreng') return;
      status.textContent = CHORD_CHECK.ready;
      message.textContent = '';
    }, READY_AFTER_MS);
  }

  function markLearned() {
    ctx.progress.markDone(`chord:${name}`);
    box.checked = true;
  }

  function onVerdict(v: StrumVerdict) {
    if (v === 'bersih') {
      message.textContent = CHORD_CHECK.clean(name);
      markLearned();
    } else if (v === 'kurang') {
      message.textContent = CHORD_CHECK.missing;
    } else {
      return; // tidak yakin: diam
    }
    status.textContent = CHORD_CHECK.listening;
    armReady();
  }

  function promptString() {
    const i = pluck?.current() ?? null;
    if (i === null) return finishPerString();
    status.textContent = CHORD_CHECK.pluck(stringNo(i));
    message.textContent = '';
    setHighlight(i, 'aktif');
  }

  function onPluck(r: { i: StrIdx; status: PluckStatus }) {
    if (r.status === 'bunyi') return promptString();
    const n = stringNo(r.i);
    message.textContent = r.status === 'belumPas' ? CHORD_CHECK.offPitch(n) : CHORD_CHECK.muffled(n);
    setHighlight(r.i, 'masalah');
  }

  function onSkip() {
    if (mode !== 'senar' || !pluck) return;
    pluck.skip();
    promptString();
  }

  function finishPerString() {
    const checker = pluck;
    stopListening();
    message.textContent = '';
    if (checker) {
      const results = checker.results();
      const unclear = checker.order.filter((i) => results.get(i) !== 'bunyi');
      if (unclear.length === 0) {
        status.textContent = CHORD_CHECK.allGood;
        markLearned();
      } else {
        status.textContent = CHORD_CHECK.someUnclear(unclear.map(stringNo));
      }
    }
    renderControls();
  }

  function frame(nowMs: number) {
    if (mode === 'diam') {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (nowMs - lastFrameMs < FRAME_MS) return;
    lastFrameMs = nowMs;
    const t = nowMs / 1000;
    mic.readTimeDomain(timeBuf);
    if (strum) {
      let chroma: Float64Array = noChroma;
      if (strum.wantsChroma(t)) {
        mic.readSpectrumDb(specBuf);
        chroma = chromaFromSpectrum(specBuf, mic.sampleRate, SPECTRUM_FFT, undefined, undefined, chromaBuf);
      }
      const wasTriggered = strum.triggered;
      const v = strum.push({ t, rms: rmsOf(timeBuf), chroma });
      // Analyser spektrum menghaluskan antar-pembacaan: baca sekali saat genjrengan terdeteksi supaya jendela
      // penilaian tidak membawa sisa spektrum genjrengan sebelumnya.
      if (!wasTriggered && strum.triggered) mic.readSpectrumDb(specBuf);
      if (v) onVerdict(v);
    } else if (pluck) {
      const r = pluck.push({ t, ...detectPitch(timeBuf, mic.sampleRate) });
      if (r) onPluck(r);
    }
  }

  const offHidden = onPageHidden(() => {
    if (!micBusy()) return;
    cancel();
    status.textContent = '';
    message.textContent = '';
    renderControls();
  });

  renderControls();

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset('neck');
    v.mount(holder);
    v.showChord(chord);
    if (hl.i !== null) v.highlightString(hl.i, hl.tone);
  });

  return () => {
    alive = false;
    offHidden();
    cancel();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
    voice?.stopAll();
  };
};
