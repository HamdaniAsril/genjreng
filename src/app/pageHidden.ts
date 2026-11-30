/** Memanggil `fn` saat halaman tersembunyi (layar dikunci, pindah aplikasi). Mengembalikan fungsi pelepas. */
export function onPageHidden(fn: () => void): () => void {
  const handler = () => {
    if (document.visibilityState === 'hidden') fn();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
