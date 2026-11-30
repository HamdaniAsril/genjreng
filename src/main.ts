import './app/styles.css';
import type { AppContext } from './app/context';
import { startRouter, type Route } from './app/router';
import { AudioEngine } from './audio/engine';
import { shouldShowSilentHint } from './audio/silentHint';
import { MicInput } from './mic/input';
import { VoiceProvider } from './audio/voiceProvider';
import { SILENT_HINT } from './copy';
import { banner } from './ui/components';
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
};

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

const segera = () => import('./screens/segera');

const routes: Route[] = [
  { pattern: '#/', load: () => import('./screens/home') },
  { pattern: '#/pengaturan', load: () => import('./screens/settings') },
  { pattern: '#/tentang', load: () => import('./screens/about') },
  { pattern: '#/uji-suara', load: () => import('./screens/devSound') },
  { pattern: '#/uji-gitar', load: () => import('./screens/devGuitar') },
  { pattern: '#/setem', load: () => import('./screens/tuner') },
  { pattern: '#/chord', load: segera },
  { pattern: '#/chord/:name', load: segera },
  { pattern: '#/genjreng/pola/:pattern', load: segera },
  { pattern: '#/genjreng/pindah', load: segera },
  { pattern: '#/genjreng/rangkaian', load: segera },
];

startRouter(document.getElementById('app')!, ctx, routes);
