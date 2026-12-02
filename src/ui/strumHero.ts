import { CHORDS, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { color, cute, font, fontWeight } from '../design/tokens';
import { CY as CUTE_CY, HOLE as CUTE_HOLE, SADDLE_X as CUTE_SADDLE_X, bodyPath, stringY as cuteStringY } from '../guitar/cuteGuitar';

// Gitar yang bisa digenjreng di layar utama ("Your First Strum"), dalam gaya gitar lucu (src/guitar/cuteGuitar.ts):
// badan jingga madu, papan fret ungu tua, rosette ungu. Dilihat dari mata pemain: kepala gitar di kiri, senar 6 di
// atas, lubang suara di kanan.
// Jari menyeret senar sedikit, senar lepas lalu berbunyi: tiap senar berbunyi saat jari melewatinya,
// jadi bunyi mengikuti cepat-lambatnya usapan. Jari kiri sudah menekan kunci Em (titik berwarna jari).

/** Kunci yang ditekan di gitar layar utama: Em, kunci pertama di Belajar Chord. */
export const HERO_CHORD: ChordShape = CHORDS.Em;

const STRINGS: readonly StrIdx[] = [0, 1, 2, 3, 4, 5];
/** Tebal senar (px CSS), senar 6 → senar 1. */
const STRING_WIDTH = [3.4, 2.9, 2.4, 1.8, 1.5, 1.2] as const;
/** Senar 6, 5, 4 berlilit (perunggu); 3, 2, 1 nilon polos. */
const WOUND = 3;
/** Jumlah senar dalam satu arah usapan supaya terhitung "genjreng", bukan petik satu senar. */
export const STRUM_MIN_STRINGS = 3;
/** Gerak jari di bawah ini (px) dianggap ketukan, bukan usapan. */
const TAP_SLOP = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface HeroLayout {
  w: number;
  h: number;
  /** Jarak antarsenar. */
  gap: number;
  /** y tiap senar; indeks 0 = senar 6 (paling atas). */
  ys: number[];
  nutX: number;
  /** x fret 1, 2, 3 (yang terlihat di papan). */
  fretXs: number[];
  boardEnd: number;
  boardTop: number;
  boardBottom: number;
  /** Saddle di jembatan: senar bergetar antara titik tekan dan sini. */
  bridgeX: number;
  /** Skala gambar badan gitar lucu (src/guitar/cuteGuitar.ts) ke piksel layar. */
  k: number;
  hole: { x: number; y: number; r: number };
  /** x titik jari tiap senar; null = senar lepas. */
  dotXs: (number | null)[];
  dotR: number;
  /** Seberapa jauh jari menyeret senar sebelum senar lepas dan berbunyi. */
  pull: number;
}

/** Posisi fret ke-n dengan perbandingan jarak fret sungguhan (makin ke kanan makin rapat). */
export function fretX(nutX: number, scale: number, n: number): number {
  return nutX + scale * (1 - 2 ** (-n / 12));
}

export function heroLayout(w: number, h: number, chord: ChordShape = HERO_CHORD): HeroLayout {
  const cy = h / 2;
  // Badan gitar = bentuk badan gitar lucu (dua lengkung dan pinggang), utuh terlihat: mulai ±24% dari kiri, ujung
  // kanannya boleh sedikit terpotong, dan tidak lebih tinggi dari area gitar. Lubang suara dan jarak senar mengikuti
  // perbandingan gambar itu.
  const BODY_LEFT = 740;
  const k = Math.min((h * 0.46) / 210, (w * 0.78) / 560);
  const gap = clamp((cuteStringY(5, CUTE_HOLE.x) - cuteStringY(0, CUTE_HOLE.x)) / 5 * k, 18, 30);
  const ys = STRINGS.map((i) => cy + (i - 2.5) * gap);
  const r = CUTE_HOLE.r * k;
  const toBridge = (CUTE_SADDLE_X - CUTE_HOLE.x) * k;
  // Papan fret (fret 1–3) di kiri, masuk ke badan sampai dekat rosette; jembatan di kanan.
  const hole = { x: w * 0.24 + (CUTE_HOLE.x - BODY_LEFT) * k, y: cy, r };
  const nutX = clamp(w * 0.035, 10, 18);
  const boardEnd = hole.x - (CUTE_HOLE.rosette + 8) * k;
  // Fret 3 berhenti sedikit sebelum ujung papan.
  const scale = (boardEnd - gap * 0.6 - nutX) / (1 - 2 ** (-3 / 12));
  const fretXs = [1, 2, 3].map((n) => fretX(nutX, scale, n));
  const at = (n: number) => (n === 0 ? nutX : fretXs[n - 1]);
  const dotXs = chord.frets.map((f) => (f === null || f === 0 || f > 3 ? null : at(f) - (at(f) - at(f - 1)) * 0.45));
  const dotR = Math.min(gap * 0.42, (fretXs[1] - fretXs[0]) * 0.34);
  return {
    w, h, gap, ys, nutX, fretXs, boardEnd,
    boardTop: ys[0] - gap * 0.75,
    boardBottom: ys[5] + gap * 0.75,
    bridgeX: hole.x + toBridge,
    k,
    hole, dotXs, dotR,
    pull: gap * 0.36,
  };
}

/** 1 = jari menyeret senar ke bawah, -1 = ke atas, 0 = senar bebas. */
export type Grab = 1 | -1 | 0;

/**
 * Satu langkah gerak jari terhadap satu senar (posisi diam `rest`).
 * Jari melewati senar → senar terseret. Terseret sejauh `pull` → lepas dan berbunyi ('pluck').
 * Jari mundur melewati senar lagi → lepas tanpa bunyi ('slip').
 */
export function stepGrab(grab: Grab, yPrev: number, y: number, rest: number, pull: number): { grab: Grab; event: 'pluck' | 'slip' | null } {
  let g = grab;
  if (g === 0) {
    if (yPrev <= rest && y > rest) g = 1;
    else if (yPrev >= rest && y < rest) g = -1;
    else return { grab: 0, event: null };
  }
  const d = (y - rest) * g;
  if (d >= pull) return { grab: 0, event: 'pluck' };
  if (d < 0) return { grab: 0, event: 'slip' };
  return { grab: g, event: null };
}

/** Kekuatan petikan dari kecepatan jari (px/ms): usapan pelan = lembut, cepat = keras. */
export function strumVelocity(pxPerMs: number): number {
  return clamp(0.32 + pxPerMs * 0.3, 0.32, 1);
}

/** Suara gitar untuk layar utama; dibuat di dalam sentuhan (aturan iOS). */
export interface HeroSound {
  pluck(i: StrIdx, fret: number, velocity: number): void;
  strum(dir: 'D' | 'U'): void;
}

export interface StrumHeroOptions {
  /** Dipanggil di dalam sentuhan: membuka suara lalu memberi suara gitar (null kalau suara tidak tersedia). */
  sound: () => HeroSound | null;
  /** Mode kidal: gitar dicerminkan, kepala gitar di kanan. */
  flip: boolean;
  reducedMotion: boolean;
  /** Satu genjrengan utuh (≥ 3 senar searah); gitarnya sendiri sudah bernyanyi, jadi ini opsional. */
  onStrum?: (dir: 'D' | 'U') => void;
  ariaLabel: string;
}

interface Vib {
  amp: number;
  t0: number;
  phase: number;
  /** Frekuensi getar yang digambar (Hz), jauh di bawah nada asli supaya terlihat. */
  hz: number;
  tau: number;
}

interface Ripple {
  t0: number;
  strength: number;
}

/** Ajakan: pick jingga menyapu senar tanpa bunyi, beberapa kali, sampai pemakai menyentuh gitar. */
const DEMO_FIRST_MS = 700;
const DEMO_EVERY_MS = 3400;
const DEMO_SWEEP_S = 0.75;
const DEMO_MAX = 3;
const RIPPLE_S = 1.5;
/** Jeda antarsenar saat genjreng otomatis (keyboard, ketuk). */
const STRUM_STAGGER_S = 0.016;

export class StrumHero {
  readonly el = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D | null;
  private readonly resize: ResizeObserver;
  private L: HeroLayout = heroLayout(0, 0);
  private dpr = 1;
  private raf = 0;
  private vib: (Vib | null)[] = [null, null, null, null, null, null];
  private grab: Grab[] = [0, 0, 0, 0, 0, 0];
  /** Posisi jari (koordinat gitar, sebelum dicerminkan). */
  private finger: { x: number; y: number } | null = null;
  private pointerId: number | null = null;
  private last = { y: 0, t: 0 };
  private downAt = { x: 0, y: 0 };
  private moved = 0;
  private gesturePlucks = 0;
  private run: { dir: 'D' | 'U' | null; count: number; fired: boolean } = { dir: null, count: 0, fired: false };
  private ripples: Ripple[] = [];
  private dotPulse: number[] = [-9, -9, -9, -9, -9, -9];
  private demo: { t0: number; grab: Grab[]; prevY: number } | null = null;
  private demoCount = 0;
  private demoTimer = 0;
  private touched = false;
  private disposed = false;
  private hold: HeroSound | null = null;
  private grain: CanvasPattern | null = null;

  constructor(private readonly o: StrumHeroOptions) {
    this.el.className = 'home-hero';
    this.el.tabIndex = 0;
    this.el.setAttribute('role', 'button');
    this.el.setAttribute('aria-label', o.ariaLabel);
    this.canvas.setAttribute('aria-hidden', 'true');
    this.el.append(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.resize = new ResizeObserver(() => this.onResize());
    this.resize.observe(this.el);
    this.el.addEventListener('pointerdown', this.onDown);
    this.el.addEventListener('pointermove', this.onMove);
    this.el.addEventListener('pointerup', this.onUp);
    this.el.addEventListener('pointercancel', this.onCancel);
    this.el.addEventListener('keydown', this.onKey);
    // iOS membuka suara hanya pada akhir sentuhan (touchend/click), bukan saat jari menempel.
    this.el.addEventListener('touchend', this.unlock, { passive: true });
    this.el.addEventListener('click', this.unlock);
    document.addEventListener('visibilitychange', this.onVisibility);
    if (!o.reducedMotion) this.demoTimer = window.setTimeout(this.runDemo, DEMO_FIRST_MS);
  }

  dispose(): void {
    this.disposed = true;
    this.resize.disconnect();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.demoTimer);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  // ---------- masukan ----------

  /** Koordinat pointer → koordinat gitar (dicerminkan untuk kidal). */
  private toLocal(e: PointerEvent): { x: number; y: number } {
    const b = this.el.getBoundingClientRect();
    const x = e.clientX - b.left;
    return { x: this.o.flip ? b.width - x : x, y: e.clientY - b.top };
  }

  private stopDemo(): void {
    this.touched = true;
    this.demo = null;
    clearTimeout(this.demoTimer);
  }

  private readonly onDown = (e: PointerEvent): void => {
    if (this.pointerId !== null) return;
    e.preventDefault();
    this.stopDemo();
    this.hold = this.o.sound();
    this.pointerId = e.pointerId;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // tidak didukung: tetap jalan selama jari di atas gitar
    }
    const p = this.toLocal(e);
    this.finger = p;
    this.downAt = p;
    this.last = { y: p.y, t: e.timeStamp };
    this.moved = 0;
    this.gesturePlucks = 0;
    this.run = { dir: null, count: 0, fired: false };
    this.kick();
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) {
      const p = this.toLocal(ev);
      const dt = Math.max(1, ev.timeStamp - this.last.t);
      const speed = Math.abs(p.y - this.last.y) / dt;
      this.moved = Math.max(this.moved, Math.hypot(p.x - this.downAt.x, p.y - this.downAt.y));
      this.advance(this.last.y, p.y, speed, true);
      this.finger = p;
      this.last = { y: p.y, t: ev.timeStamp };
    }
    this.kick();
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    // Lepas jari = pengaktif suara di iOS: buka suara di sini juga.
    const sound = this.o.sound() ?? this.hold;
    if (this.moved < TAP_SLOP && this.gesturePlucks === 0) this.tap(this.finger ?? this.toLocal(e), sound);
    // Senar yang masih terseret saat jari diangkat ikut lepas dan berbunyi pelan.
    this.grab.forEach((g, i) => {
      if (g !== 0) this.pluckString(i as StrIdx, 0.35, g === 1 ? 'D' : 'U', sound);
    });
    this.endGesture();
  };

  private readonly onCancel = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    this.grab = [0, 0, 0, 0, 0, 0];
    this.endGesture();
  };

  private endGesture(): void {
    this.pointerId = null;
    this.finger = null;
    this.hold = null;
    this.kick();
  }

  private readonly unlock = (): void => {
    this.o.sound();
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    const dir = e.key === 'ArrowUp' ? 'U' : e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ' ? 'D' : null;
    if (!dir) return;
    e.preventDefault();
    this.stopDemo();
    this.autoStrum(dir, this.o.sound());
  };

  private readonly onVisibility = (): void => {
    if (document.visibilityState !== 'hidden') return;
    this.demo = null;
    clearTimeout(this.demoTimer);
  };

  /** Jalankan gerak jari dari yPrev ke y terhadap semua senar, urut searah gerakan. */
  private advance(yPrev: number, y: number, speed: number, audible: boolean): void {
    const order = y >= yPrev ? STRINGS : [...STRINGS].reverse();
    for (const i of order) {
      const grabs = audible ? this.grab : this.demo!.grab;
      const r = stepGrab(grabs[i], yPrev, y, this.L.ys[i], this.L.pull);
      const dir: 'D' | 'U' = (grabs[i] || (y >= yPrev ? 1 : -1)) === 1 ? 'D' : 'U';
      grabs[i] = r.grab;
      if (r.event === 'pluck') {
        if (audible) this.pluckString(i, strumVelocity(speed), dir, this.hold);
        else this.shake(i, 0.75, this.now());
      } else if (r.event === 'slip') {
        this.shake(i, 0.2, this.now());
      }
    }
  }

  private pluckString(i: StrIdx, velocity: number, dir: 'D' | 'U', sound: HeroSound | null): void {
    const fret = HERO_CHORD.frets[i];
    if (fret !== null) sound?.pluck(i, fret, velocity * (1 - i * 0.04));
    this.shake(i, 0.55 + velocity * 0.6, this.now());
    this.gesturePlucks++;
    if (this.run.dir !== dir) this.run = { dir, count: 0, fired: false };
    this.run.count++;
    if (this.run.count >= STRUM_MIN_STRINGS && !this.run.fired) {
      this.run.fired = true;
      this.emitRipple(1);
      this.o.onStrum?.(dir);
    }
  }

  /** Ketuk: dekat senar = petik senar itu; di tempat lain = genjreng turun satu kali. */
  private tap(p: { x: number; y: number }, sound: HeroSound | null): void {
    let best = -1;
    let bestD = Infinity;
    this.L.ys.forEach((y, i) => {
      const d = Math.abs(p.y - y);
      if (d < bestD) [best, bestD] = [i, d];
    });
    if (best >= 0 && bestD <= this.L.gap * 0.5) {
      const i = best as StrIdx;
      const fret = HERO_CHORD.frets[i];
      if (fret !== null) sound?.pluck(i, fret, 0.7);
      this.shake(i, 0.9, this.now());
      this.emitRipple(0.35);
    } else {
      this.autoStrum('D', sound);
    }
  }

  private autoStrum(dir: 'D' | 'U', sound: HeroSound | null): void {
    sound?.strum(dir);
    const t = this.now();
    const order = dir === 'D' ? STRINGS : [...STRINGS].reverse();
    order.forEach((i, n) => this.shake(i, 1, t + n * STRUM_STAGGER_S));
    this.emitRipple(1);
    this.o.onStrum?.(dir);
  }

  // ---------- gerak ----------

  private now(): number {
    return performance.now() / 1000;
  }

  /** Senar bergetar dengan simpangan awal `strength` × jarak seret. */
  private shake(i: StrIdx, strength: number, t0: number): void {
    const rm = this.o.reducedMotion;
    this.vib[i] = {
      amp: this.L.pull * strength * (rm ? 0.5 : 1),
      t0,
      phase: Math.random() * Math.PI * 2,
      hz: 9 + i * 2.3,
      tau: rm ? 0.25 : 1.15 - i * 0.09,
    };
    if (this.L.dotXs[i] !== null) this.dotPulse[i] = t0;
    this.kick();
  }

  private emitRipple(strength: number): void {
    if (this.o.reducedMotion) return;
    this.ripples.push({ t0: this.now(), strength });
    if (this.ripples.length > 4) this.ripples.shift();
    this.kick();
  }

  private readonly runDemo = (): void => {
    if (this.disposed || this.touched || document.visibilityState === 'hidden') return;
    this.demo = { t0: this.now(), grab: [0, 0, 0, 0, 0, 0], prevY: -Infinity };
    this.demoCount++;
    if (this.demoCount < DEMO_MAX) this.demoTimer = window.setTimeout(this.runDemo, DEMO_EVERY_MS);
    this.kick();
  };

  /** Posisi pick ajakan pada waktu t, atau null kalau sapuan sudah selesai. */
  private demoPick(t: number): { x: number; y: number; alpha: number } | null {
    if (!this.demo) return null;
    const u = (t - this.demo.t0) / DEMO_SWEEP_S;
    if (u >= 1) return null;
    const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    const { ys, gap, hole } = this.L;
    const y0 = ys[0] - gap * 1.4;
    const y1 = ys[5] + gap * 1.4;
    const alpha = Math.min(1, u / 0.15, (1 - u) / 0.15);
    return { x: hole.x - hole.r * 0.45 + e * gap * 0.8, y: y0 + (y1 - y0) * e, alpha };
  }

  private kick(): void {
    if (!this.raf && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (): void => {
    this.raf = 0;
    const t = this.now();
    // Pick ajakan ikut menyeret senar, tanpa bunyi.
    const pick = this.demoPick(t);
    if (this.demo && pick) {
      if (this.demo.prevY > -Infinity) this.advance(this.demo.prevY, pick.y, 0, false);
      this.demo.prevY = pick.y;
    } else if (this.demo) {
      this.demo = null;
    }
    this.draw(t, pick);
    const busy =
      this.pointerId !== null ||
      this.demo !== null ||
      this.vib.some((v) => v && this.ampAt(v, t) > 0.12) ||
      this.ripples.some((r) => t - r.t0 < RIPPLE_S) ||
      this.dotPulse.some((p) => t - p < 0.5);
    if (busy) this.kick();
  };

  private ampAt(v: Vib, t: number): number {
    if (t < v.t0) return v.amp;
    return v.amp * Math.exp(-(t - v.t0) / v.tau);
  }

  private onResize(): void {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (!w || !h) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.L = heroLayout(w, h);
    this.draw(this.now(), this.demoPick(this.now()));
  }

  // ---------- gambar ----------

  private draw(t: number, pick: { x: number; y: number; alpha: number } | null): void {
    const g = this.g;
    const L = this.L;
    if (!g || !L.w) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, L.w, L.h);
    if (this.o.flip) {
      g.translate(L.w, 0);
      g.scale(-1, 1);
    }
    this.drawBody(g);
    this.drawRipples(g, t);
    this.drawBoard(g);
    this.drawHole(g);
    for (const i of STRINGS) this.drawString(g, i, t);
    this.drawDots(g, t);
    if (pick) this.drawPick(g, pick);
    this.ripples = this.ripples.filter((r) => t - r.t0 < RIPPLE_S);
  }

  /** Butiran halus (seperti tanah liat), dibuat sekali lalu dipakai sebagai pola. */
  private grainPattern(g: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.grain) return this.grain;
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    if (!x) return null;
    x.fillStyle = cute.ink;
    for (let k = 0; k < 900; k++) {
      x.globalAlpha = 0.04 + Math.random() * 0.08;
      x.fillRect(Math.random() * 96, Math.random() * 96, 1, 1);
    }
    this.grain = g.createPattern(c, 'repeat');
    return this.grain;
  }

  /** Badan gitar: bentuk yang sama dengan gitar lucu (dua lengkung dan pinggang), sisi tebal di bawah, bingkai krem. */
  private bodyShape(g: CanvasRenderingContext2D, dy: number, draw: (p: Path2D) => void): void {
    const { hole, k } = this.L;
    g.save();
    g.translate(hole.x - CUTE_HOLE.x * k, hole.y - CUTE_CY * k + dy);
    g.scale(k, k);
    draw(new Path2D(bodyPath()));
    g.restore();
  }

  private drawBody(g: CanvasRenderingContext2D): void {
    const { hole, k } = this.L;
    this.bodyShape(g, Math.max(5, 14 * k), (p) => {
      g.fillStyle = cute.bodySide;
      g.fill(p);
    });
    // Gradasi sama dengan gitar lucu: terang di kiri atas badan, gelap ke tepi.
    const left = hole.x - (CUTE_HOLE.x - 740) * k;
    const top = hole.y - 210 * k;
    const grad = g.createRadialGradient(left + 0.32 * 590 * k, top + 0.28 * 420 * k, 0, left + 0.32 * 590 * k, top + 0.28 * 420 * k, 0.85 * 590 * k);
    grad.addColorStop(0, cute.bodyLight);
    grad.addColorStop(0.5, cute.body);
    grad.addColorStop(1, cute.bodyEdge);
    const grain = this.grainPattern(g);
    this.bodyShape(g, 0, (p) => {
      g.fillStyle = grad;
      g.fill(p);
      if (grain) {
        g.fillStyle = grain;
        g.fill(p);
      }
      g.lineWidth = 6;
      g.strokeStyle = cute.binding;
      g.stroke(p);
    });
    // Jembatan: batang membulat dengan saddle dan pin krem.
    const bx = this.L.bridgeX;
    const bh = 74 * k;
    g.fillStyle = cute.bridge;
    roundRect(g, bx - 22 * k, hole.y - bh, 50 * k, bh * 2, 22 * k);
    g.fill();
    g.fillStyle = cute.pin;
    roundRect(g, bx - 3 * k, hole.y - 66 * k, 6 * k, 132 * k, 3 * k);
    g.fill();
  }

  /** Gelombang bunyi keluar dari mulut (lubang suara). */
  private drawRipples(g: CanvasRenderingContext2D, t: number): void {
    const { hole } = this.L;
    this.ripples.forEach((r, n) => {
      const a = (t - r.t0) / RIPPLE_S;
      if (a < 0 || a >= 1) return;
      const ease = 1 - (1 - a) ** 3;
      g.beginPath();
      g.arc(hole.x, hole.y, hole.r * (1.35 + ease * 1.4), 0, Math.PI * 2);
      g.strokeStyle = n % 2 ? cute.rosette : cute.binding;
      g.globalAlpha = (1 - a) ** 2 * 0.7 * r.strength;
      g.lineWidth = 3 + (1 - a) * 4;
      g.stroke();
    });
    g.globalAlpha = 1;
  }

  private drawBoard(g: CanvasRenderingContext2D): void {
    const { nutX, fretXs, boardEnd, boardTop, boardBottom, gap } = this.L;
    const depth = Math.max(4, gap * 0.22);
    // Papan fret ungu (kepala gitar di luar layar kiri) dengan sisi tebal di bawah.
    g.fillStyle = cute.neckSide;
    roundRect(g, -20, boardTop + depth, boardEnd + 20, boardBottom - boardTop, gap * 0.5);
    g.fill();
    const grad = g.createLinearGradient(0, boardTop, 0, boardBottom);
    grad.addColorStop(0, cute.fretboardLight);
    grad.addColorStop(0.5, cute.fretboard);
    grad.addColorStop(1, cute.neckSide);
    g.fillStyle = grad;
    roundRect(g, -20, boardTop, boardEnd + 20, boardBottom - boardTop, gap * 0.5);
    g.fill();
    const grain = this.grainPattern(g);
    if (grain) {
      g.fillStyle = grain;
      g.fill();
    }
    // Bintang penanda di fret 3.
    star(g, (fretXs[1] + fretXs[2]) / 2, (boardTop + boardBottom) / 2, gap * 0.32, cute.marker);
    g.fillStyle = cute.fret;
    for (const x of fretXs) {
      roundRect(g, x - 1.6, boardTop + 2, 3.2, boardBottom - boardTop - 4, 1.6);
      g.fill();
    }
    g.fillStyle = cute.nut;
    roundRect(g, nutX - 3.5, boardTop - 2, 7, boardBottom - boardTop + 4, 3.5);
    g.fill();
  }

  /** Lubang suara: rosette ungu bertitik emas, bingkai krem, lalu lubang gelap. */
  private drawHole(g: CanvasRenderingContext2D): void {
    const { x, y, r } = this.L.hole;
    g.beginPath();
    g.arc(x, y, r * 1.3, 0, Math.PI * 2);
    g.fillStyle = cute.rosette;
    g.fill();
    g.fillStyle = cute.rosetteDot;
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      g.beginPath();
      g.arc(x + Math.cos(a) * r * 1.16, y + Math.sin(a) * r * 1.16, Math.max(1.5, r * 0.05), 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.arc(x, y, r * 1.06, 0, Math.PI * 2);
    g.fillStyle = cute.binding;
    g.fill();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    const grad = g.createRadialGradient(x, y + r * 0.3, r * 0.1, x, y, r * 1.1);
    grad.addColorStop(0, cute.holeInner);
    grad.addColorStop(1, cute.hole);
    g.fillStyle = grad;
    g.fill();
  }

  /** Titik tetap senar: titik jari (senar yang ditekan) atau sambungan. */
  private anchorX(i: StrIdx): number {
    return this.L.dotXs[i] ?? this.L.nutX;
  }

  private drawString(g: CanvasRenderingContext2D, i: StrIdx, t: number): void {
    const L = this.L;
    const rest = L.ys[i];
    const xa = this.anchorX(i);
    const span = L.bridgeX - xa;
    const width = STRING_WIDTH[i];
    const pts: [number, number][] = [[-4, rest], [xa, rest]];
    let envelope = 0;

    // Diseret jari (atau pick ajakan): segitiga dengan puncak di ujung jari.
    const grabbed = this.grab[i] || this.demo?.grab[i] || 0;
    const tip = this.grab[i] ? this.finger : this.demo?.grab[i] ? this.demoPick(t) : null;
    if (grabbed && tip && tip.x > xa) {
      const dy = clamp(tip.y - rest, -L.pull, L.pull);
      pts.push([tip.x, rest + dy], [L.bridgeX, rest]);
    } else {
      const v = this.vib[i];
      const amp = v ? this.ampAt(v, t) : 0;
      if (v && amp > 0.12 && t >= v.t0) {
        envelope = amp;
        const swing = Math.cos(2 * Math.PI * v.hz * (t - v.t0) + v.phase);
        for (let x = xa + 6; x < L.bridgeX; x += 6) {
          const u = (x - xa) / span;
          pts.push([x, rest + amp * Math.sin(Math.PI * u) * swing]);
        }
        pts.push([L.bridgeX, rest]);
      } else {
        pts.push([L.bridgeX, rest]);
      }
    }

    const path = (dy: number) => {
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)));
    };
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Senar yang bergetar menyala jingga, makin redup mengikuti getarnya.
    if (envelope > 0.4) {
      path(0);
      g.strokeStyle = cute.glow;
      g.globalAlpha = Math.min(0.55, envelope / (L.pull * 1.6));
      g.lineWidth = width + 8;
      g.stroke();
      g.globalAlpha = 1;
    }
    // Bayangan senar.
    path(width * 0.9 + 1.5);
    g.strokeStyle = cute.stringShadow;
    g.lineWidth = width + 0.6;
    g.stroke();
    path(0);
    g.strokeStyle = envelope > 0.4 ? cute.glowCore : i < WOUND ? cute.stringWound : cute.stringPlain;
    g.lineWidth = width;
    g.stroke();
  }

  /** Titik jari kunci Em: warna per jari, tanpa angka (sama dengan Belajar Chord); berdenyut saat senarnya berbunyi. */
  private drawDots(g: CanvasRenderingContext2D, t: number): void {
    const { ys, dotXs, dotR } = this.L;
    STRINGS.forEach((i) => {
      const x = dotXs[i];
      if (x === null) return;
      const finger = HERO_CHORD.fingers[i];
      const fill = finger === 1 ? color.finger1 : finger === 2 ? color.finger2 : finger === 4 ? color.finger4 : color.finger3;
      const age = t - this.dotPulse[i];
      const k = age >= 0 && age < 0.5 && !this.o.reducedMotion ? 1 + 0.16 * Math.sin(Math.PI * (age / 0.5)) : 1;
      const r = dotR * k;
      g.beginPath();
      g.arc(x, ys[i] + 2, r, 0, Math.PI * 2);
      g.fillStyle = cute.stringShadow;
      g.fill();
      g.beginPath();
      g.arc(x, ys[i], r, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.beginPath();
      g.arc(x - r * 0.3, ys[i] - r * 0.35, r * 0.3, 0, Math.PI * 2);
      g.fillStyle = cute.sparkle;
      g.globalAlpha = 0.35;
      g.fill();
      g.globalAlpha = 1;
    });
  }

  /** Pick (plektrum) jingga untuk ajakan. */
  private drawPick(g: CanvasRenderingContext2D, p: { x: number; y: number; alpha: number }): void {
    const k = this.L.gap * 1.15;
    const shape = () => {
      g.beginPath();
      g.moveTo(0, k * 0.62);
      g.bezierCurveTo(-k * 0.25, k * 0.45, -k * 0.62, k * 0.05, -k * 0.58, -k * 0.3);
      g.bezierCurveTo(-k * 0.5, -k * 0.66, k * 0.5, -k * 0.66, k * 0.58, -k * 0.3);
      g.bezierCurveTo(k * 0.62, k * 0.05, k * 0.25, k * 0.45, 0, k * 0.62);
      g.closePath();
    };
    g.save();
    // Ujung pick tepat di titik yang menyeret senar.
    g.translate(p.x, p.y);
    g.rotate(-0.22);
    g.translate(0, -k * 0.62);
    g.globalAlpha = p.alpha * 0.95;
    g.translate(0, 3);
    shape();
    g.fillStyle = cute.stringShadow;
    g.fill();
    g.translate(0, -3);
    shape();
    g.fillStyle = color.accent;
    g.fill();
    g.beginPath();
    g.ellipse(-k * 0.18, -k * 0.3, k * 0.16, k * 0.08, -0.5, 0, Math.PI * 2);
    g.fillStyle = cute.sparkle;
    g.globalAlpha = p.alpha * 0.5;
    g.fill();
    g.restore();
  }
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

/** Bintang kilau empat sudut (penanda fret, sama dengan gitar lucu). */
function star(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string): void {
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.quadraticCurveTo(cx, cy, cx + r, cy);
  g.quadraticCurveTo(cx, cy, cx, cy + r);
  g.quadraticCurveTo(cx, cy, cx - r, cy);
  g.quadraticCurveTo(cx, cy, cx, cy - r);
  g.fillStyle = fill;
  g.fill();
}
