import { duration, ms } from '../design/tokens';
import { logoMarkSvg } from './logo';

// Pembukaan aplikasi: "genjrengan pertama". Diputar sekali saat aplikasi dibuka ke layar utama (src/app/intro.ts),
// ±2 detik, lalu menjadi layar utama itu sendiri (tidak ada layar terpisah yang ditutup):
//   1. pick (simbol logo) muncul di tengah layar;
//   2. gitar layar utama muncul dari dekat, lubang suaranya besar di tengah, pick bergeser ke kiri senar;
//   3. pick menggenjreng keenam senar: senar menyala dan bergetar satu per satu, gelombang bunyi keluar dari lubang suara;
//   (semua menunggu sampai layar tergambar lancar dulu, lihat SMOOTH)
//   4. kamera mundur ke layar utama, pick terbang ke tempatnya sebagai logo, nama aplikasi dan kartu pelajaran muncul.
// Ketuk di mana saja = langsung ke akhir. Gerak dikurangi = tanpa pembukaan (src/screens/home.ts).

/** Lama seluruh pembukaan (ms). */
export const INTRO_MS = ms(duration.intro);

/** Babak pembukaan, sebagai bagian dari INTRO_MS (0–1). */
export const PHASE = {
  /** Pick selesai muncul di tengah. */
  pickPop: 0.2,
  /** Tirai dibuka: gitar dari dekat terlihat (awal, akhir). */
  guitarIn: [0.12, 0.4],
  /** Pick menyapu keenam senar. */
  strum: [0.4, 0.56],
  /** Gelombang bunyi keluar dari lubang suara. */
  ripple: 0.52,
  /** Kamera mundur ke layar utama; pick terbang ke tempat logo. */
  zoomOut: [0.6, 0.92],
  /** Nama aplikasi dan tagline muncul. */
  words: [0.7, 0.95],
  /** Kartu pelajaran dan Pengaturan naik bergiliran. */
  rise: { start: 0.64, step: 0.035, length: 0.25 },
} as const;

/** Lubang suara saat gitar dekat: garis tengahnya selebar bagian layar ini. */
const HOLE_SHARE = 0.6;
/** Letak lubang suara saat gitar dekat, dari atas layar. */
const HOLE_AT = 0.46;
/** Ukuran pick selama pembukaan, dibanding lebar layar (dibatasi PICK_MIN–PICK_MAX px). */
const PICK_SHARE = 0.3;
const PICK_MIN = 96;
const PICK_MAX = 136;
/** Lebar kolom aplikasi (#app). */
const APP_MAX = 480;

export interface Pt {
  x: number;
  y: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Gitar dari dekat: berapa kali dibesarkan, dan ke mana lubang suaranya dipindah (koordinat layar). */
export function introZoom(holeD: number, view: { w: number; h: number }): { scale: number; to: Pt } {
  const w = Math.min(view.w, APP_MAX);
  return { scale: clamp((w * HOLE_SHARE) / holeD, 1.4, 3.2), to: { x: view.w / 2, y: view.h * HOLE_AT } };
}

/** Letak titik `p` di layar setelah gitar dibesarkan `scale` kali di sekitar lubang suara `hole` dan dipindah ke `to`. */
export function zoomedPoint(p: Pt, hole: Pt, z: { scale: number; to: Pt }): Pt {
  return { x: z.to.x + (p.x - hole.x) * z.scale, y: z.to.y + (p.y - hole.y) * z.scale };
}

/** Kapan (ms) pick yang bergerak rata dari x0 ke x1 selama [t0, t0 + len] melewati tiap senar di `xs`. */
export function crossTimes(xs: readonly number[], x0: number, x1: number, t0: number, len: number): number[] {
  return xs.map((x) => t0 + clamp((x - x0) / (x1 - x0), 0, 1) * len);
}

/**
 * Pembukaan baru mulai setelah layar benar-benar tergambar lancar: di iPhone, menggambar gitar yang dibesarkan
 * (dengan butirannya) pertama kali bisa makan ±1 detik, dan tanpa menunggu, awal pembukaan terlewat. Lancar = sekian
 * gambar berturut-turut masing-masing paling lama frameMs; paling lama ditunggu maxWaitMs.
 */
export const SMOOTH = { frameMs: 50, frames: 3, maxWaitMs: 2500 } as const;

/** Hitungan gambar lancar berturut-turut sesudah satu gambar selama `frameMs`. */
export function smoothCount(count: number, frameMs: number): number {
  return frameMs <= SMOOTH.frameMs ? count + 1 : 0;
}

/** Memanggil `go` begitu layar tergambar lancar (atau sesudah maxWaitMs). Mengembalikan pembatal. */
function whenSmooth(go: () => void): () => void {
  let last = 0;
  let count = 0;
  let raf = 0;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    clearTimeout(max);
    go();
  };
  const max = window.setTimeout(finish, SMOOTH.maxWaitMs);
  const tick = (now: number) => {
    if (last) count = smoothCount(count, now - last);
    last = now;
    if (count >= SMOOTH.frames) finish();
    else raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    over = true;
    cancelAnimationFrame(raf);
    clearTimeout(max);
  };
}

