import { CHORD_INTRO, COMMON } from '../copy';

/**
 * Pengantar Belajar Chord sebagai popup di atas layar, bergaya sama dengan popup layar setem (gelap, ×).
 * Empat kartu bergantian lewat tombol Lanjut; tidak hilang sendiri karena isinya perlu dibaca.
 * `onDone` dipanggil saat selesai atau ditutup (×) — keduanya dianggap sudah membaca, supaya tidak muncul terus.
 */
export function introPopup(onDone: () => void): { el: HTMLElement; close(): void } {
  const cards = CHORD_INTRO.cards;
  let index = 0;

  const el = document.createElement('section');
  el.className = 'toast intro-pop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'intro-pop-title');

  const title = document.createElement('h2');
  title.className = 'intro-pop-title';
  title.id = 'intro-pop-title';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '×';
  close.setAttribute('aria-label', COMMON.close);
  const top = document.createElement('div');
  top.className = 'intro-pop-top';
  top.append(title, close);

  const body = document.createElement('p');
  body.className = 'intro-pop-body';
  const step = document.createElement('span');
  step.className = 'intro-pop-step';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'intro-pop-next';
  const foot = document.createElement('div');
  foot.className = 'intro-pop-foot';
  foot.append(step, next);
  el.append(top, body, foot);

  let open = true;
  const finish = () => {
    if (!open) return;
    open = false;
    el.remove();
    onDone();
  };
  const render = () => {
    const card = cards[index];
    title.textContent = card.title;
    body.textContent = card.body;
    step.textContent = CHORD_INTRO.progress(index + 1, cards.length);
    next.textContent = index === cards.length - 1 ? CHORD_INTRO.finish : CHORD_INTRO.next;
  };
  next.addEventListener('click', () => {
    if (index < cards.length - 1) {
      index++;
      render();
    } else finish();
  });
  close.addEventListener('click', finish);
  render();

  return {
    el,
    // Keluar halaman tanpa selesai: popup hilang, tapi pengantar belum dianggap dibaca.
    close: () => {
      open = false;
      el.remove();
    },
  };
}
