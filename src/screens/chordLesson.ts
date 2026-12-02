import type { ScreenMount } from '../app/router';
import { playTick, tickNoteHz } from '../audio/tick';
import type { GuitarVoice } from '../audio/guitarVoice';
import type { GuitarView } from '../guitar/view';
import { CHORD_LESSON } from '../copy';
import { CHORDS, CHORD_KINDS, CHORD_ROOTS, chordOf, soundingNotes, splitChord, type ChordKind, type ChordName, type ChordRoot, chordHash } from '../music/chords';
import { chordLegend } from '../ui/chordLegend';
import { iconSvg } from '../ui/icons';
import { introPopup } from '../ui/introPopup';
import { pageHead } from '../ui/pageHead';
import { ScrollPicker } from '../ui/scrollPicker';
import { attachGuitarTouch } from '../ui/guitarTouch';

const STRUM_GAP_S = 0.016;
const STRUM_AT_S = 0.05;
const ARPEGGIO_AT_S = 1.4;
const ARPEGGIO_STEP_S = 0.38;

/** Menu Belajar Chord (`#/chord`): langsung membuka kunci terakhir yang dipelajari (pertama kali: Em). */
export const mountLast: ScreenMount = (_root, ctx) => {
  location.replace(chordHash(ctx.settings.get().lastChord));
  return () => {};
};

/**
 * Belajar Chord, tepat satu layar tanpa gulir: judul (+ tautan Buku Chord), dua slider (nada dasar A–G#, lalu
 * variasinya) dalam satu pita dengan satu pil penanda, gitar (leher) yang ukurannya menyesuaikan sisa tinggi layar
 * dengan tombol putar bulat di pojok kanan bawahnya, lalu legenda di dasar layar. Ganti kunci lewat slider terjadi di
 * tempat (alamat ikut berganti tanpa memuat ulang halaman). Kembali = layar utama.
 */
