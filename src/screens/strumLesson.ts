import type { ScreenMount } from '../app/router';
import type { ProgressKey } from '../app/storage';
import { onPageHidden } from '../app/pageHidden';
import type { GuitarVoice } from '../audio/guitarVoice';
import { scheduleTick } from '../audio/metronome';
import { VisualQueue } from '../audio/scheduler';
import { playTick } from '../audio/tick';
import { STRUM_LESSON } from '../copy';
import { renderChordCardSvg } from '../guitar/chordCard';
import type { GuitarView } from '../guitar/view';
import { MAX_BPM, MIN_BPM, PracticeController } from '../lesson/practice';
import { BASIC_CHORD_ORDER, CHORDS, soundingNotes, type ChordName } from '../music/chords';
import { COMBO_PRESETS, replaceComboChord } from '../music/combos';
import { PATTERNS, PATTERN_ORDER, type PatternId } from '../music/patterns';
import { countInOverlay } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { openChordSheet } from '../ui/chordSheet';
import { attachGuitarTouch } from '../ui/guitarTouch';
import { pageHead } from '../ui/pageHead';
import { ScrollPicker } from '../ui/scrollPicker';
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
 * Belajar Genjreng, tepat satu layar tanpa gulir. Bagian atas untuk DILIHAT, bagian bawah untuk DISENTUH jempol:
 *   1. gitar (badan, tempat tangan menggenjreng) dengan contekan posisi jari kunci yang "ditempel" di pojoknya;
 *   2. kartu pola genjreng yang bisa digeser (tiap kartu = nama, cara tulis, dan jalur tangannya sendiri, jadi bentuk
 *      polanya terlihat sebelum dipilih); jalur di kartu tengah itulah yang berjalan saat latihan;
 *   3. kartu kombinasi kunci yang bisa digeser (siap pakai, mis. G–D–Em–C; satu birama per kunci, berulang); kunci di
 *      kartu tengah bisa diketuk untuk diganti lewat lembar pilih kunci; kunci yang sedang dimainkan menyala;
 *   4. tempo dan tombol Mulai di dasar layar.
 * Ganti satu kunci di kombinasi saat berjalan = genjrengan langsung berlanjut (kunci baru dimainkan saat gilirannya).
 * Ganti pola atau kartu kombinasi saat berjalan = juga tanpa hitung mundur: mulai di ketukan berikutnya sebagai
 * birama baru, dari kunci pertama kombinasi.
 */
