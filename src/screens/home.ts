import type { ScreenMount } from '../app/router';
import { APP_NAME, HOME, TAGLINE } from '../copy';
import { duration, ms } from '../design/tokens';
import { cuteViewBox, uprightHolePct } from '../guitar/cuteGuitar';
import type { GuitarView } from '../guitar/view';
import { takeIntro } from '../app/intro';
import { CHORDS } from '../music/chords';
import { attachGuitarTouch } from '../ui/guitarTouch';
import { playHomeIntro, reducedMotion } from '../ui/homeIntro';
import { iconSvg } from '../ui/icons';
import { logoMarkSvg } from '../ui/logo';
import { menuArtSvg, type MenuArt } from '../ui/menuArt';

/** Kunci gitar di layar utama: Em, kunci pertama yang paling mudah (semua senar boleh digenjreng). */
const HOME_CHORD = CHORDS.Em;
/** Jumlah lingkaran gelombang bunyi yang keluar dari lubang suara tiap genjrengan. */
const RIPPLES = 3;
/** Gelombang sapaan sesudah gitar muncul. */
const WELCOME_MS = ms(duration.stroke) * 1.2;

type Tone = 'violet' | 'accent' | 'gold';
/** Tiga pelajaran, urut seperti belajar gitar sungguhan: setem dulu, lalu kunci, lalu genjrengan. */
const STEPS: readonly { label: string; art: MenuArt; to: string; tone: Tone }[] = [
  { label: HOME.setem, art: 'setem', to: '#/setem', tone: 'violet' },
  { label: HOME.chord, art: 'chord', to: '#/chord', tone: 'accent' },
  { label: HOME.genjreng, art: 'genjreng', to: '#/genjreng', tone: 'gold' },
];

