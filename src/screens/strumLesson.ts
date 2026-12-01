import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import type { GuitarVoice } from '../audio/guitarVoice';
import { scheduleTick } from '../audio/metronome';
import { VisualQueue } from '../audio/scheduler';
import { STRUM_LESSON } from '../copy';
import type { GuitarView } from '../guitar/view';
import { MAX_BPM, MIN_BPM, PracticeController } from '../lesson/practice';
import { CELLS_PER_BAR } from '../lesson/timeline';
import { CHORDS, CHORD_ORDER, soundingNotes, type ChordName } from '../music/chords';
import { PAIRS, PATTERNS, RANGKAIAN, type PatternId } from '../music/patterns';
import { beatFlash, bigButton, countInOverlay } from '../ui/components';
import { pageHead } from '../ui/pageHead';

const TEMPO_STEP = 5;
const DONE_AFTER_BARS = 8;
const DOWN_GAP_S = 0.016;
const UP_GAP_S = 0.0128;
const UP_LOWEST_IDX = 2;

export type StrumMode = 'pola' | 'pindah' | 'rangkaian';

const PATTERN_IDS: readonly PatternId[] = ['turun', 'pola'];

/**
 * Mode 'pola': satu kunci pilihan, pola dari rute. Mode 'pindah': pasangan kunci bergantian satu birama masing-masing.
 * Mode 'rangkaian': G-D-Em-C. Pilihan diganti saat berjalan: latihan dimulai ulang dengan hitung mundur baru (satu pengendali per mulai).
 */
