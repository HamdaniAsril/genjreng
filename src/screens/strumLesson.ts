import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import type { GuitarVoice } from '../audio/guitarVoice';
import { scheduleTick } from '../audio/metronome';
import { VisualQueue } from '../audio/scheduler';
import { COMMON, STRUM_LESSON } from '../copy';
import type { GuitarView } from '../guitar/view';
import { MAX_BPM, MIN_BPM, PracticeController } from '../lesson/practice';
import { CELLS_PER_BAR } from '../lesson/timeline';
import { CHORDS, CHORD_ORDER, soundingNotes, type ChordName } from '../music/chords';
import { PATTERNS, type PatternId } from '../music/patterns';
import { beatFlash, bigButton, countInOverlay } from '../ui/components';

const TEMPO_STEP = 5;
const DONE_AFTER_BARS = 8;
const DOWN_GAP_S = 0.016;
const UP_GAP_S = 0.0128;
const UP_LOWEST_IDX = 2;

/** Kunci yang sedang dipilih diganti saat berjalan: latihan dimulai ulang dengan hitung mundur baru (satu pengendali per mulai). */
export const mount: ScreenMount = (root, ctx, params) => {
  const patternId: PatternId = params.pattern === 'pola' ? 'pola' : 'turun';
  if (params.pattern !== patternId) {
    location.replace('#/genjreng/pola/turun');
    return () => {};
  }
  const pattern = PATTERNS[patternId];
  const progressKey = patternId === 'pola' ? 'genjreng:pola' : 'genjreng:turun';

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;
  let controller: PracticeController | null = null;
  let chord: ChordName = 'Em';
  let bpm = ctx.settings.get().tempo;
  let exampleSound = ctx.settings.get().exampleSound;
  let session = 0;
  let raf = 0;
  let lock: WakeLockSentinel | null = null;
  const queue = new VisualQueue();

  const main = document.createElement('main');
  main.className = 'screen strum-lesson';
  const h1 = document.createElement('h1');
  h1.textContent = STRUM_LESSON.title[patternId];
  const chordName = document.createElement('p');
  chordName.className = 'strum-chord';
  const holder = document.createElement('div');

  const grid = document.createElement('ol');
  grid.className = 'strum-grid';
  grid.setAttribute('aria-label', STRUM_LESSON.gridAria);
  const cellEls = pattern.cells.map((stroke, i) => {
    const li = document.createElement('li');
    li.className = 'strum-cell';
    const arrow = document.createElement('span');
    arrow.textContent = stroke === 'D' ? '↓' : stroke === 'U' ? '↑' : '';
    const small = document.createElement('small');
    small.textContent = STRUM_LESSON.beatLabels[i];
    li.append(arrow, small);
    return li;
  });
  grid.append(...cellEls);

  const chordRow = document.createElement('div');
  chordRow.className = 'checker-buttons';
  chordRow.setAttribute('role', 'group');
  chordRow.setAttribute('aria-label', STRUM_LESSON.chordLabel);
  const chordBtns = CHORD_ORDER.map((n) => {
    const b = bigButton(n, () => selectChord(n));
    b.classList.add('toggle');
    return b;
  });
  chordRow.append(...chordBtns);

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
    h1, chordName, holder, grid, chordRow, tempoRow, exampleBtn, startBtn,
    bigButton(COMMON.back, () => ctx.navigate('#/')),
  );
  document.body.append(flash.el, countIn.el);
  root.replaceChildren(main);

  function renderControls() {
    const running = !!controller?.running;
    chordName.textContent = chord;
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
    view?.showChord(CHORDS[n]);
    const wasRunning = !!controller?.running;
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
    if (alive) renderControls();
  }

  /** Dipanggil dari ketukan: unlock() dulu tanpa await di depannya (aturan iOS). */
  function begin() {
    if (controller?.running) stopPractice();
    const unlocking = ctx.engine.unlock();
    voice = ctx.getVoice();
    const v = voice;
    const mine = ++session;
    const spec = { chords: [chord] as const, pattern };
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
    v.setPreset('body');
    v.mount(holder);
    v.showChord(CHORDS[chord]);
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
