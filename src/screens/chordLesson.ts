import type { ScreenMount } from '../app/router';
import { onPageHidden } from '../app/pageHidden';
import { playTunedChime } from '../audio/chime';
import type { GuitarVoice } from '../audio/guitarVoice';
import type { GuitarView } from '../guitar/view';
import { CHORD_CHECK, CHORD_LESSON } from '../copy';
import { StrumListener } from '../mic/chordCheck';
import { chromaFromSpectrum } from '../mic/chroma';
import { CHORDS, CHORD_ORDER, neighborChord, soundingNotes, type ChordName, type ChordShape, chordHash } from '../music/chords';
import { chordLegend } from '../ui/chordLegend';
import { iconButton, pageHead } from '../ui/pageHead';
import { bigButton } from '../ui/components';

const STRUM_GAP_S = 0.016;
const STRUM_AT_S = 0.05;
const ARPEGGIO_AT_S = 1.4;
const ARPEGGIO_STEP_S = 0.38;

const FRAME_MS = 40;
/** fftSize analyser spektrum di MicInput; getFloatFrequencyData mengisi fftSize/2 bin. */
const SPECTRUM_FFT = 8192;
/** Semua kunci yang bisa dikenali dari genjrengan. */
const ALL_CHORDS: readonly ChordShape[] = CHORD_ORDER.map((n) => CHORDS[n]);

