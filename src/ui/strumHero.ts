import { CHORDS, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { color, font, fontWeight, guitar } from '../design/tokens';

// Gitar yang bisa digenjreng di layar utama ("Your First Strum").
// Dilihat dari mata pemain: kepala gitar di kiri, senar 6 (paling tebal) di atas, lubang suara di kanan.
// Jari menyeret senar sedikit, senar lepas lalu berbunyi: tiap senar berbunyi saat jari melewatinya,
// jadi bunyi mengikuti cepat-lambatnya usapan. Jari kiri sudah menekan kunci Em (titik oranye).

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
  /** Ujung getar senar (di luar layar kanan): senar bergetar antara titik tekan dan sini. */
  bridgeX: number;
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
  const gap = clamp(h * 0.085, 18, 34);
  const cy = h / 2;
  const ys = STRINGS.map((i) => cy + (i - 2.5) * gap);
  // Lubang suara besar dan sedikit terpotong tepi kanan layar.
  const r = Math.min(h * 0.33, w * 0.29);
  const hole = { x: w * 0.75, y: cy, r };
  const nutX = clamp(w * 0.035, 10, 18);
  const boardEnd = hole.x - r * 1.34;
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
    bridgeX: w * 1.35,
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

/** Langkah ajakan di bawah gitar: turun dulu, lalu naik (atau sebaliknya), lalu selesai. */
export type HeroStep = 'mulai' | 'sudahTurun' | 'sudahNaik' | 'selesai';

export function nextHeroStep(step: HeroStep, dir: 'D' | 'U'): HeroStep {
  if (step === 'mulai') return dir === 'D' ? 'sudahTurun' : 'sudahNaik';
  if (step === 'sudahTurun' && dir === 'U') return 'selesai';
  if (step === 'sudahNaik' && dir === 'D') return 'selesai';
  return step;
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
  /** Satu genjrengan utuh (≥ 3 senar searah). */
  onStrum: (dir: 'D' | 'U') => void;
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

/** Ajakan: pick oranye menyapu senar tanpa bunyi, beberapa kali, sampai pemakai menyentuh gitar. */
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
      this.o.onStrum(dir);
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
    this.o.onStrum(dir);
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
    this.drawRipples(g, t);
    this.drawBoard(g);
    this.drawHole(g);
    for (const i of STRINGS) this.drawString(g, i, t);
    this.drawDots(g, t);
    if (pick) this.drawPick(g, pick);
    this.ripples = this.ripples.filter((r) => t - r.t0 < RIPPLE_S);
  }

  /** Gelombang bunyi keluar dari lubang suara. */
  private drawRipples(g: CanvasRenderingContext2D, t: number): void {
    const { hole } = this.L;
    for (const r of this.ripples) {
      const a = (t - r.t0) / RIPPLE_S;
      if (a < 0 || a >= 1) continue;
      const ease = 1 - (1 - a) ** 3;
      g.beginPath();
      g.arc(hole.x, hole.y, hole.r * (1.3 + ease * 1.1), 0, Math.PI * 2);
      g.strokeStyle = color.accent;
      g.globalAlpha = (1 - a) ** 2 * 0.45 * r.strength;
      g.lineWidth = 2 + (1 - a) * 3;
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  private drawBoard(g: CanvasRenderingContext2D): void {
    const { nutX, fretXs, boardEnd, boardTop, boardBottom } = this.L;
    // Papan fret (kepala gitar di luar layar kiri).
    g.fillStyle = guitar.wood;
    g.fillRect(-2, boardTop, boardEnd + 2, boardBottom - boardTop);
    g.fillStyle = guitar.fret;
    for (const x of fretXs) g.fillRect(x - 1.25, boardTop, 2.5, boardBottom - boardTop);
    g.fillStyle = guitar.nut;
    g.fillRect(nutX - 3, boardTop - 2, 6, boardBottom - boardTop + 4);
  }

  /** Lubang suara dengan roset: cincin oranye (aksen) di antara dua garis tipis. */
  private drawHole(g: CanvasRenderingContext2D): void {
    const { x, y, r } = this.L.hole;
    const ring = (rad: number, width: number, stroke: string) => {
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    };
    ring(r * 1.27, 1.5, guitar.fret);
    ring(r * 1.15, r * 0.13, color.accent);
    ring(r * 1.04, 1.5, guitar.fret);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = guitar.woodInk;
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
        for (let x = xa + 6; x < L.w + 6; x += 6) {
          const u = (x - xa) / span;
          pts.push([x, rest + amp * Math.sin(Math.PI * u) * swing]);
        }
      } else {
        pts.push([L.w + 6, rest]);
      }
    }

    // Bayang getar: "pita" samar selebar simpangan, seperti senar yang bergetar dilihat langsung.
    if (envelope > 0.6) {
      g.beginPath();
      for (let x = xa; x <= L.w + 6; x += 8) g.lineTo(x, rest - envelope * Math.sin((Math.PI * (x - xa)) / span));
      for (let x = L.w + 6; x >= xa; x -= 8) g.lineTo(x, rest + envelope * Math.sin((Math.PI * (x - xa)) / span));
      g.closePath();
      g.fillStyle = i < WOUND ? guitar.stringWound : guitar.stringNeck;
      g.globalAlpha = 0.14;
      g.fill();
      g.globalAlpha = 1;
    }

    const path = (dy: number) => {
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)));
    };
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Bayangan senar di badan gitar.
    path(width * 0.9 + 1.5);
    g.strokeStyle = guitar.stringShadow;
    g.lineWidth = width + 0.6;
    g.stroke();
    path(0);
    g.strokeStyle = i < WOUND ? guitar.stringWound : guitar.stringPlain;
    g.lineWidth = width;
    g.stroke();
    if (i < WOUND) {
      // Kilap lilitan.
      path(-width * 0.22);
      g.strokeStyle = guitar.nut;
      g.globalAlpha = 0.5;
      g.lineWidth = width * 0.32;
      g.stroke();
      g.globalAlpha = 1;
    } else {
      // Tepi senar nilon supaya tetap terlihat di atas kayu terang.
      path(0);
      g.strokeStyle = guitar.stringNeck;
      g.globalAlpha = 0.35;
      g.lineWidth = 0.6;
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  /** Titik jari kunci Em dengan nomor jari; berdenyut saat senarnya berbunyi. */
  private drawDots(g: CanvasRenderingContext2D, t: number): void {
    const { ys, dotXs, dotR } = this.L;
    STRINGS.forEach((i) => {
      const x = dotXs[i];
      if (x === null) return;
      const age = t - this.dotPulse[i];
      const k = age >= 0 && age < 0.5 && !this.o.reducedMotion ? 1 + 0.16 * Math.sin(Math.PI * (age / 0.5)) : 1;
      const r = dotR * k;
      g.beginPath();
      g.arc(x, ys[i] + 1.5, r, 0, Math.PI * 2);
      g.fillStyle = guitar.stringShadow;
      g.fill();
      g.beginPath();
      g.arc(x, ys[i], r, 0, Math.PI * 2);
      g.fillStyle = color.accentInk;
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = guitar.dotStroke;
      g.stroke();
      const finger = HERO_CHORD.fingers[i];
      // Nomor jari hanya kalau cukup besar untuk dibaca.
      if (!finger || r < 8) return;
      g.save();
      g.translate(x, ys[i]);
      if (this.o.flip) g.scale(-1, 1);
      g.fillStyle = color.onAccent;
      g.font = `${fontWeight.bold} ${Math.round(r * 1.1)}px ${font.sans}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(finger), 0, 1);
      g.restore();
    });
  }

  /** Pick (plektrum) oranye untuk ajakan. */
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
    g.globalAlpha = p.alpha * 0.9;
    g.translate(0, 3);
    shape();
    g.fillStyle = guitar.stringShadow;
    g.fill();
    g.translate(0, -3);
    shape();
    g.fillStyle = color.accent;
    g.fill();
    g.restore();
  }
}
