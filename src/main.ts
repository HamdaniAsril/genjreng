import './app/styles.css';
import type { AppContext } from './app/context';
import { startRouter, type Route } from './app/router';

const ctx: AppContext = {
  navigate(hash) {
    location.hash = hash;
  },
};

const routes: Route[] = [
  { pattern: '#/', load: () => import('./screens/home') },
  { pattern: '#/setem', load: () => import('./screens/segera') },
  { pattern: '#/chord', load: () => import('./screens/segera') },
  { pattern: '#/genjreng/pola/:pattern', load: () => import('./screens/segera') },
];

startRouter(document.getElementById('app')!, ctx, routes);
