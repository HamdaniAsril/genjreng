import './app/styles.css';
import type { AppContext } from './app/context';
import { startRouter, type Route } from './app/router';
import { ProgressStore, SettingsStore, type KV } from './app/storage';

let kv: KV | null = null;
try {
  kv = window.localStorage;
} catch {
  kv = null;
}

const ctx: AppContext = {
  navigate(hash) {
    location.hash = hash;
  },
  progress: new ProgressStore(kv),
  settings: new SettingsStore(kv),
};

const segera = () => import('./screens/segera');

const routes: Route[] = [
  { pattern: '#/', load: () => import('./screens/home') },
  { pattern: '#/pengaturan', load: () => import('./screens/settings') },
  { pattern: '#/tentang', load: () => import('./screens/about') },
  { pattern: '#/setem', load: segera },
  { pattern: '#/chord', load: segera },
  { pattern: '#/chord/:name', load: segera },
  { pattern: '#/genjreng/pola/:pattern', load: segera },
  { pattern: '#/genjreng/pindah', load: segera },
  { pattern: '#/genjreng/rangkaian', load: segera },
];

startRouter(document.getElementById('app')!, ctx, routes);
