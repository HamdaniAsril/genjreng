import type { ScreenMount } from '../app/router';
import { APP_NAME, HOME, TAGLINE } from '../copy';
import { duration, ms } from '../design/tokens';
import { iconSvg, type IconName } from '../ui/icons';
import { iconButton } from '../ui/pageHead';
import { HERO_CHORD, StrumHero, nextHeroStep, type HeroSound, type HeroStep } from '../ui/strumHero';

/**
 * Layar utama: nama aplikasi, gitar yang bisa langsung digenjreng ("Your First Strum"), lalu tiga menu.
 * Isi tiap menu ada di halamannya sendiri.
 */
export const mount: ScreenMount = (root, ctx) => {
  const main = document.createElement('main');
  main.className = 'screen home';

  const header = document.createElement('header');
  header.className = 'home-header';
  const titles = document.createElement('div');
  titles.className = 'home-titles';
  const h1 = document.createElement('h1');
  h1.textContent = APP_NAME;
  const tagline = document.createElement('p');
  tagline.className = 'home-tagline';
  tagline.textContent = TAGLINE;
  titles.append(h1, tagline);
  header.append(titles, iconButton('settings', HOME.settingsLabel, () => ctx.navigate('#/pengaturan')));

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  /** Dipanggil di dalam sentuhan: membuka suara (aturan iOS) lalu memberi suara gitar nilon. */
  const sound = (): HeroSound | null => {
    try {
      void ctx.engine.unlock();
      const voice = ctx.getVoice();
      const now = () => ctx.engine.ctx.currentTime;
      return {
        pluck: (i, fret, velocity) => void voice.pluck(i, fret, now(), velocity),
        strum: (dir) => voice.strum(HERO_CHORD, dir, now() + 0.01),
      };
    } catch {
      return null; // tanpa suara pun gitarnya tetap bergetar
    }
  };

  const caption = document.createElement('p');
  caption.className = 'home-caption';
  caption.id = 'home-caption';
  caption.setAttribute('aria-live', 'polite');
  let step: HeroStep = 'mulai';
  caption.textContent = HOME.heroSteps[step];

  const hero = new StrumHero({
    sound,
    flip: ctx.settings.get().leftHanded,
    reducedMotion,
    ariaLabel: HOME.heroAria,
    onStrum: (dir) => {
      const next = nextHeroStep(step, dir);
      if (next === step) return;
      step = next;
      caption.textContent = HOME.heroSteps[step];
      caption.classList.toggle('done', step === 'selesai');
      if (!reducedMotion) {
        caption.animate(
          [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: ms(duration.slow) * 2, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        );
      }
    },
  });
  hero.el.setAttribute('aria-describedby', caption.id);

  const menu = document.createElement('nav');
  menu.className = 'home-menu';
  const items: [string, IconName, string][] = [
    [HOME.setem, 'tuner', '#/setem'],
    [HOME.chord, 'chord', '#/chord'],
    [HOME.genjreng, 'strum', '#/genjreng'],
  ];
  for (const [text, icon, to] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'home-item';
    b.innerHTML = `<span class="home-item-icon">${iconSvg(icon, 26, 2)}</span><span class="home-item-text"></span><span class="home-item-go">${iconSvg('chevron', 20, 2.4)}</span>`;
    b.querySelector('.home-item-text')!.textContent = text;
    b.addEventListener('click', () => ctx.navigate(to));
    menu.append(b);
  }

  main.append(header, hero.el, caption, menu);
  root.replaceChildren(main);
  return () => hero.dispose();
};
