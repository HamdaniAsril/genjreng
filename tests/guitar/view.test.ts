import { SettingsStore, type Settings } from '../../src/app/storage';
import { decideView, detectWebGL, viewChoicePatch, type CameraPreset, type GuitarView, type StringLabelOptions } from '../../src/guitar/view';
import type { StrIdx } from '../../src/music/theory';
import { FPS_PROBE_MS, createViewManager, measureAvgFps, type FpsEnv, type ViewManagerDeps } from '../../src/guitar/viewManager';
import { CHORDS, type ChordShape } from '../../src/music/chords';

test.each([['3d', false, null, '3d'], ['otomatis', false, null, '2d'], ['otomatis', true, 20, '2d'], ['otomatis', true, 50, '3d'], ['2d', true, 60, '2d']] as const)
  ('decideView(%s, %s, %s) = %s', (m, w, f, out) => expect(decideView(m, w, f)).toBe(out));
test('decideView: otomatis with unmeasured fps and webgl is 3d; 24 fps is enough', () => {
  expect(decideView('otomatis', true, null)).toBe('3d');
  expect(decideView('otomatis', true, 24)).toBe('3d');
});

test('detectWebGL: webgl2, webgl fallback, none, throwing', () => {
  expect(detectWebGL(() => ({ getContext: (id) => (id === 'webgl2' ? {} : null) }))).toBe(true);
  expect(detectWebGL(() => ({ getContext: (id) => (id === 'webgl' ? {} : null) }))).toBe(true);
  expect(detectWebGL(() => ({ getContext: () => null }))).toBe(false);
  expect(detectWebGL(() => { throw new Error('no canvas'); })).toBe(false);
});

const memKV = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

class FakeView implements GuitarView {
  log: string[] = [];
  mountedOn: HTMLElement | null = null;
  disposed = false;
  labelOpts: StringLabelOptions | null = null;
  constructor(readonly kind: '3d' | '2d') {}
  mount(el: HTMLElement) { this.mountedOn = el; this.log.push('mount'); }
  unmount() { this.mountedOn = null; this.log.push('unmount'); }
  setPreset(p: CameraPreset) { this.log.push(`preset:${p}`); }
  showChord(c: ChordShape | null) { this.log.push(`chord:${c?.name ?? 'none'}`); }
  showStringLabels(opts: StringLabelOptions | null) { this.labelOpts = opts; this.log.push(`labels:${opts !== null}`); }
  setLeftHanded(on: boolean) { this.log.push(`lh:${on}`); }
  vibrate() { this.log.push('vibrate'); }
  strumArrow() { this.log.push('arrow'); }
  highlightString(i: number | null, tone?: string) { this.log.push(`hl:${i}:${tone}`); }
  dispose() { this.disposed = true; this.log.push('dispose'); }
}

const el = { tag: 'holder' } as unknown as HTMLElement;
const tick = () => new Promise((r) => setTimeout(r, 0));

function setup(init: Partial<Settings> = {}, over: Partial<ViewManagerDeps> = {}) {
  const settings = new SettingsStore(memKV());
  settings.set(init);
  const v3 = new FakeView('3d');
  const twos: FakeView[] = [];
  const probes: { aborted: () => boolean; resolve: (v: number | null) => void }[] = [];
  const deps: ViewManagerDeps = {
    settings,
    webgl: true,
    load3D: async () => v3,
    create2D: () => { const v = new FakeView('2d'); twos.push(v); return v; },
    probe: (aborted) => new Promise((resolve) => probes.push({ aborted, resolve })),
    ...over,
  };
  return { settings, v3, twos, probes, deps };
}

