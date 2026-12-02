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
import { PATTERNS, PATTERN_ORDER, type PatternId } from '../music/patterns';
import { beatFlash, bigButton, countInOverlay } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { pageHead, titlePicker } from '../ui/pageHead';
import { StrumLane } from '../ui/strumLane';

const TEMPO_STEP = 5;
const DONE_AFTER_BARS = 8;
const DOWN_GAP_S = 0.016;
const UP_GAP_S = 0.0128;
const UP_LOWEST_IDX = 2;

/** Alamat lama (daftar latihan versi pertama) → layar genjreng. */
export const redirectToStrum: ScreenMount = () => {
  location.replace('#/genjreng');
  return () => {};
};

/**
 * Belajar Genjreng: langsung ke gitar. Pilih pola genjreng di bawah judul (daftar dengan cara tulisnya), pilih kunci,
 * lalu Mulai. Ganti kunci saat berjalan = genjrengan langsung berlanjut dengan kunci baru (tanpa hitung mundur).
 * Ganti pola saat berjalan = mulai ulang dengan hitung mundur baru (satu pengendali per mulai).
 */
export const mount: ScreenMount = (root, ctx) => {
  let patternId: PatternId = ctx.settings.get().strumPattern;
  let pattern = PATTERNS[patternId];
  let chord: ChordName = 'Em';

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;
  let controller: PracticeController | null = null;
  let bpm = ctx.settings.get().tempo;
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
  const holder = document.createElement('div');
  holder.className = 'strum-guitar';


  // Jalur tangan: gelombang naik-turun yang memotong senar di tiap setengah ketukan, bola oranye = tangan.
  const lane = new StrumLane();
  const laneWrap = document.createElement('div');
  laneWrap.className = 'strum-lane-wrap';
  laneWrap.setAttribute('role', 'img');
  laneWrap.append(lane.el);
  /** Sel yang sedang berbunyi (-1 = tidak berjalan / hitung mundur) dan kapan sel itu mulai (performance.now). */
  let headCell = -1;
  let headStart = 0;
  function buildGrid() {
    const { name, notation } = STRUM_LESSON.patterns[patternId];
    laneWrap.setAttribute('aria-label', `${name}, ${notation}. ${STRUM_LESSON.gridAria(pattern.cells.length)}`);
    lane.setPattern(pattern.cells);
  }
  buildGrid();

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


  // Panel kendali tepat di bawah jalur tangan: tempo (− angka +) di kiri, tombol Mulai bundar besar di kanan.
  const tempoNum = document.createElement('span');
  tempoNum.className = 'tempo-num';
  const tempoUnit = document.createElement('span');
  tempoUnit.className = 'tempo-unit';
  tempoUnit.textContent = STRUM_LESSON.tempoUnit;
  const tempoValue = document.createElement('span');
  tempoValue.className = 'tempo-value';
  tempoValue.setAttribute('role', 'status');
  tempoValue.append(tempoNum, tempoUnit);
  const stepBtn = (text: string, aria: string, delta: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tempo-step';
    b.textContent = text;
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => setTempo(bpm + delta));
    return b;
  };
  const slower = stepBtn('−', STRUM_LESSON.slower, -TEMPO_STEP);
  const faster = stepBtn('+', STRUM_LESSON.faster, TEMPO_STEP);
  const tempoCtl = document.createElement('div');
  tempoCtl.className = 'tempo-ctl';
  tempoCtl.append(slower, tempoValue, faster);

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'play-btn';
  playBtn.addEventListener('click', () => (controller?.running ? stopPractice() : begin()));

  const transport = document.createElement('div');
  transport.className = 'strum-transport';
  transport.append(tempoCtl, playBtn);

  const flash = beatFlash();
  const countIn = countInOverlay();

  main.append(head, holder, laneWrap, transport, chordRow);
  document.body.append(flash.el, countIn.el);
  root.replaceChildren(main);

  function renderControls() {
    const running = !!controller?.running;
    chordBtns.forEach((b, i) => {
      const on = CHORD_ORDER[i] === chord;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    tempoNum.textContent = String(bpm);
    tempoValue.setAttribute('aria-label', STRUM_LESSON.tempo(bpm));
    slower.disabled = bpm <= MIN_BPM;
    faster.disabled = bpm >= MAX_BPM;
    playBtn.innerHTML = iconSvg(running ? 'stop' : 'play', 30, 2);
    playBtn.setAttribute('aria-label', running ? STRUM_LESSON.stop : STRUM_LESSON.start);
    playBtn.classList.toggle('on', running);
  }

  function setActiveCell(i: number | null) {
    lane.setActive(i);
    headCell = i ?? -1;
    headStart = performance.now();
    if (i === null) lane.setBall(null);
  }

  /** Bola (tangan) maju mulus sepanjang sel yang sedang berbunyi (setengah ketukan). */
  function movePlayhead() {
    if (headCell < 0) return;
    const within = Math.min(1, (performance.now() - headStart) / (30000 / bpm));
    lane.setBall(headCell + within);
  }

  function setTempo(v: number) {
    bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, v));
    ctx.settings.set({ tempo: bpm });
    controller?.setBpm(bpm);
    renderControls();
  }

  /** Saat berjalan: genjrengan berlanjut tanpa jeda, sel berikutnya sudah memakai kunci baru. */
  function selectChord(n: ChordName) {
    if (n === chord) return;
    chord = n;
    view?.showChord(CHORDS[chord]);
    controller?.setChords([chord]);
    renderControls();
  }

  function selectPattern(id: PatternId) {
    if (id === patternId) return;
    patternId = id;
    pattern = PATTERNS[id];
    ctx.settings.set({ strumPattern: id });
    setActiveCell(null);
    buildGrid();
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
    movePlayhead();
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
    view?.showChord(CHORDS[chord]);
    renderControls();
    voice = ctx.getVoice();
    const v = voice;
    const mine = ++session;
    const spec = { chords: [chord], pattern };
    const key: ProgressKey = `genjreng:${patternId}`;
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
          setActiveCell(null);
        },
        onCell: (info) => {
          countIn.show(null);
          setActiveCell(info.cell % per);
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
      c.start(bpm, true); // bunyi contoh selalu menyala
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
