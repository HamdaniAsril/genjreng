import type { ScreenMount } from '../app/router';
import type { ProgressKey } from '../app/storage';
import { onPageHidden } from '../app/pageHidden';
import type { GuitarVoice } from '../audio/guitarVoice';
import { scheduleTick } from '../audio/metronome';
import { VisualQueue } from '../audio/scheduler';
import { STRUM_LESSON } from '../copy';
import type { GuitarView } from '../guitar/view';
import { MAX_BPM, MIN_BPM, PracticeController } from '../lesson/practice';
import { CHORDS, CHORD_ORDER, soundingNotes, type ChordName } from '../music/chords';
import { PAIRS, PATTERNS, PATTERN_ORDER, RANGKAIAN, type PatternId } from '../music/patterns';
import { beatFlash, bigButton, countInOverlay } from '../ui/components';
import { pageHead, titlePicker } from '../ui/pageHead';

const TEMPO_STEP = 5;
const DONE_AFTER_BARS = 8;
const DOWN_GAP_S = 0.016;
const UP_GAP_S = 0.0128;
const UP_LOWEST_IDX = 2;

/** Latihan pindah kunci: empat pasangan, lalu rangkaian G–D–Em–C. Satu birama per kunci. */
const SEQUENCES: readonly (readonly ChordName[])[] = [...PAIRS, RANGKAIAN];

/** Yang sedang dilatih: satu kunci, atau satu rangkaian pindah kunci. */
type Pick = { kind: 'chord'; name: ChordName } | { kind: 'seq'; idx: number };

/** Alamat lama (daftar latihan versi pertama) → layar genjreng. */
export const redirectToStrum: ScreenMount = () => {
  location.replace('#/genjreng');
  return () => {};
};

/**
 * Belajar Genjreng: langsung ke gitar. Pilih pola genjreng di bawah judul (daftar dengan cara tulisnya), pilih satu kunci atau
 * rangkaian pindah kunci, lalu Mulai. Pilihan diganti saat berjalan: latihan dimulai ulang dengan hitung mundur baru
 * (satu pengendali per mulai).
 */