/** Tirai warna latar di awal: hampir pekat, supaya gitar di belakangnya sudah tergambar sebelum tirai dibuka. */
const VEIL_START = 0.96;
/** Lama sinar satu senar saat digenjreng. */
const GLOW_MS = ms(duration.vibrate) * 0.75;

export interface HomeIntroParts {
  /** Layar utama (.screen.home). */
  screen: HTMLElement;
  /** Pembungkus gitar (.hero-guitar) yang dibesarkan. */
  guitar: HTMLElement;
  /** Unsur yang tepat menutupi lubang suara (.hero-ripples). */
  hole: HTMLElement;
  /** Simbol logo di kepala layar: tujuan akhir pick. */
  logo: SVGElement | HTMLElement;
  /** Nama aplikasi dan tagline. */
  words: HTMLElement;
  /** Kartu pelajaran dan Pengaturan, naik bergiliran. */
  rise: readonly HTMLElement[];
  /** Gelombang bunyi dari lubang suara. */
  ripple(): void;
}

const rect = (el: Element) => el.getBoundingClientRect();
const center = (r: DOMRect): Pt => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/**
 * Memutar pembukaan di layar utama yang sudah tergambar. Mengembalikan fungsi penghenti (langsung ke akhir).
 * Semua gerak hanya menggeser, membesarkan, dan memudarkan lapisan (ringan di HP); gambar gitar tidak digambar ulang
 * selama pembukaan — sinar senar adalah garis tipis tersendiri di atas senar.
 */
