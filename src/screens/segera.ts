import type { ScreenMount } from '../app/router';

export const mount: ScreenMount = (root, ctx) => {
  root.innerHTML = `
    <main class="screen">
      <h1>Segera hadir</h1>
      <p>Bagian ini sedang disiapkan.</p>
      <button class="btn">Kembali</button>
    </main>`;
  const btn = root.querySelector('button')!;
  const onClick = () => ctx.navigate('#/');
  btn.addEventListener('click', onClick);
  return () => btn.removeEventListener('click', onClick);
};