export const strumLessonScreen = (mode: StrumMode): ScreenMount => (root, ctx, params) => {
  let patternId: PatternId = 'turun';
  if (mode === 'pola') {
    patternId = params.pattern === 'pola' ? 'pola' : 'turun';
    if (params.pattern !== patternId) {
      location.replace('#/genjreng/pola/turun');
      return () => {};
    }
  }
  let pattern = PATTERNS[patternId];
  const progressKey = mode === 'pola' ? (patternId === 'pola' ? 'genjreng:pola' : 'genjreng:turun') : (`genjreng:${mode}` as const);
  let pairIdx = 0;

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;
  let controller: PracticeController | null = null;
  let chord: ChordName = 'Em';
  const chordsNow = (): readonly ChordName[] =>
    mode === 'pola' ? [chord] : mode === 'pindah' ? PAIRS[pairIdx] : RANGKAIAN;
  let shown: ChordName = chordsNow()[0];
  let bpm = ctx.settings.get().tempo;
  let exampleSound = ctx.settings.get().exampleSound;
  let session = 0;
  let raf = 0;
  let lock: WakeLockSentinel | null = null;
  const queue = new VisualQueue();

  const main = document.createElement('main');
  main.className = 'screen strum-lesson';
  const head = pageHead({
    title: mode === 'pola' ? STRUM_LESSON.title[patternId] : STRUM_LESSON.title[mode],
    onBack: () => ctx.navigate('#/genjreng'),
  });
  const chordName = document.createElement('p');
  chordName.className = 'strum-chord';
  const nextLabel = document.createElement('p');
  nextLabel.className = 'strum-next';
  const holder = document.createElement('div');

  const grid = document.createElement('ol');
  grid.className = 'strum-grid';
  grid.setAttribute('aria-label', STRUM_LESSON.gridAria);
  const arrowEls: HTMLElement[] = [];
  const cellEls = pattern.cells.map((_, i) => {
    const li = document.createElement('li');
    li.className = 'strum-cell';
    const arrow = document.createElement('span');
    arrowEls.push(arrow);
    const small = document.createElement('small');
    small.textContent = STRUM_LESSON.beatLabels[i];
    li.append(arrow, small);
    return li;
  });
  grid.append(...cellEls);
  const renderArrows = () =>
    pattern.cells.forEach((stroke, i) => {
      arrowEls[i].textContent = stroke === 'D' ? '↓' : stroke === 'U' ? '↑' : '';
    });
  renderArrows();

  const chordRow = document.createElement('div');
  chordRow.className = 'checker-buttons chord-picks';
  chordRow.setAttribute('role', 'group');
  chordRow.setAttribute('aria-label', STRUM_LESSON.chordLabel);
  const chordBtns = CHORD_ORDER.map((n) => {
    const b = bigButton(n, () => selectChord(n));
    b.classList.add('toggle');
    return b;
  });
  chordRow.append(...chordBtns);

  const pairBtns = PAIRS.map((pr, i) => {
    const b = bigButton(`${pr[0]}–${pr[1]}`, () => selectPair(i));
    b.classList.add('toggle');
    return b;
  });
  const pairRow = document.createElement('div');
  pairRow.className = 'checker-buttons';
  pairRow.setAttribute('role', 'group');
  pairRow.setAttribute('aria-label', STRUM_LESSON.pairLabel);
  pairRow.append(...pairBtns);

  const patternBtns = PATTERN_IDS.map((id) => {
    const b = bigButton(STRUM_LESSON.title[id], () => selectPattern(id));
    b.classList.add('toggle');
    return b;
  });
  const patternRow = document.createElement('div');
  patternRow.className = 'checker-buttons';
  patternRow.setAttribute('role', 'group');
  patternRow.setAttribute('aria-label', STRUM_LESSON.patternLabel);
  patternRow.append(...patternBtns);

  const tempoText = document.createElement('span');
  tempoText.className = 'tempo-text';
  tempoText.setAttribute('role', 'status');
  const slower = bigButton('−', () => setTempo(bpm - TEMPO_STEP));
  slower.classList.add('icon-btn');
  slower.setAttribute('aria-label', STRUM_LESSON.slower);
  const faster = bigButton('+', () => setTempo(bpm + TEMPO_STEP));
  faster.classList.add('icon-btn');
  faster.setAttribute('aria-label', STRUM_LESSON.faster);
  const tempoRow = document.createElement('div');
  tempoRow.className = 'tempo-row';
  tempoRow.append(slower, tempoText, faster);

  const exampleBtn = bigButton('', () => {
    exampleSound = !exampleSound;
    ctx.settings.set({ exampleSound });
    controller?.setExampleSound(exampleSound);
    renderControls();
  });
  exampleBtn.classList.add('toggle');

  const startBtn = bigButton(STRUM_LESSON.start, () => (controller?.running ? stopPractice() : begin()), 'utama');
  startBtn.classList.add('btn-start');

  const flash = beatFlash();
  const countIn = countInOverlay();

  main.append(
    head, chordName, nextLabel, holder, grid,
    ...(mode === 'pola' ? [chordRow] : mode === 'pindah' ? [pairRow, patternRow] : [patternRow]), tempoRow, exampleBtn, startBtn,
  );
  document.body.append(flash.el, countIn.el);
  root.replaceChildren(main);

  function renderControls() {
    const running = !!controller?.running;
    chordName.textContent = shown;
    if (!running || !nextLabel.classList.contains('pulse')) renderNext(false);
    pairBtns.forEach((b, i) => {
      b.classList.toggle('on', i === pairIdx);
      b.setAttribute('aria-pressed', String(i === pairIdx));
    });
    patternBtns.forEach((b, i) => {
      const on = PATTERN_IDS[i] === patternId;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    chordBtns.forEach((b, i) => {
      const on = CHORD_ORDER[i] === chord;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    tempoText.textContent = STRUM_LESSON.tempo(bpm);
    slower.disabled = bpm <= MIN_BPM;
    faster.disabled = bpm >= MAX_BPM;
    exampleBtn.textContent = exampleSound ? STRUM_LESSON.exampleOn : STRUM_LESSON.exampleOff;
    exampleBtn.setAttribute('aria-pressed', String(exampleSound));
    exampleBtn.classList.toggle('on', exampleSound);
    startBtn.textContent = running ? STRUM_LESSON.stop : STRUM_LESSON.start;
  }

  function renderNext(pulse: boolean, next?: ChordName) {
    const cs = chordsNow();
    const idx = cs.indexOf(shown);
    const n = next ?? cs[(idx + 1) % cs.length];
    nextLabel.textContent = cs.length > 1 ? STRUM_LESSON.next(n) : '';
    nextLabel.classList.toggle('pulse', pulse);
  }

  function setActiveCell(i: number | null) {
    cellEls.forEach((el, k) => el.classList.toggle('on', k === i));
  }

  function setTempo(v: number) {
    bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, v));
    ctx.settings.set({ tempo: bpm });
    controller?.setBpm(bpm);
    renderControls();
  }

  function selectChord(n: ChordName) {
    if (n === chord) return;
    chord = n;
    shown = n;
    view?.showChord(CHORDS[n]);
    const wasRunning = !!controller?.running;
    renderControls();
    if (wasRunning) begin();
  }

  function selectPair(i: number) {
    if (i === pairIdx) return;
    pairIdx = i;
    restartWithNewSequence();
  }

  function selectPattern(id: PatternId) {
    if (id === patternId) return;
    patternId = id;
    pattern = PATTERNS[id];
    renderArrows();
    restartWithNewSequence();
  }

  function restartWithNewSequence() {
    const wasRunning = !!controller?.running;
    shown = chordsNow()[0];
    view?.showChord(CHORDS[shown]);
    renderControls();
    if (wasRunning) begin();
  }

  /** Genjreng: panah dan getar senar dijadwalkan di waktu audio yang sama dengan bunyinya. */
  function strumVisual(v: GuitarView, name: ChordName, dir: 'D' | 'U', when: number) {
    v.strumArrow(dir, when);
    const notes = soundingNotes(CHORDS[name]);
    if (dir === 'D') {
      notes.forEach((n, k) => v.vibrate(n.idx, n.fret, when + k * DOWN_GAP_S));
    } else {
      notes
        .filter((n) => n.idx >= UP_LOWEST_IDX)
        .reverse()
        .forEach((n, k) => v.vibrate(n.idx, n.fret, when + k * UP_GAP_S));
    }
  }

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const e = ctx.engine;
    queue.flush(e.ctx.currentTime - e.outputLatency());
  };

  async function acquireLock(): Promise<void> {
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinel> } }).wakeLock;
    if (!wl) return;
    try {
      const s = await wl.request('screen');
      if (!alive || !controller?.running) void s.release().catch(() => {});
      else {
        void lock?.release().catch(() => {});
        lock = s;
      }
    } catch {
      // diabaikan: layar mungkin padam sendiri
    }
  }

  function releaseLock() {
    const s = lock;
    lock = null;
    void s?.release().catch(() => {});
  }

  function stopPractice() {
    session++;
    controller?.stop();
    controller = null;
    cancelAnimationFrame(raf);
    raf = 0;
    voice?.stopAll();
    queue.flush(Infinity);
    countIn.show(null);
    setActiveCell(null);
    nextLabel.classList.remove('pulse');
    if (alive) renderControls();
  }

  /** Dipanggil dari ketukan: unlock() dulu tanpa await di depannya (aturan iOS). */
  function begin() {
    if (controller?.running) stopPractice();
    const unlocking = ctx.engine.unlock();
    shown = chordsNow()[0];
    view?.showChord(CHORDS[shown]);
    renderControls();
    voice = ctx.getVoice();
    const v = voice;
    const mine = ++session;
    const spec = { chords: chordsNow(), pattern };
    const engine = ctx.engine;
    const c = new PracticeController(
      spec,
      {
        clock: () => engine.ctx.currentTime,
        timers: window,
        strum: (name, dir, when) => {
          v.strum(CHORDS[name], dir, when);
          if (view) strumVisual(view, name, dir, when);
        },
        tick: (when, accent) => scheduleTick(engine, when, accent),
        atVisual: (when, fn) => queue.push(when, fn),
        wakeLock: { acquire: acquireLock, release: releaseLock },
      },
      {
        onCountIn: (n) => {
          countIn.show(n);
          flash.flash(false);
        },
        onCell: (info) => {
          countIn.show(null);
          setActiveCell(info.cell % CELLS_PER_BAR);
          if (mode !== 'pola' && info.beat === 0 && info.half === 0) {
            shown = info.chord;
            view?.showChord(CHORDS[shown]);
            chordName.textContent = shown;
          }
          if (mode !== 'pola') renderNext(info.showNext, info.nextChord);
          if (info.tick) flash.flash(info.accent);
        },
        onBarsCompleted: (bars) => {
          if (bars >= DONE_AFTER_BARS) ctx.progress.markDone(progressKey);
        },
      },
    );
    controller = c;
    void (async () => {
      try {
        await unlocking;
      } catch {
        // pemutaran berikutnya mencoba lagi
      }
      if (!alive || mine !== session) return;
      c.start(bpm, exampleSound);
      if (!raf) raf = requestAnimationFrame(frame);
      renderControls();
    })();
  }

  const offHidden = onPageHidden(() => {
    if (controller) stopPractice();
  });

  renderControls();

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset(mode === 'pola' ? 'body' : 'neck');
    v.mount(holder);
    v.showChord(CHORDS[shown]);
  });

  return () => {
    alive = false;
    offHidden();
    stopPractice();
    flash.dispose();
    countIn.el.remove();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
  };
};

export const mount: ScreenMount = strumLessonScreen('pola');
