import './app/tokens.css';
import { applyTheme } from './app/theme';
import './app/styles.css';
import type { AppContext } from './app/context';
import { startRouter, type Route } from './app/router';
import { AudioEngine } from './audio/engine';
import { shouldShowSilentHint } from './audio/silentHint';
import { MicInput } from './mic/input';
import { VoiceProvider } from './audio/voiceProvider';
import { COMMON, SILENT_HINT, UPDATE } from './copy';
import { watchForUpdate } from './app/update';
import { moveToNewHome, probeUrl } from './app/moved';
import { armIntro } from './app/intro';
import { playSplash, reducedMotion } from './ui/homeIntro';
import { banner } from './ui/components';
import { createCuteView } from './guitar/cuteView';
import type { GuitarView } from './guitar/view';
import { ProgressStore, SettingsStore, type KV } from './app/storage';

let kv: KV | null = null;
try {
  kv = window.localStorage;
} catch {
  kv = null;
}

const engine = new AudioEngine({
  createContext: () => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      return new AC({ latencyHint: 'interactive' });
    } catch {
      return new AC();
    }
  },
  nav: navigator as unknown as { audioSession?: { type: string } },
});
const voices = new VoiceProvider(engine);
const md = navigator.mediaDevices;
const mic = new MicInput(engine, md?.getUserMedia ? (c) => md.getUserMedia(c) : undefined);

let guitarView: GuitarView | null = null;

const ctx: AppContext = {
  navigate(hash) {
    location.hash = hash;
  },
  progress: new ProgressStore(kv),
  settings: new SettingsStore(kv),
  engine,
  mic,
  getVoice: () => voices.getVoice(),
  sampleStatus: () => voices.sampleStatus(),
  onSampleStatus: (fn) => voices.onSampleStatus(fn),
  getView: () => {
    if (!guitarView) {
      const v = createCuteView(engine);
      v.setLeftHanded(ctx.settings.get().leftHanded);
      ctx.settings.subscribe((s) => v.setLeftHanded(s.leftHanded));
      guitarView = v;
    }
    return Promise.resolve(guitarView);
  },
};

// Alamat lama (hamdaniasril.github.io) → domain sendiri, begitu domain itu bisa dibuka (src/app/moved.ts).
void moveToNewHome(location, probeUrl);

// Tema tampilan (gelap/terang) dari Pengaturan, sekarang dan setiap kali berubah.
applyTheme(ctx.settings.get().theme);
ctx.settings.subscribe((s) => applyTheme(s.theme));

// Petunjuk mode senyap: sekali, di kerangka aplikasi, saat bunyi pertama diputar.
engine.onFirstSound(() => {
  if (!shouldShowSilentHint(navigator, ctx.settings.get().silentHintSeen)) return;
  const bar = banner(SILENT_HINT, () => {
    ctx.settings.set({ silentHintSeen: true });
    bar.remove();
  });
  bar.classList.add('shell-banner');
  document.body.append(bar);
});

const routes: Route[] = [
  { pattern: '#/', load: () => import('./screens/home') },
  { pattern: '#/pengaturan', load: () => import('./screens/settings') },
  { pattern: '#/tentang', load: () => import('./screens/about') },
  { pattern: '#/uji-suara', load: () => import('./screens/devSound') },
  { pattern: '#/uji-gitar', load: () => import('./screens/devGuitar') },
  { pattern: '#/uji-gitar-lucu', load: () => import('./screens/devCuteGuitar') },
  { pattern: '#/setem', load: () => import('./screens/tuner') },
  // Belajar Chord langsung membuka kunci terakhir; semua kunci ada di Buku Chord.
  { pattern: '#/chord', load: () => import('./screens/chordLesson').then((m) => ({ mount: m.mountLast })) },
  { pattern: '#/buku-chord', load: () => import('./screens/chordList') },
  { pattern: '#/chord/pengantar', load: () => import('./screens/chordList').then((m) => ({ mount: m.mountIntro })) },
  { pattern: '#/chord/:name', load: () => import('./screens/chordLesson') },
  { pattern: '#/genjreng', load: () => import('./screens/strumLesson') },
  // Alamat lama (daftar latihan versi pertama) → langsung ke layar genjreng.
  { pattern: '#/genjreng/pola/:pattern', load: () => import('./screens/strumLesson').then((m) => ({ mount: m.redirectToStrum })) },
  { pattern: '#/genjreng/pindah', load: () => import('./screens/strumLesson').then((m) => ({ mount: m.redirectToStrum })) },
  { pattern: '#/genjreng/rangkaian', load: () => import('./screens/strumLesson').then((m) => ({ mount: m.redirectToStrum })) },
];

// Pembukaan saat halaman dimuat: penuh di layar utama (src/screens/home.ts), pendek di halaman lain.
if (!armIntro(location.hash) && !reducedMotion()) playSplash();
startRouter(document.getElementById('app')!, ctx, routes);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  sw.register('./sw.js')
    .then((reg) => {
      // Versi baru siap: popup kecil di atas dengan tombol Muat ulang (tidak memuat ulang sendiri).
      watchForUpdate(reg, sw, (apply) => showUpdatePopup(apply), () => location.reload());
      // Cek versi baru setiap kali aplikasi kembali dibuka dari latar belakang.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}

function showUpdatePopup(apply: () => void): void {
  const pop = document.createElement('div');
  pop.className = 'toast update-pop';
  pop.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = UPDATE.available;
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'toast-action';
  go.textContent = UPDATE.reload;
  go.addEventListener('click', () => {
    go.disabled = true;
    apply();
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '×';
  close.setAttribute('aria-label', COMMON.close);
  close.addEventListener('click', () => pop.remove());
  pop.append(text, go, close);
  document.body.append(pop);
}
