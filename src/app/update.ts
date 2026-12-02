// Pembaruan aplikasi: service worker versi baru menunggu sampai semua tab lama ditutup (sw.js tanpa skipWaiting).
// Supaya pemakai tidak terjebak di versi lama, begitu versi baru siap kita tawarkan "Muat ulang". Ketukan itu
// menyuruh worker baru langsung aktif (pesan SKIP_WAITING), lalu halaman dimuat ulang sekali saat pengendali berganti.
// Tidak pernah memuat ulang sendiri: latihan yang sedang berjalan tidak terganggu.

export const SKIP_WAITING = 'SKIP_WAITING';

export interface WorkerLike {
  state: string;
  postMessage(msg: unknown): void;
  addEventListener(type: 'statechange', fn: () => void): void;
}

export interface RegistrationLike {
  waiting: WorkerLike | null;
  installing: WorkerLike | null;
  addEventListener(type: 'updatefound', fn: () => void): void;
  update(): Promise<unknown>;
}

export interface ContainerLike {
  /** Ada pengendali = halaman sudah dilayani versi lama; tanpa itu (kunjungan pertama) tidak perlu tawaran. */
  controller: unknown;
  addEventListener(type: 'controllerchange', fn: () => void): void;
}

/**
 * Memanggil `onReady(apply)` sekali saat versi baru sudah terpasang dan menunggu. `apply()` mengaktifkannya;
 * `reload` dipanggil sekali setelah pengendali berganti.
 */
export function watchForUpdate(
  reg: RegistrationLike,
  container: ContainerLike,
  onReady: (apply: () => void) => void,
  reload: () => void,
): void {
  let offered = false;
  let reloading = false;
  const offer = (w: WorkerLike) => {
    if (offered || !container.controller) return;
    offered = true;
    onReady(() => w.postMessage({ type: SKIP_WAITING }));
  };
  const track = (w: WorkerLike | null) => {
    if (!w) return;
    if (w.state === 'installed') return offer(w);
    w.addEventListener('statechange', () => {
      if (w.state === 'installed') offer(w);
    });
  };
  if (reg.waiting) offer(reg.waiting);
  track(reg.installing);
  reg.addEventListener('updatefound', () => track(reg.installing));
  container.addEventListener('controllerchange', () => {
    if (!offered || reloading) return;
    reloading = true;
    reload();
  });
}