export const mount: ScreenMount = (root, ctx) => {
  let patternId: PatternId = ctx.settings.get().strumPattern;
  let pattern = PATTERNS[patternId];
  let combos = ctx.settings.get().strumCombos;
  let comboIndex = ctx.settings.get().strumCombo;
  /** Kunci yang tampil di gitar dan contekan. */
  let chord: ChordName = combos[comboIndex][0];
  /** Kunci ke-berapa di kombinasi yang sedang dimainkan dan yang berikutnya (-1 = tidak ada). */
  let playingSlot = -1;
  let nextSlot = -1;
  /** Lembar pilih kunci yang sedang terbuka. */
  let sheet: { close(): void } | null = null;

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
  document.documentElement.classList.add('no-scroll');
  const leftHanded = ctx.settings.get().leftHanded;
  const head = pageHead({ title: STRUM_LESSON.title, onBack: () => ctx.navigate('#/') });
  const unlockSound = () => void ctx.engine.unlock().catch(() => {});
  /** Klik slider hanya saat diam: selama latihan, genjrengan dan metronom sudah cukup ramai. */
  const tickIfIdle = (hz?: number) => {
    if (!controller?.running) playTick(ctx.engine, hz);
  };

  // 1. Gitar selebar layar mengisi sisa tinggi, duduk di dasar panggung. Contekan kunci (diagram seperti kartu Buku
  // Chord) ditempel selotip di pojok atas panggung, di sisi leher, sedikit menumpuk gitar: tampilan badan tidak
  // memperlihatkan fret 1–4, jadi posisi jari dibaca dari sini.
  const stage = document.createElement('div');
  stage.className = `strum-stage${leftHanded ? ' lh' : ''}`;
  const holder = document.createElement('div');
  holder.className = 'strum-guitar';
  const sticker = document.createElement('div');
  sticker.className = 'chord-sticker';
  sticker.setAttribute('role', 'img');
  const stickerName = document.createElement('span');
  stickerName.className = 'chord-sticker-name';
  const stickerSvg = document.createElement('div');
  stickerSvg.className = 'chord-sticker-svg';
  sticker.append(stickerName, stickerSvg);
  stage.append(holder, sticker);
  // Gitar bisa digenjreng manual (usap melintasi senar) dan dipetik satu per satu (ketuk dekat senar), dengan posisi
  // jari kunci yang sedang tampil, juga sambil latihan berjalan (src/ui/guitarTouch.ts).
  const detachTouch = attachGuitarTouch({
    el: holder,
    engine: ctx.engine,
    leftHanded: () => leftHanded,
    chord: () => CHORDS[chord],
    getVoice: () => (voice ??= ctx.getVoice()),
    view: () => view,
  });
  function renderSticker() {
    stickerName.textContent = chord;
    stickerSvg.innerHTML = renderChordCardSvg(CHORDS[chord], { leftHanded, fretNumbers: true });
    sticker.setAttribute('aria-label', STRUM_LESSON.stickerAria(chord));
  }

  // 2. Kartu pola: geser ke kiri-kanan tanpa ujung (atau ketuk kartu yang mengintip di sebelahnya). Jalur tangan: gelombang naik-turun yang
  // memotong senar di tiap setengah ketukan, bola emas = tangan. Semua jalur selebar pola 4 ketukan.
  const lanes = new Map<PatternId, StrumLane>();
  const maxCells = Math.max(...PATTERN_ORDER.map((id) => PATTERNS[id].cells.length));
  const deck = new ScrollPicker<PatternId>({
    items: PATTERN_ORDER.map((id) => {
      const lane = new StrumLane();
      lane.setPattern(PATTERNS[id].cells, maxCells);
      lanes.set(id, lane);
      const { name, notation } = STRUM_LESSON.patterns[id];
      return { value: id, label: name, sub: notation, node: lane.el };
    }),
    value: patternId,
    ariaLabel: STRUM_LESSON.patternLabel,
    className: 'picker-deck',
    loop: true,
    onTouch: unlockSound,
    onTick: () => tickIfIdle(),
    onChange: (id) => selectPattern(id),
  });
  let lane = lanes.get(patternId)!;
  const deckWrap = document.createElement('div');
  deckWrap.className = 'strum-deck';
  deckWrap.append(deck.el);
  /** Sel yang sedang berbunyi (-1 = tidak berjalan / hitung mundur) dan kapan sel itu mulai (performance.now). */
  let headCell = -1;
  let headStart = 0;

  // 3. Kartu kombinasi kunci: geser tanpa ujung seperti kartu pola. Isinya tombol kunci berurutan (satu birama per
  // kunci); kunci di kartu yang terpilih bisa diketuk untuk diganti, kunci di kartu sebelah = memilih kartu itu.
  // Tiap salinan kartu (mode loop) punya tombolnya sendiri; semuanya diperbarui bersama.
  const chipSets: HTMLButtonElement[][][] = COMBO_PRESETS.map(() => []);
  function comboRow(ci: number, main: boolean): HTMLElement {
    const row = document.createElement('div');
    row.className = 'combo-row';
    const chips = COMBO_PRESETS[ci].map((_, slot) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'combo-chip';
      b.dataset.main = String(main);
      b.addEventListener('click', () => {
        if (ci === comboIndex) editChord(slot);
      });
      return b;
    });
    row.append(...chips);
    chipSets[ci].push(chips);
    return row;
  }
  const comboDeck = new ScrollPicker<string>({
    items: COMBO_PRESETS.map((_, ci) => ({ value: String(ci), label: STRUM_LESSON.comboName(ci), node: (main: boolean) => comboRow(ci, main) })),
    value: String(comboIndex),
    ariaLabel: STRUM_LESSON.comboLabel,
    className: 'picker-deck picker-combos',
    itemTag: 'div',
    loop: true,
    onTouch: unlockSound,
    onTick: () => tickIfIdle(),
    onChange: (v) => selectCombo(Number(v)),
  });
  // Keterangan kecil di bawah kartu: kunci di kartu bisa diganti sendiri.
  const comboHint = document.createElement('p');
  comboHint.className = 'combo-hint';
  comboHint.textContent = STRUM_LESSON.comboHint;
  comboHint.setAttribute('aria-hidden', 'true'); // pembaca layar sudah mendengar "Ketuk untuk mengganti" di tiap kunci
  const comboWrap = document.createElement('div');
  comboWrap.className = 'strum-deck';
  comboWrap.append(comboDeck.el, comboHint);

  /** Isi dan tanda tombol kunci: nama, yang sedang dimainkan (emas), yang berikutnya (garis emas). */
  function renderChips() {
    chipSets.forEach((sets, ci) => {
      const current = ci === comboIndex;
      for (const chips of sets) {
        chips.forEach((b, slot) => {
          const name = combos[ci][slot];
          b.textContent = name;
          b.setAttribute('aria-label', current ? STRUM_LESSON.chipAria(slot, name) : name);
          b.classList.toggle('on', current && slot === playingSlot);
          b.classList.toggle('next', current && slot === nextSlot);
          b.tabIndex = current && b.dataset.main === 'true' ? 0 : -1;
        });
      }
    });
  }

  /** Tampilkan kunci ini di gitar dan contekan. */
  function showChord(n: ChordName) {
    chord = n;
    view?.showChord(CHORDS[n]);
    renderSticker();
  }

  // 4. Panel kendali di dasar layar: tempo (− angka +) di kiri, tombol Mulai bundar besar di kanan.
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

  const countIn = countInOverlay();

  main.append(head, stage, deckWrap, comboWrap, transport);
  document.body.append(countIn.el);
  root.replaceChildren(main);

  function renderControls() {
    const running = !!controller?.running;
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

  /** Pilih kartu kombinasi. Saat berjalan: lanjut tanpa hitung mundur, dari kunci pertamanya di ketukan berikutnya. */
  function selectCombo(ci: number) {
    if (ci === comboIndex) return;
    comboIndex = ci;
    ctx.settings.set({ strumCombo: ci });
    controller?.setCombo(combos[ci]);
    if (!controller?.running) showChord(combos[ci][0]);
    renderChips();
  }

  /** Ganti kunci ke-`slot` di kartu terpilih lewat lembar pilih kunci (24 kunci dasar). */
  function editChord(slot: number) {
    const ci = comboIndex;
    const name = combos[ci][slot];
    sheet = openChordSheet({
      title: STRUM_LESSON.sheetTitle(slot, name),
      value: name,
      chords: BASIC_CHORD_ORDER,
      host: main,
      onPick: (n) => {
        combos = replaceComboChord(combos, ci, slot, n);
        ctx.settings.set({ strumCombos: combos });
        // Saat berjalan: kunci baru dimainkan saat gilirannya, tanpa berhenti. Saat diam: langsung terlihat di gitar.
        if (ci === comboIndex) controller?.setChords(combos[ci]);
        if (!controller?.running) showChord(n);
        renderChips();
      },
    });
  }

  function selectPattern(id: PatternId) {
    if (id === patternId) return;
    setActiveCell(null); // jalur pola lama berhenti
    patternId = id;
    pattern = PATTERNS[id];
    lane = lanes.get(id)!;
    ctx.settings.set({ strumPattern: id });
    controller?.setPattern(pattern); // saat berjalan: lanjut tanpa hitung mundur, pola baru mulai di ketukan berikutnya
    renderControls();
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
    playingSlot = -1;
    nextSlot = -1;
    if (alive) {
      renderChips();
      showChord(combos[comboIndex][0]);
      renderControls();
    }
  }

  /** Dipanggil dari ketukan: unlock() dulu tanpa await di depannya (aturan iOS). */
  function begin() {
    if (controller?.running) stopPractice();
    const unlocking = ctx.engine.unlock();
    showChord(combos[comboIndex][0]);
    renderControls();
    voice = ctx.getVoice();
    const v = voice;
    const mine = ++session;
    const spec = { chords: combos[comboIndex], pattern };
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
          setActiveCell(null);
        },
        onCell: (info) => {
          countIn.show(null);
          // Sel pola lama yang masih berbunyi sesudah kartu digeser tidak ditampilkan di jalur pola baru.
          if (info.pattern === patternId) setActiveCell(info.cell % PATTERNS[info.pattern].cells.length);
          // Kunci yang sedang dimainkan menyala; di ketukan terakhir birama, kunci berikutnya ikut ditandai.
          if (info.chord !== chord) showChord(info.chord);
          const n = combos[comboIndex].length;
          const next = info.showNext ? (info.chordIndex + 1) % n : -1;
          if (info.chordIndex !== playingSlot || next !== nextSlot) {
            playingSlot = info.chordIndex;
            nextSlot = next;
            renderChips();
          }
        },
        onBarsCompleted: (bars, id) => {
          if (bars >= DONE_AFTER_BARS) ctx.progress.markDone(`genjreng:${id}` satisfies ProgressKey);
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

  renderSticker();
  renderChips();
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
    document.documentElement.classList.remove('no-scroll');
    offHidden();
    stopPractice();
    sheet?.close();
    detachTouch();
    deck.dispose();
    comboDeck.dispose();
    countIn.el.remove();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
  };
};
