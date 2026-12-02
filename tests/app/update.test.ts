import { SKIP_WAITING, watchForUpdate, type WorkerLike } from '../../src/app/update';

class FakeWorker implements WorkerLike {
  sent: unknown[] = [];
  private fns: (() => void)[] = [];
  constructor(public state: string) {}
  postMessage(m: unknown) { this.sent.push(m); }
  addEventListener(_t: 'statechange', fn: () => void) { this.fns.push(fn); }
  set(state: string) { this.state = state; this.fns.forEach((f) => f()); }
}

function setup(o: { waiting?: FakeWorker; installing?: FakeWorker; controller?: boolean }) {
  const reg = {
    waiting: o.waiting ?? null,
    installing: o.installing ?? null,
    found: [] as (() => void)[],
    addEventListener(_t: 'updatefound', fn: () => void) { this.found.push(fn); },
    update: () => Promise.resolve(),
  };
  const change: (() => void)[] = [];
  const container = { controller: o.controller === false ? null : {}, addEventListener: (_t: 'controllerchange', fn: () => void) => change.push(fn) };
  const offers: (() => void)[] = [];
  let reloads = 0;
  watchForUpdate(reg, container, (apply) => offers.push(apply), () => reloads++);
  return { reg, offers, change: () => change.forEach((f) => f()), reloads: () => reloads };
}

test('a version already waiting is offered once; tapping sends SKIP_WAITING, then one reload', () => {
  const w = new FakeWorker('installed');
  const s = setup({ waiting: w });
  expect(s.offers).toHaveLength(1);
  s.offers[0]();
  expect(w.sent).toEqual([{ type: SKIP_WAITING }]);
  s.change();
  s.change();
  expect(s.reloads()).toBe(1);
});

test('a version found later is offered when it finishes installing', () => {
  const s = setup({});
  const w = new FakeWorker('installing');
  s.reg.installing = w;
  s.reg.found.forEach((f) => f());
  expect(s.offers).toHaveLength(0);
  w.set('installed');
  expect(s.offers).toHaveLength(1);
});

test('first visit (no controller yet): nothing is offered and nothing reloads', () => {
  const w = new FakeWorker('installing');
  const s = setup({ installing: w, controller: false });
  w.set('installed');
  expect(s.offers).toHaveLength(0);
  s.change();
  expect(s.reloads()).toBe(0);
});