export const mount: ScreenMount = (root, ctx, params) => {
  if (!Object.prototype.hasOwnProperty.call(CHORDS, params.name)) {
    location.replace('#/chord/Em');
    return () => {};
  }
  let name = params.name as ChordName;
  let chord = CHORDS[name];
  if (ctx.settings.get().lastChord !== name) ctx.settings.set({ lastChord: name });

  let alive = true;
  let view: GuitarView | null = null;
  let voice: GuitarVoice | null = null;

  const main = document.createElement('main');
  main.className = 'screen chord-lesson';
  document.documentElement.classList.add('no-scroll');

  // Tautan kecil ke Buku Chord tepat di bawah judul.
  const library = document.createElement('button');
  library.type = 'button';
  library.className = 'title-link';
  library.setAttribute('aria-label', CHORD_LESSON.libraryAria);
  library.innerHTML = `<span>${CHORD_LESSON.library}</span>${iconSvg('chevron', 14, 2.6)}`;
  library.addEventListener('click', () => ctx.navigate('#/buku-chord'));
  const header = pageHead({ title: CHORD_LESSON.title, onBack: () => ctx.navigate('#/'), below: library });

  // Dua slider: nada dasar (A, A#, …, G#), lalu variasinya. Yang masuk pil di tengah = terpilih.
  // Bunyi klik tiap pilihan lewat di tengah; slider nada dasar ikut membunyikan nada kecil setinggi nada itu.
  const unlockSound = () => void ctx.engine.unlock().catch(() => {});
  const kindItems = (r: ChordRoot) =>
    CHORD_KINDS.map((k) => ({ value: k.id, label: chordOf(r, k.id), sub: CHORD_LESSON.kinds[k.id] }));
  let { root: noteRoot, kind } = splitChord(name);
  const rootPicker = new ScrollPicker<ChordRoot>({
    items: CHORD_ROOTS.map((r) => ({ value: r, label: r })),
    value: noteRoot,
    ariaLabel: CHORD_LESSON.rootLabel,
    className: 'picker-roots',
    onTouch: unlockSound,
    onTick: (r) => playTick(ctx.engine, tickNoteHz(CHORD_ROOTS.indexOf(r))),
    onChange: (r) => {
      noteRoot = r;
      kindPicker.setItems(kindItems(noteRoot), kind);
      selectChord(chordOf(noteRoot, kind));
    },
  });
  const kindPicker = new ScrollPicker<ChordKind>({
    items: kindItems(noteRoot),
    value: kind,
    ariaLabel: CHORD_LESSON.kindLabel,
    className: 'picker-kinds',
    onTouch: unlockSound,
    onTick: () => playTick(ctx.engine),
    onChange: (k) => {
      kind = k;
      selectChord(chordOf(noteRoot, kind));
    },
  });
  const pickers = document.createElement('div');
  pickers.className = 'picker-panel';
  pickers.append(rootPicker.el, kindPicker.el);

  // Gitar mengisi sisa tinggi layar; tombol putar (Dengarkan) bulat di pojok kanan bawah leher.
  const holder = document.createElement('div');
  holder.className = 'lesson-guitar';
  const neck = document.createElement('div');
  neck.className = 'lesson-neck';
  const listen = document.createElement('button');
  listen.type = 'button';
  listen.className = 'listen-btn';
  listen.setAttribute('aria-label', CHORD_LESSON.listen);
  listen.innerHTML = iconSvg('play', 30, 2);
  listen.addEventListener('click', () => {
    const unlocking = ctx.engine.unlock();
    void play(unlocking);
  });
  neck.append(listen);
  holder.append(neck);

  // Petunjuk kalau suara belum keluar (kosong = tidak memakan tempat).
  const note = document.createElement('p');
  note.className = 'listen-note';
  note.setAttribute('role', 'status');

  const legend = chordLegend({ leftHanded: ctx.settings.get().leftHanded });

  // Genjreng dan petik manual di gambar leher (src/ui/guitarTouch.ts): usap = genjreng, ketuk = petik satu senar.
  const detachTouch = attachGuitarTouch({
    el: neck,
    engine: ctx.engine,
    leftHanded: () => ctx.settings.get().leftHanded,
    chord: () => chord,
    getVoice: () => (voice = ctx.getVoice()),
    view: () => view,
    ignore: (t) => !!t.closest('.listen-btn'),
  });

  main.append(header, pickers, holder, note, legend);
  root.replaceChildren(main);

  async function play(unlocking: Promise<unknown>): Promise<void> {
    try {
      await unlocking;
    } catch {
      return;
    }
    if (!alive) return;
    note.textContent = ctx.engine.running ? '' : CHORD_LESSON.noSound;
    if (!ctx.engine.running) {
      const c = ctx.engine.ctx;
      const clear = () => {
        if (c.state !== 'running') return;
        if (note.textContent === CHORD_LESSON.noSound) note.textContent = '';
        c.removeEventListener('statechange', clear);
      };
      c.addEventListener('statechange', clear);
    }
    const v = (voice = ctx.getVoice());
    v.stopAll();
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

  /** Ganti kunci di tempat (dari slider): gambar, alamat, kunci terakhir. */
  function selectChord(n: ChordName) {
    if (n === name) return;
    name = n;
    chord = CHORDS[n];
    ctx.settings.set({ lastChord: n });
    history.replaceState(null, '', chordHash(n));
    voice?.stopAll();
    view?.showChord(chord);
  }

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset('neck');
    v.mount(neck);
    neck.append(listen); // tombol di atas gambar
    v.showChord(chord);
  });

  // Pengantar cara membaca gambar kunci: sekali, saat pertama kali membuka Belajar Chord.
  let pop: ReturnType<typeof introPopup> | null = null;
  if (!ctx.progress.isDone('pengantar')) {
    pop = introPopup(() => {
      ctx.progress.markDone('pengantar');
      pop = null;
    });
    main.append(pop.el);
  }

  return () => {
    alive = false;
    document.documentElement.classList.remove('no-scroll');
    detachTouch();
    rootPicker.dispose();
    kindPicker.dispose();
    pop?.close();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
    voice?.stopAll();
  };
};