export function playHomeIntro(p: HomeIntroParts): () => void {
  const T = INTRO_MS;
  const holeR = rect(p.hole);
  const logoR = rect(p.logo);
  const guitarR = rect(p.guitar);
  if (!holeR.width || !logoR.width) return () => {};

  const view = { w: window.innerWidth, h: window.innerHeight };
  const hole = center(holeR);
  const slot = center(logoR);
  const z = introZoom(holeR.width, view);
  const P = clamp(Math.min(view.w, APP_MAX) * PICK_SHARE, PICK_MIN, PICK_MAX);
  const k = P / logoR.width;

  // Senar dari senar 1 (E rendah) ke senar 6: arah genjrengan turun (ikut terbalik di mode kidal).
  const strings = ([0, 1, 2, 3, 4, 5] as const).map((i) => {
    const s = p.guitar.querySelector(`.cg-glow[data-i="${i}"]`);
    return s ? rect(s) : null;
  });
  const xs = strings.map((r) => (r ? zoomedPoint(center(r), hole, z).x : null));
  const first = xs[0] ?? z.to.x - P;
  const last = xs[5] ?? z.to.x + P;
  const dir = last >= first ? 1 : -1;
  const strumY = z.to.y - P * 0.28;
  const start: Pt = { x: first - dir * P * 0.42, y: strumY };
  const end: Pt = { x: last + dir * P * 0.42, y: strumY };

  const anims: Animation[] = [];
  const timers: number[] = [];
  let done = false;

  // Tirai warna latar (di bawah pick): menutupi gitar yang sedang digambar, lalu dibuka memperlihatkannya.
  const veil = document.createElement('div');
  veil.className = 'intro-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.append(veil);
  anims.push(
    veil.animate(
      [
        { offset: 0, opacity: VEIL_START },
        { offset: PHASE.guitarIn[0], opacity: VEIL_START, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
        { offset: PHASE.guitarIn[1], opacity: 0 },
        { offset: 1, opacity: 0 },
      ],
      { duration: T, fill: 'both' },
    ),
  );

  // Pick di atas segalanya; ukuran dan letak akhirnya = simbol logo di kepala layar (yang disembunyikan sampai pick tiba).
  const pick = document.createElement('div');
  pick.className = 'intro-pick';
  pick.setAttribute('aria-hidden', 'true');
  pick.innerHTML = logoMarkSvg('intro-pick');
  Object.assign(pick.style, { left: `${logoR.left}px`, top: `${logoR.top}px`, width: `${logoR.width}px`, height: `${logoR.height}px` });
  document.body.append(pick);
  p.logo.style.visibility = 'hidden';

  const at = (pt: Pt, s: number, deg: number, opacity = 1): Keyframe => ({
    transform: `translate(${(pt.x - slot.x).toFixed(1)}px, ${(pt.y - slot.y).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${deg}deg)`,
    opacity,
  });
  const mid = z.to;
  anims.push(
    pick.animate(
      [
        { offset: 0, ...at(mid, k * 0.45, -14, 0), easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)' },
        { offset: PHASE.pickPop, ...at(mid, k, 0), easing: 'cubic-bezier(0.45, 0, 0.2, 1)' },
        { offset: PHASE.strum[0], ...at(start, k, -dir * 26), easing: 'linear' },
        { offset: PHASE.strum[1], ...at(end, k, dir * 16), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
        { offset: PHASE.zoomOut[0], ...at({ x: end.x + dir * P * 0.1, y: end.y - P * 0.08 }, k, dir * 22), easing: 'cubic-bezier(0.7, 0, 0.2, 1)' },
        { offset: PHASE.zoomOut[1], ...at(slot, 1, 0) },
        { offset: 1, ...at(slot, 1, 0) },
      ],
      { duration: T, fill: 'both' },
    ),
  );

  // Gitar dari dekat: dibesarkan di sekitar lubang suara (tetap, supaya cukup digambar sekali di balik tirai), lalu
  // kembali ke ukuran layar utama. Lapisan sendiri sejak awal: gerak besar tanpa menggambar ulang gitar.
  const d = { x: z.to.x - hole.x, y: z.to.y - hole.y };
  const near = (s: number) => `translate(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px) scale(${s.toFixed(3)})`;
  const home = 'translate(0px, 0px) scale(1)';
  p.guitar.style.transformOrigin = `${(hole.x - guitarR.left).toFixed(1)}px ${(hole.y - guitarR.top).toFixed(1)}px`;
  p.guitar.style.willChange = 'transform';
  anims.push(
    p.guitar.animate(
      [
        { offset: 0, transform: near(z.scale) },
        { offset: PHASE.zoomOut[0], transform: near(z.scale), easing: 'cubic-bezier(0.7, 0, 0.2, 1)' },
        { offset: PHASE.zoomOut[1], transform: home },
        { offset: 1, transform: home },
      ],
      { duration: T, fill: 'both' },
    ),
  );

  // Sinar senar: garis jingga tipis tepat di atas tiap senar (di dalam pembungkus gitar, ikut membesar), menyala dan
  // bergetar saat pick lewat.
  const t0 = PHASE.strum[0] * T;
  const len = (PHASE.strum[1] - PHASE.strum[0]) * T;
  const glows: HTMLElement[] = [];
  crossTimes(xs.map((x) => x ?? start.x), start.x, end.x, t0, len).forEach((t, i) => {
    const r = strings[i];
    if (!r) return;
    const g = document.createElement('span');
    g.className = 'intro-string';
    Object.assign(g.style, {
      left: `${(r.left + r.width / 2 - guitarR.left).toFixed(1)}px`,
      top: `${(r.top - guitarR.top).toFixed(1)}px`,
      height: `${r.height.toFixed(1)}px`,
    });
    p.guitar.append(g);
    glows.push(g);
    anims.push(
      g.animate(
        [
          { opacity: 0, transform: 'translateX(0px)' },
          { offset: 0.06, opacity: 1, transform: 'translateX(1.6px)' },
          { offset: 0.22, transform: 'translateX(-1.3px)' },
          { offset: 0.38, transform: 'translateX(1px)' },
          { offset: 0.56, transform: 'translateX(-0.6px)' },
          { opacity: 0, transform: 'translateX(0px)' },
        ],
        { delay: t, duration: GLOW_MS, easing: 'ease-out', fill: 'both' },
      ),
    );
  });

  const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
  anims.push(
    p.words.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], {
      delay: PHASE.words[0] * T,
      duration: (PHASE.words[1] - PHASE.words[0]) * T,
      easing: ease,
      fill: 'both',
    }),
  );
  p.rise.forEach((el, n) =>
    anims.push(
      el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], {
        delay: (PHASE.rise.start + n * PHASE.rise.step) * T,
        duration: PHASE.rise.length * T,
        easing: ease,
        fill: 'both',
      }),
    ),
  );

  // Semua menunggu di gambar pertama sampai layar tergambar lancar, lalu berjalan bersama.
  anims.forEach((a) => a.pause());
  const cancelWait = whenSmooth(() => {
    if (done) return;
    anims.forEach((a) => a.play());
    timers.push(window.setTimeout(() => p.ripple(), PHASE.ripple * T));
    timers.push(window.setTimeout(stop, T));
  });

  function stop(): void {
    if (done) return;
    done = true;
    cancelWait();
    timers.forEach((t) => clearTimeout(t));
    anims.forEach((a) => a.cancel());
    pick.remove();
    veil.remove();
    glows.forEach((g) => g.remove());
    p.logo.style.visibility = '';
    p.guitar.style.transformOrigin = '';
    p.guitar.style.willChange = '';
    window.removeEventListener('pointerdown', stop, true);
    window.removeEventListener('keydown', stop, true);
  }
  window.addEventListener('pointerdown', stop, true);
  window.addEventListener('keydown', stop, true);
  return stop;
}