describe('view facade', () => {
  test('otomatis with webgl starts on 3d and applies settings.leftHanded', async () => {
    const t = setup({ leftHanded: true });
    const v = await createViewManager(t.deps);
    expect(v.kind).toBe('3d');
    expect(t.v3.log).toContain('lh:true');
  });

  test('settings.leftHanded changes reach the active view', async () => {
    const t = setup();
    await createViewManager(t.deps);
    t.settings.set({ leftHanded: true });
    expect(t.v3.log.at(-1)).toBe('lh:true');
  });

  test('forced 2d, autoFellBack and missing webgl all start on 2d without loading 3d', async () => {
    for (const [init, webgl] of [[{ view: '2d' }, true], [{ autoFellBack: true }, true], [{}, false], [{ view: '3d' }, false]] as const) {
      const load3D = vi.fn(async () => new FakeView('3d'));
      const t = setup(init, { webgl, load3D });
      expect((await createViewManager(t.deps)).kind).toBe('2d');
      expect(load3D).not.toHaveBeenCalled();
    }
  });

  test('forced 3d with failing load falls back to 2d silently and does not set autoFellBack', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const t = setup({ view: '3d' }, { load3D: async () => { throw new Error('boom'); } });
    expect((await createViewManager(t.deps)).kind).toBe('2d');
    expect(t.settings.get().autoFellBack).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  test('swap replays mount, preset, chord, leftHanded and highlight onto the new view', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    v.setPreset('body');
    v.showChord(CHORDS.G);
    v.setLeftHanded(true);
    v.highlightString(3, 'masalah');
    t.settings.set({ view: '2d' });
    const two = t.twos[0];
    expect(v.kind).toBe('2d');
    expect(t.v3.mountedOn).toBeNull();
    expect(t.v3.disposed).toBe(false);
    expect(two.log).toEqual(['lh:true', 'preset:body', 'chord:G', 'labels:false', 'hl:3:masalah', 'mount']);
    expect(two.mountedOn).toBe(el);
  });

  test('swap replays string labels onto the new view', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    const opts = { onTap: () => {}, done: [2] as StrIdx[], letters: ['E', 'A', 'D', 'G', 'B', 'E'] };
    v.showStringLabels(opts);
    t.settings.set({ view: '2d' });
    expect(t.twos[0].log).toContain('labels:true');
    expect(t.twos[0].labelOpts).toBe(opts);
  });

  test('labels turned off while on 2d are replayed as false when swapping back to 3d', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    v.showStringLabels({ onTap: () => {}, done: [], letters: [] });
    t.settings.set({ view: '2d' });
    v.showStringLabels(null);
    t.v3.log.length = 0;
    t.settings.set({ view: '3d' });
    await tick();
    expect(t.v3.log).toContain('labels:false');
    expect(t.v3.log).not.toContain('labels:true');
  });

  test('swap while unmounted does not mount; delegation goes to the new view', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    t.settings.set({ view: '2d' });
    expect(t.twos[0].mountedOn).toBeNull();
    v.vibrate(0, 0, 1);
    v.strumArrow('D', 1);
    expect(t.twos[0].log).toEqual(expect.arrayContaining(['vibrate', 'arrow']));
    expect(t.v3.log).not.toContain('vibrate');
  });

  test('swapping back to 3d reuses the same 3d view and disposes the 2d one', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    t.settings.set({ view: '2d' });
    t.settings.set({ view: '3d' });
    await tick();
    expect(v.kind).toBe('3d');
    expect(t.twos[0].disposed).toBe(true);
  });

  test('a 3d load that fails at runtime keeps 2d and stops asking for 3d', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const load3D = vi.fn<() => Promise<GuitarView>>().mockRejectedValue(new Error('x'));
    const t = setup({ view: '2d' }, { load3D });
    const v = await createViewManager(t.deps);
    t.settings.set({ view: '3d' });
    await tick();
    t.settings.set({ view: '3d', leftHanded: true });
    await tick();
    expect(v.kind).toBe('2d');
    expect(load3D).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});