function rmsOf(buf: Float32Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

/**
 * Halaman satu kunci: legenda, gitar dengan posisi jari, lalu [Dengarkan] [Cek genjreng] berdampingan.
 * Cek genjreng = mikrofon mendengarkan terus sampai Berhenti; tiap genjrengan, kunci yang terdengar tampil besar di
 * bawahnya. Cocok dengan kunci halaman ini → tosca + tanda sudah bisa di grid. Tidak yakin → diam.
 */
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

  let listening = false;
  let starting = false; // mic.start() belum selesai
  let session = 0; // naik setiap Berhenti/halaman tersembunyi/keluar: start yang selesai belakangan dimatikan
  let strum: StrumListener | null = null;
  let raf = 0;
  let lastFrameMs = 0;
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
  // Legenda tanda, sama dengan di Belajar Chord, tepat di bawah judul.
  const legend = chordLegend();

  // [Dengarkan] [Cek genjreng] berdampingan.
  const listen = bigButton(
    CHORD_LESSON.listen,
    () => {
      // Mendengarkan contoh menghentikan mikrofon dulu (aplikasi tidak bersuara selama mikrofon menyala).
      if (listening || starting) stopCheck();
      const unlocking = ctx.engine.unlock();
      void play(unlocking);
    },
    'utama',
  );
  const checkBtn = bigButton(CHORD_CHECK.strum, () => (listening || starting ? stopCheck() : begin()));
  checkBtn.classList.add('toggle');
  const buttons = document.createElement('div');
  buttons.className = 'lesson-actions';
  buttons.append(listen, checkBtn);

  // Pesan di bawah tombol: suara belum keluar, membuka mikrofon, "genjreng sekarang", atau masalah mikrofon.
  const note = document.createElement('p');
  note.className = 'listen-note';
  note.setAttribute('role', 'status');

  // Kunci yang terdengar dari genjrengan terakhir.
  const heard = document.createElement('div');
  heard.className = 'heard';
  heard.setAttribute('role', 'status');
  heard.hidden = true;
  const heardName = document.createElement('span');
  heardName.className = 'heard-name';
  const heardText = document.createElement('span');
  heardText.className = 'heard-text';
  heard.append(heardName, heardText);

  main.append(header, legend, holder, buttons, note, heard);
  root.replaceChildren(main);

  async function play(unlocking: Promise<unknown>): Promise<void> {
    try {
      await unlocking;
    } catch {
      return;
    }
    if (!alive) return;
    // Aplikasi tidak bersuara saat mikrofon mendengarkan (atau sedang dibuka).
    if (ctx.engine.micActive || listening || starting) return;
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

  function renderControls() {
    const on = listening || starting;
    checkBtn.textContent = on ? CHORD_CHECK.stop : CHORD_CHECK.strum;
    checkBtn.classList.toggle('on', on);
    checkBtn.setAttribute('aria-pressed', String(on));
  }

  function stopListening() {
    listening = false;
    starting = false;
    strum = null;
    cancelAnimationFrame(raf);
    raf = 0;
    mic.stop();
  }

  /** Berhenti, halaman tersembunyi, atau keluar: hentikan semuanya dan batalkan start yang belum selesai. */
  function stopCheck() {
    session++;
    stopListening();
    if (alive) {
      if (note.textContent !== CHORD_LESSON.noSound) note.textContent = '';
      renderControls();
    }
  }

  function begin() {
    if (starting) return;
    // unlock dan start dimulai tanpa await di antaranya, supaya iOS menganggap getUserMedia berasal dari ketukan.
    const unlocking = ctx.engine.unlock();
    const opening = mic.start();
    voice?.stopAll();
    starting = true;
    note.textContent = CHORD_CHECK.starting;
    renderControls();
    const mine = session;
    void (async () => {
      try {
        await unlocking;
      } catch {
        // mic.start melaporkan kegagalannya sendiri
      }
      const result = await opening;
      if (!alive || mine !== session) {
        if (result.ok) mic.stop();
        return;
      }
      starting = false;
      if (!result.ok && result.error === 'dibatalkan') return renderControls();
      if (document.visibilityState === 'hidden') return stopCheck();
      if (!result.ok) {
        stopListening();
        note.textContent = result.error === 'ditolak' ? CHORD_CHECK.denied : CHORD_CHECK.unavailable;
        return renderControls();
      }
      voice?.stopAll();
      listening = true;
      strum = new StrumListener(ALL_CHORDS);
      note.textContent = CHORD_CHECK.listening(name);
      renderControls();
      if (!raf) {
        lastFrameMs = 0;
        raf = requestAnimationFrame(frame);
      }
    })();
  }

  /** Satu genjrengan dikenali: tampilkan kuncinya; cocok dengan halaman ini → tosca dan tanda sudah bisa. */
  function onHeard(c: ChordShape) {
    const match = c.name === name;
    heard.hidden = false;
    heard.classList.toggle('match', match);
    heardName.textContent = c.name;
    heardText.textContent = match ? CHORD_CHECK.heardMatch(name) : CHORD_CHECK.heardOther(name);
    heard.setAttribute('aria-label', `${CHORD_CHECK.heardAria(c.name)}. ${heardText.textContent}`);
    // Tampil ulang dengan sedikit gerak supaya genjrengan berikutnya yang hasilnya sama tetap terasa.
    // Cocok: loncatan + gelombang tosca + lonceng "pas" (sama dengan setem). Kunci lain: tanpa bunyi.
    heard.classList.remove('pop', 'celebrate');
    void heard.offsetWidth;
    heard.classList.add(match ? 'celebrate' : 'pop');
    if (match) {
      playTunedChime(ctx.engine);
      ctx.progress.markDone(`chord:${name}`);
    }
  }

  function frame(nowMs: number) {
    if (!listening || !strum) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (nowMs - lastFrameMs < FRAME_MS) return;
    lastFrameMs = nowMs;
    const t = nowMs / 1000;
    mic.readTimeDomain(timeBuf);
    let chroma: Float64Array = noChroma;
    if (strum.wantsChroma(t)) {
      mic.readSpectrumDb(specBuf);
      chroma = chromaFromSpectrum(specBuf, mic.sampleRate, SPECTRUM_FFT, undefined, undefined, chromaBuf);
    }
    const wasTriggered = strum.triggered;
    const c = strum.push({ t, rms: rmsOf(timeBuf), chroma });
    // Analyser spektrum menghaluskan antar-pembacaan: baca sekali saat genjrengan terdeteksi supaya jendela
    // penilaian tidak membawa sisa spektrum genjrengan sebelumnya.
    if (!wasTriggered && strum.triggered) mic.readSpectrumDb(specBuf);
    if (c) onHeard(c);
  }

  const offHidden = onPageHidden(() => {
    if (listening || starting) stopCheck();
  });

  renderControls();

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset('neck');
    v.mount(holder);
    v.showChord(chord);
  });

  return () => {
    alive = false;
    offHidden();
    stopCheck();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
    voice?.stopAll();
  };
};