/** Versi pendek untuk halaman selain layar utama (dimuat ulang di tengah pelajaran): bagian dari INTRO_MS. */
const SPLASH_SHARE = 0.6;

/**
 * Pembukaan pendek saat aplikasi dimuat ulang di halaman lain: tirai warna latar dengan pick di tengah yang muncul,
 * berayun seperti menggenjreng, lalu tirai memudar memperlihatkan halaman itu (tetap di halaman itu).
 */
export function playSplash(): () => void {
  const T = INTRO_MS * SPLASH_SHARE;
  const veil = document.createElement('div');
  veil.className = 'intro-veil';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = logoMarkSvg('intro-veil');
  document.body.append(veil);
  const mark = veil.firstElementChild as SVGElement;
  const anims = [
    mark.animate(
      [
        { offset: 0, transform: 'scale(0.45) rotate(-14deg)', opacity: 0, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)' },
        { offset: 0.3, transform: 'scale(1) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
        { offset: 0.48, transform: 'scale(1) rotate(-22deg)', opacity: 1, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { offset: 0.66, transform: 'scale(1) rotate(16deg)', opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
        { offset: 1, transform: 'scale(0.7) rotate(0deg)', opacity: 0 },
      ],
      { duration: T, fill: 'both' },
    ),
    veil.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: T, easing: 'ease-in', fill: 'both' }),
  ];
  let done = false;
  function stop(): void {
    if (done) return;
    done = true;
    clearTimeout(timer);
    anims.forEach((a) => a.cancel());
    veil.remove();
    window.removeEventListener('pointerdown', stop, true);
    window.removeEventListener('keydown', stop, true);
  }
  const timer = window.setTimeout(stop, T);
  window.addEventListener('pointerdown', stop, true);
  window.addEventListener('keydown', stop, true);
  return stop;
}

/** Gerak dikurangi: tanpa pembukaan. */
export function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
