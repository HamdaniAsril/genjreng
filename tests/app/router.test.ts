import { matchRoute, type Route } from '../../src/app/router';
const r = (pattern: string): Route => ({ pattern, load: async () => ({ mount: () => () => {} }) });
const routes = [r('#/'), r('#/chord/:name'), r('#/genjreng/pola/:pattern'), r('#/genjreng/rangkaian')];
test('empty hash matches root', () => expect(matchRoute(routes, '')?.route.pattern).toBe('#/'));
test('extracts params', () => expect(matchRoute(routes, '#/chord/Em')?.params).toEqual({ name: 'Em' }));
test('static route without params', () => expect(matchRoute(routes, '#/genjreng/rangkaian')?.params).toEqual({}));
test('unknown route is null', () => expect(matchRoute(routes, '#/tidak-ada')).toBeNull());
test('trailing slash tolerated', () => expect(matchRoute(routes, '#/chord/Am/')?.params).toEqual({ name: 'Am' }));

describe('startRouter load failure', () => {
  type Fake = { tag: string; className: string; textContent: string; children: Fake[]; listeners: Record<string, () => void>; type?: string; append(...c: Fake[]): void; replaceChildren(...c: Fake[]): void; addEventListener(t: string, f: () => void): void };
  const make = (tag: string): Fake => ({
    tag, className: '', textContent: '', children: [], listeners: {},
    append(...c) { this.children.push(...c); },
    replaceChildren(...c) { this.children = c; },
    addEventListener(t, f) { this.listeners[t] = f; },
  });
  const find = (n: Fake, tag: string): Fake | undefined =>
    n.tag === tag ? n : n.children.map((c) => find(c, tag)).find(Boolean);
  afterEach(() => vi.unstubAllGlobals());

  test('rejected load shows error screen and retry re-runs the route', async () => {
    vi.stubGlobal('document', { createElement: make });
    vi.stubGlobal('window', { addEventListener: () => {}, scrollTo: () => {} });
    vi.stubGlobal('location', { hash: '#/', replace: () => {} });
    let calls = 0;
    let mounted = 0;
    const route: Route = {
      pattern: '#/',
      load: async () => {
        if (++calls === 1) throw new Error('offline');
        return { mount: () => { mounted++; return () => {}; } };
      },
    };
    const root = make('div');
    const { startRouter } = await import('../../src/app/router');
    startRouter(root as unknown as HTMLElement, {} as never, [route]);
    await vi.waitFor(() => expect(find(root, 'p')?.textContent).toBe('Gagal memuat halaman.'));
    const btn = find(root, 'button')!;
    expect(btn.textContent).toBe('Coba lagi');
    btn.listeners.click();
    await vi.waitFor(() => expect(mounted).toBe(1));
    expect(calls).toBe(2);
  });
});