export const mount: ScreenMount = (root, ctx) => {
  let patternId: PatternId = ctx.settings.get().strumPattern;
  let pattern = PATTERNS[patternId];
  let pick: Pick = { kind: 'chord', name: 'Em' };

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;
  let controller: PracticeController | null = null;
  const chordsNow = (): readonly ChordName[] => (pick.kind === 'chord' ? [pick.name] : SEQUENCES[pick.idx]);
  const progressKey = (): ProgressKey =>
    pick.kind === 'chord' ? `genjreng:${patternId}` : pick.idx < PAIRS.length ? 'genjreng:pindah' : 'genjreng:rangkaian';
  /** Satu kunci: lubang suara dan panah genjreng. Pindah kunci: leher, supaya perpindahan jari terlihat. */
  const presetNow = () => (pick.kind === 'chord' ? 'body' : 'neck');
  let shown: ChordName = chordsNow()[0];
  let bpm = ctx.settings.get().tempo;
  let exampleSound = ctx.settings.get().exampleSound;
  let session = 0;
  let raf = 0;
  let lock: WakeLockSentinel | null = null;
  const queue = new VisualQueue();

  const main = document.createElement('main');
  main.className = 'screen strum-lesson';
  // Pola genjreng di bawah judul, sama seperti jenis setem di layar setem. Daftar pilihannya menyertakan cara tulis.
  const patternPick = titlePicker({
    options: PATTERN_ORDER.map((id) => {
      const { name, notation } = STRUM_LESSON.patterns[id];
      return { value: id, label: name, optionLabel: STRUM_LESSON.patternOption(name, notation) };
    }),
    value: patternId,
    ariaLabel: STRUM_LESSON.patternLabel,
    onChange: (id) => selectPattern(id),
  });
  const head = pageHead({ title: STRUM_LESSON.title, onBack: () => ctx.navigate('#/'), below: patternPick.el });
  const nextLabel = document.createElement('p');
  nextLabel.className = 'strum-next';
  const holder = document.createElement('div');
  holder.className = 'strum-guitar';

  const groupLabel = (text: string, id: string) => {
    const p = document.createElement('p');
    p.className = 'strum-group-label';
    p.id = id;
    p.textContent = text;
    return p;
  };

  const grid = document.createElement('ol');
  grid.className = 'strum-grid';
  let cellEls: HTMLLIElement[] = [];
  /** Baris panah: satu sel per setengah ketukan (8 untuk 4 ketukan, 6 untuk Waltz). */
  function buildGrid() {
    grid.setAttribute('aria-label', STRUM_LESSON.gridAria(pattern.cells.length));
    grid.style.gridTemplateColumns = `repeat(${pattern.cells.length}, minmax(0, 1fr))`;
    cellEls = pattern.cells.map((stroke, i) => {
      const li = document.createElement('li');
      li.className = 'strum-cell';
      const arrow = document.createElement('span');
      arrow.textContent = stroke === 'D' ? '↓' : stroke === 'U' ? '↑' : '';
      li.append(arrow);
      if (i % 2 === 0) {
        // Ketukan: angka kecil di pojok kiri atas.
        const small = document.createElement('small');
        small.textContent = STRUM_LESSON.beatNumber(i / 2);
        li.append(small);
      }
      if (!stroke) {
        // Tanpa pukulan (ketukan atau "dan"): tanda – di tengah sel.
        arrow.textContent = STRUM_LESSON.rest;
        arrow.className = 'strum-rest';
      }
      return li;
    });
    grid.replaceChildren(...cellEls);
  }
  buildGrid();

  const chordRow = document.createElement('div');
  chordRow.className = 'checker-buttons chord-picks';
  chordRow.setAttribute('role', 'group');
  chordRow.setAttribute('aria-labelledby', 'strum-chord-label');
  const chordBtns = CHORD_ORDER.map((n) => {
    const b = bigButton(n, () => selectPick({ kind: 'chord', name: n }));
    b.classList.add('toggle');
    return b;
  });
  chordRow.append(...chordBtns);

  const seqRow = document.createElement('div');
  seqRow.className = 'checker-buttons seq-picks';
  seqRow.setAttribute('role', 'group');
  seqRow.setAttribute('aria-labelledby', 'strum-seq-label');
  const seqBtns = SEQUENCES.map((cs, i) => {
    const b = bigButton(cs.join('–'), () => selectPick({ kind: 'seq', idx: i }));
    b.classList.add('toggle');
    return b;
  });
  seqRow.append(...seqBtns);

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
    head, holder, nextLabel, grid,
    groupLabel(STRUM_LESSON.chordLabel, 'strum-chord-label'), chordRow,
    groupLabel(STRUM_LESSON.sequenceLabel, 'strum-seq-label'), seqRow,
    tempoRow, exampleBtn, startBtn,
  );
  document.body.append(flash.el, countIn.el);
  root.replaceChildren(main);

  function renderControls() {
    const running = !!controller?.running;
    if (!running || !nextLabel.classList.contains('pulse')) renderNext(false);
    chordBtns.forEach((b, i) => {
      const on = pick.kind === 'chord' && CHORD_ORDER[i] === pick.name;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    seqBtns.forEach((b, i) => {
      const on = pick.kind === 'seq' && pick.idx === i;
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

  function selectPick(p: Pick) {
    if (JSON.stringify(p) === JSON.stringify(pick)) return;
    pick = p;
    view?.setPreset(presetNow());
    restartWithNewSequence();
  }

  function selectPattern(id: PatternId) {
    if (id === patternId) return;
    patternId = id;
    pattern = PATTERNS[id];
    ctx.settings.set({ strumPattern: id });
    setActiveCell(null);
    buildGrid();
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
    const multi = spec.chords.length > 1;
    const key = progressKey();
    const per = pattern.cells.length;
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
          setActiveCell(info.cell % per);
          if (multi && info.beat === 0 && info.half === 0) {
            shown = info.chord;
            view?.showChord(CHORDS[shown]);
          }
          if (multi) renderNext(info.showNext, info.nextChord);
          if (info.tick) flash.flash(info.accent);
        },
        onBarsCompleted: (bars) => {
          if (bars >= DONE_AFTER_BARS) ctx.progress.markDone(key);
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
    v.setPreset(presetNow());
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
