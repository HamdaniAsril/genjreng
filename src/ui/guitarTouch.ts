import type { AudioEngine } from '../audio/engine';
import type { GuitarVoice } from '../audio/guitarVoice';
import { playMutedString } from '../audio/mutedString';
import { stringY } from '../guitar/cuteGuitar';
import type { GuitarView } from '../guitar/view';
import type { ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { crossedStrings, nearestString, pluckVelocity } from './neckStrum';

// Genjreng dan petik manual di gambar gitar lucu (leher di Belajar Chord, badan di Belajar Genjreng):
// usap melintasi senar = tiap senar yang dilewati berbunyi dengan posisi jari kunci yang tampil, bergetar dan menyala;
// usapan yang melewati ≥ 3 senar searah memunculkan panah arah. Ketuk dekat satu senar = petik senar itu saja.
// Senar ✕ diam saat diusap; kalau diketuk sendiri berbunyi "cek" teredam (tanpa nada). Bunyi dibuka pada sentuhan
// pertama (aturan iOS). Bagian hitungan murni ada di neckStrum.ts.

/** Gerak jari di bawah ini (px) dianggap ketukan, bukan usapan. */
const TAP_SLOP_PX = 8;
/** Usapan yang melewati sekian senar searah = genjrengan (panah arah ikut muncul). */
const STRUM_MIN_STRINGS = 3;
const TAP_VELOCITY = 0.75;
/** Jeda kecil sebelum bunyi supaya terjadwal mulus. */
const LEAD_S = 0.005;

export interface GuitarTouchOptions {
  /** Elemen yang menerima sentuhan; gambar gitar (svg.cute-guitar) ada di dalamnya. */
  el: HTMLElement;
  engine: AudioEngine;
  leftHanded(): boolean;
  /** Kunci yang sedang tampil (posisi jarinya yang berbunyi). */
  chord(): ChordShape | null;
  /** Suara gitar (boleh melempar kalau belum siap: petikan dilewati). */
  getVoice(): GuitarVoice;
  view(): GuitarView | null;
  /** Sentuhan yang mulai di elemen ini diabaikan (mis. tombol putar di atas gitar). */
  ignore?(target: Element): boolean;
  /** Gambar tegak (koordinat tertukar, badan gitar di layar utama): senar tegak, diusap ke kiri-kanan. */
  transposed?: boolean;
  /** Dipanggil saat ada bunyi: 'strum' = usapan melewati ≥ 3 senar searah, 'pluck' = ketukan satu senar. */
  onSound?(kind: 'strum' | 'pluck'): void;
}

/** Pasang genjreng/petik manual; mengembalikan fungsi pelepas. */
export function attachGuitarTouch(o: GuitarTouchOptions): () => void {
  let gesture: {
    id: number;
    x0: number;
    y0: number;
    lastY: number;
    lastT: number;
    plucks: number;
    run: { dir: 'D' | 'U' | null; n: number; shown: boolean };
  } | null = null;

  /** Posisi pointer → koordinat gambar gitar (kidal: dicerminkan balik; tegak: ditukar balik). */
  const toSvg = (e: PointerEvent): { x: number; y: number } | null => {
    const svg = o.el.querySelector('svg.cute-guitar') as SVGSVGElement | null;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let q = { x: p.x, y: p.y };
    if (o.leftHanded()) {
      const [vx, , vw] = (svg.getAttribute('viewBox') ?? '0 0 0 0').split(' ').map(Number);
      q = { x: 2 * vx + vw - p.x, y: p.y };
    }
    return o.transposed ? { x: q.y, y: q.x } : q;
  };
  const stringYs = (x: number) => [0, 1, 2, 3, 4, 5].map((i) => stringY(i, x));

  function pluck(i: number, velocity: number, tapped = false) {
    const chord = o.chord();
    if (!chord) return;
    const fret = chord.frets[i];
    if (fret === null) {
      if (tapped && o.engine.running) playMutedString(o.engine, i as StrIdx, o.engine.ctx.currentTime + LEAD_S, velocity);
      return;
    }
    let v: GuitarVoice;
    try {
      v = o.getVoice();
    } catch {
      return;
    }
    const when = o.engine.ctx.currentTime + LEAD_S;
    v.pluck(i as StrIdx, fret, when, velocity);
    o.view()?.vibrate(i as StrIdx, fret, when);
  }

  const onDown = (e: PointerEvent) => {
    if (gesture || (o.ignore && o.ignore(e.target as Element))) return;
    void o.engine.unlock().catch(() => {});
    const p = toSvg(e);
    if (!p) return;
    gesture = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lastY: p.y, lastT: e.timeStamp, plucks: 0, run: { dir: null, n: 0, shown: false } };
    try {
      o.el.setPointerCapture(e.pointerId);
    } catch {
      // tetap jalan selama jari di atas gitar
    }
  };
  const onMove = (e: PointerEvent) => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    const p = toSvg(e);
    if (!p) return;
    const crossed = crossedStrings(g.lastY, p.y, stringYs(p.x));
    const speed = Math.abs(p.y - g.lastY) / Math.max(1, e.timeStamp - g.lastT);
    const dir: 'D' | 'U' = p.y > g.lastY ? 'D' : 'U';
    for (const i of crossed) {
      pluck(i, pluckVelocity(speed));
      g.plucks++;
      if (g.run.dir !== dir) g.run = { dir, n: 0, shown: false };
      g.run.n++;
      if (g.run.n >= STRUM_MIN_STRINGS && !g.run.shown) {
        g.run.shown = true;
        o.view()?.strumArrow(dir, o.engine.ctx.currentTime);
        o.onSound?.('strum');
      }
    }
    g.lastY = p.y;
    g.lastT = e.timeStamp;
  };
  const end = (e: PointerEvent, tap: boolean) => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    gesture = null;
    if (!tap || g.plucks > 0 || Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > TAP_SLOP_PX) return;
    const p = toSvg(e);
    const i = p ? nearestString(p.y, stringYs(p.x)) : null;
    if (i !== null) {
      pluck(i, TAP_VELOCITY, true);
      o.onSound?.('pluck');
    }
  };
  const onUp = (e: PointerEvent) => end(e, true);
  const onCancel = (e: PointerEvent) => end(e, false);
  // iOS membuka suara hanya pada akhir sentuhan.
  const onTouchEnd = () => void o.engine.unlock().catch(() => {});

  o.el.addEventListener('pointerdown', onDown);
  o.el.addEventListener('pointermove', onMove);
  o.el.addEventListener('pointerup', onUp);
  o.el.addEventListener('pointercancel', onCancel);
  o.el.addEventListener('touchend', onTouchEnd, { passive: true });
  return () => {
    o.el.removeEventListener('pointerdown', onDown);
    o.el.removeEventListener('pointermove', onMove);
    o.el.removeEventListener('pointerup', onUp);
    o.el.removeEventListener('pointercancel', onCancel);
    o.el.removeEventListener('touchend', onTouchEnd);
  };
}