describe('fps probe and autoFellBack', () => {
  test('probe starts on first mount in otomatis, only once after a result', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    expect(t.probes).toHaveLength(1);
    t.probes[0].resolve(58);
    await tick();
    v.unmount();
    v.mount(el);
    expect(t.probes).toHaveLength(1);
    expect(v.kind).toBe('3d');
    expect(t.settings.get().autoFellBack).toBe(false);
  });

  test('no probe when the user forced 3d', async () => {
    const t = setup({ view: '3d' });
    (await createViewManager(t.deps)).mount(el);
    expect(t.probes).toHaveLength(0);
  });

  test('low fps swaps to 2d live and saves autoFellBack', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    v.showChord(CHORDS.C);
    t.probes[0].resolve(12);
    await tick();
    expect(t.settings.get().autoFellBack).toBe(true);
    expect(t.settings.get().view).toBe('otomatis');
    expect(v.kind).toBe('2d');
    expect(t.twos[0].mountedOn).toBe(el);
    expect(t.twos[0].log).toContain('chord:C');
  });

  test('an aborted probe (hidden page) is not a failure and retries on the next mount', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    v.unmount();
    expect(t.probes[0].aborted()).toBe(true);
    t.probes[0].resolve(null);
    await tick();
    expect(t.settings.get().autoFellBack).toBe(false);
    v.mount(el);
    expect(t.probes).toHaveLength(2);
    expect(t.probes[1].aborted()).toBe(false);
  });

  test('choosing a view in Settings resets autoFellBack and swaps live', async () => {
    const t = setup({ autoFellBack: true });
    const v = await createViewManager(t.deps);
    expect(v.kind).toBe('2d');
    t.settings.set(viewChoicePatch('otomatis'));
    await tick();
    expect(t.settings.get().autoFellBack).toBe(false);
    expect(v.kind).toBe('3d');
  });

  test('after a Settings reset the probe may run again', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    t.probes[0].resolve(10);
    await tick();
    expect(v.kind).toBe('2d');
    t.settings.set(viewChoicePatch('otomatis'));
    await tick();
    expect(v.kind).toBe('3d');
    expect(t.probes).toHaveLength(2);
  });

  test('viewChoicePatch always clears autoFellBack', () => {
    expect(viewChoicePatch('3d')).toEqual({ view: '3d', autoFellBack: false });
  });
});

describe('probe renders continuously', () => {
  test('3d inner is asked to render continuously for the probe duration', async () => {
    const calls: number[] = [];
    const v3 = Object.assign(new FakeView('3d'), { renderContinuouslyFor: (ms: number) => calls.push(ms) });
    const t = setup({}, { load3D: async () => v3 });
    (await createViewManager(t.deps)).mount(el);
    expect(calls).toEqual([FPS_PROBE_MS]);
  });

  test('a view change during the probe prevents saving autoFellBack', async () => {
    const t = setup();
    const v = await createViewManager(t.deps);
    v.mount(el);
    t.settings.set({ view: '3d' });
    t.probes[0].resolve(5);
    await tick();
    expect(t.settings.get().autoFellBack).toBe(false);
  });
});

describe('measureAvgFps', () => {
  function fakeEnv() {
    let cb: ((t: number) => void) | null = null;
    let hidden = false;
    const hiddenFns: (() => void)[] = [];
    const env: FpsEnv = {
      raf: (f) => { cb = f; return 1; },
      cancel: () => { cb = null; },
      isHidden: () => hidden,
      onHidden: (fn) => { hiddenFns.push(fn); return () => {}; },
    };
    const frame = (t: number) => { const f = cb; cb = null; f?.(t); };
    return { env, frame, hide: () => { hidden = true; hiddenFns.forEach((f) => f()); } };
  }

  test('60 fps over two seconds', async () => {
    const { env, frame } = fakeEnv();
    const p = measureAvgFps(env, 2000, () => false);
    for (let t = 0; t <= 2100; t += 1000 / 60) frame(t);
    expect(await p).toBeCloseTo(60, 0);
  });

  test('20 fps is reported as 20', async () => {
    const { env, frame } = fakeEnv();
    const p = measureAvgFps(env, 2000, () => false);
    for (let t = 0; t <= 2100; t += 50) frame(t);
    expect(await p).toBeCloseTo(20, 0);
  });

  test('hidden page aborts with null', async () => {
    const { env, frame, hide } = fakeEnv();
    const p = measureAvgFps(env, 2000, () => false);
    frame(0); frame(16);
    hide();
    expect(await p).toBeNull();
  });

  test('aborted() aborts with null', async () => {
    const { env, frame } = fakeEnv();
    let stop = false;
    const p = measureAvgFps(env, 2000, () => stop);
    frame(0); stop = true; frame(16);
    expect(await p).toBeNull();
  });
});
