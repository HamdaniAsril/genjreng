import type { ScreenMount } from '../app/router';

export const mount: ScreenMount = (root, ctx) => {
  root.innerHTML = `
    <main class="screen home">
      <h1>Genjreng</h1>
      <p class="tagline">Your First Strum</p>
      <nav class="menu">
        <button class="btn btn-primary" data-to="#/setem">Setem gitar</button>
        <button class="btn btn-primary" data-to="#/chord">Belajar chord</button>
        <button class="btn btn-primary" data-to="#/genjreng/pola/turun">Belajar genjreng</button>
      </nav>
    </main>`;
  const onClick = (e: Event) => {
    const to = (e.target as HTMLElement).closest<HTMLElement>('[data-to]')?.dataset.to;
    if (to) ctx.navigate(to);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
};