/**
 * Layar utama "Your First Strum": genjrengan pertama terjadi di sini.
 *   - Logo di kiri atas: simbol pick bergaya gitar lucu + nama aplikasi dan tagline.
 *   - Panggung: badan gitar lucu tegak dilihat dari depan (lubang suara, senar, jembatan), besar: lubang suara tepat di
 *     tengah panggung, bagian bawah badan turun ke belakang kartu (kartu agak tembus pandang dan buram). Usap
 *     melintang senar = genjreng (kunci Em), ketuk dekat satu senar = petik. Tiap genjrengan, gelombang bunyi
 *     melingkar keluar dari lubang suara; saat layar dibuka, satu gelombang menyapa.
 *   - Tiga kartu pelajaran sama besar, bernomor 1-2-3 sesuai urutan belajar, dengan ilustrasi bergaya gitar lucu
 *     (src/ui/menuArt.ts) dan warna menunya (Setem ungu, Chord jingga, Genjreng emas).
 *   - Pengaturan: baris ringkas di paling bawah (jarang dibuka).
 * Satu layar, tanpa gulir.
 */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen home';
  document.documentElement.classList.add('no-scroll');
  // Pembukaan "genjrengan pertama" hanya saat aplikasi baru dibuka/dimuat ulang di sini (src/ui/homeIntro.ts).
  const intro = takeIntro() && !reducedMotion();
  if (intro) main.classList.add('intro');

  // Logo: simbol pick bergaya gitar lucu (src/ui/logo.ts) + nama aplikasi dan tagline.
  const brand = document.createElement('header');
  brand.className = 'home-brand';
  const words = document.createElement('div');
  words.className = 'home-words';
  const h1 = document.createElement('h1');
  h1.textContent = APP_NAME;
  const tagline = document.createElement('p');
  tagline.className = 'home-tagline';
  tagline.textContent = TAGLINE;
  words.append(h1, tagline);
  brand.innerHTML = logoMarkSvg('home-logo');
  brand.append(words);

  // Panggung gitar. Gitar diletakkan supaya lubang suaranya tepat di tengah panggung (CSS memakai --hole-y dan
  // --vb-aspect); bagian bawah badan turun ke belakang kartu. Gelombang bunyi tepat di pusat lubang suara.
  const hero = document.createElement('div');
  hero.className = 'home-hero';
  const vb = cuteViewBox('upright');
  const hole = uprightHolePct();
  hero.style.setProperty('--vb-aspect', (vb.w / vb.h).toFixed(4));
  hero.style.setProperty('--hole-y', (hole.y / 100).toFixed(4));
  const guitar = document.createElement('div');
  guitar.className = 'hero-guitar';
  guitar.setAttribute('role', 'img');
  guitar.setAttribute('aria-label', HOME.guitarAria);
  const ripples = document.createElement('div');
  ripples.className = 'hero-ripples';
  ripples.setAttribute('aria-hidden', 'true');
  ripples.style.left = `${hole.x.toFixed(2)}%`;
  ripples.style.top = `${hole.y.toFixed(2)}%`;
  ripples.style.width = `${(hole.r * 2).toFixed(2)}%`;
  const rings = Array.from({ length: RIPPLES }, () => document.createElement('span'));
  ripples.append(...rings);
  guitar.append(ripples);
  hero.append(guitar);

  /** Gelombang bunyi keluar dari lubang suara (genjrengan = tiga lingkaran, petikan = satu). */
  function ripple(kind: 'strum' | 'pluck') {
    rings.forEach((r, k) => {
      r.classList.remove('go');
      if (kind === 'pluck' && k > 0) return;
      void r.getBoundingClientRect();
      r.classList.add('go');
    });
  }

  // Tiga kartu pelajaran bernomor, lalu Pengaturan.
  const menu = document.createElement('nav');
  menu.className = 'home-menu';
  menu.setAttribute('aria-label', HOME.menuLabel);
  const steps = document.createElement('div');
  steps.className = 'home-steps';
  STEPS.forEach((step, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `home-card card-${step.tone}`;
    b.setAttribute('aria-label', HOME.stepAria(k + 1, step.label));
    b.innerHTML = `<span class="card-step" aria-hidden="true">${k + 1}</span>${menuArtSvg(step.art)}<span class="card-text" aria-hidden="true"></span>`;
    b.querySelector('.card-text')!.textContent = step.label;
    b.addEventListener('click', () => ctx.navigate(step.to));
    steps.append(b);
  });
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'home-settings';
  settings.innerHTML = `${menuArtSvg('pengaturan')}<span class="settings-text"></span>${iconSvg('chevron', 18, 2.4)}`;
  settings.querySelector('.settings-text')!.textContent = HOME.settingsLabel;
  settings.addEventListener('click', () => ctx.navigate('#/pengaturan'));
  menu.append(steps, settings);

  main.append(brand, hero, menu);
  root.replaceChildren(main);

  let alive = true;
  let view: GuitarView | null = null;
  let welcome = 0;
  let stopIntro: (() => void) | null = null;

  // Genjreng dan petik manual di badan gitar tegak (senar tegak: usap ke kiri-kanan).
  const detachTouch = attachGuitarTouch({
    el: guitar,
    engine: ctx.engine,
    leftHanded: () => ctx.settings.get().leftHanded,
    chord: () => HOME_CHORD,
    getVoice: () => ctx.getVoice(),
    view: () => view,
    transposed: true,
    onSound: ripple,
  });

  void ctx.getView().then((v) => {
    if (!alive) return;
    view = v;
    v.setPreset('upright');
    v.showChord(HOME_CHORD);
    v.mount(guitar);
    guitar.append(ripples); // gelombang di atas gambar
    hero.classList.add('ready');
    if (intro) {
      stopIntro = playHomeIntro({
        screen: main,
        guitar,
        hole: ripples,
        logo: brand.querySelector<SVGElement>('.logo-mark')!,
        words,
        rise: [...steps.querySelectorAll<HTMLElement>('.home-card'), settings],
        vibrate: (i) => v.vibrate(i, 0, 0),
        ripple: () => ripple('strum'),
      });
      return;
    }
    // Satu gelombang menyapa saat gitar muncul (tanpa bunyi).
    welcome = window.setTimeout(() => ripple('strum'), WELCOME_MS);
  });

  return () => {
    alive = false;
    clearTimeout(welcome);
    stopIntro?.();
    document.documentElement.classList.remove('no-scroll');
    detachTouch();
    if (view) {
      view.showChord(null);
      view.unmount();
    }
  };
};
