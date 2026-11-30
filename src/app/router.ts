import type { AppContext } from './context';

export type ScreenMount = (
  root: HTMLElement,
  ctx: AppContext,
  params: Record<string, string>,
) => () => void;

export interface Route {
  pattern: string;
  load: () => Promise<{ mount: ScreenMount }>;
}

function segments(hash: string): string[] {
  const path = hash.replace(/^#\/?/, '');
  return path.split('/').filter((s) => s !== '');
}

/** Returns the first route (in array order) whose pattern fits the hash. */
export function matchRoute(
  routes: Route[],
  hash: string,
): { route: Route; params: Record<string, string> } | null {
  const parts = segments(hash);
  for (const route of routes) {
    const pat = segments(route.pattern);
    if (pat.length !== parts.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < pat.length; i++) {
      if (pat[i].startsWith(':')) {
        try {
          params[pat[i].slice(1)] = decodeURIComponent(parts[i]);
        } catch {
          ok = false;
          break;
        }
      } else if (pat[i] !== parts[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { route, params };
  }
  return null;
}

export function startRouter(root: HTMLElement, ctx: AppContext, routes: Route[]): void {
  let cleanup: (() => void) | null = null;
  let token = 0;

  async function render(): Promise<void> {
    const mine = ++token;
    const match = matchRoute(routes, location.hash);
    if (!match) {
      location.replace('#/');
      return;
    }
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    root.replaceChildren();
    const { mount } = await match.route.load();
    if (mine !== token) return;
    cleanup = mount(root, ctx, match.params);
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => void render());
  void render();
}
