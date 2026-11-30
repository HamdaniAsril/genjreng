import type { Settings, SettingsStore } from '../app/storage';
import type { ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { decideView, type CameraPreset, type GuitarView, type StringLabelOptions } from './view';

export const FPS_PROBE_MS = 2000;

export interface FpsEnv {
  raf(cb: (t: number) => void): number;
  cancel(id: number): void;
  isHidden(): boolean;
  /** Dipanggil saat halaman tersembunyi. Mengembalikan fungsi pelepas. */
  onHidden(fn: () => void): () => void;
}

/**
 * Rata-rata FPS dari interval requestAnimationFrame selama `durationMs`. Null kalau diukur tidak adil:
 * halaman tersembunyi (browser menahan frame) atau `aborted()` menjadi true. Pemanggil mengulang nanti.
 */
export function measureAvgFps(env: FpsEnv, durationMs: number, aborted: () => boolean): Promise<number | null> {
  return new Promise((resolve) => {
    let start = -1;
    let frames = 0;
    let id = 0;
    let done = false;
    let off = () => {};
    const finish = (v: number | null) => {
      if (done) return;
      done = true;
      env.cancel(id);
      off();
      resolve(v);
    };
    const tick = (t: number) => {
      if (aborted() || env.isHidden()) return finish(null);
      if (start < 0) {
        start = t;
      } else {
        frames++;
        if (t - start >= durationMs) return finish((frames * 1000) / (t - start));
      }
      id = env.raf(tick);
    };
    off = env.onHidden(() => finish(null));
    id = env.raf(tick);
  });
}

/** Tampilan yang bisa dipaksa merender tiap frame, supaya uji FPS mengukur biaya render sungguhan. */
export interface Benchmarkable {
  renderContinuouslyFor(ms: number): void;
}

export interface ViewManagerDeps {
  settings: Pick<SettingsStore, 'get' | 'set' | 'subscribe'>;
  webgl: boolean;
  load3D(): Promise<GuitarView>;
  create2D(): GuitarView;
  /** Mengukur FPS; null kalau tidak adil diukur (lihat measureAvgFps). */
  probe(aborted: () => boolean): Promise<number | null>;
}

/**
 * GuitarView tunggal untuk layar: mendelegasikan ke tampilan 3D atau 2D yang aktif dan bisa menggantinya
 * saat jalan (uji FPS gagal, atau pemakai mengubah "Tampilan gitar"). Saat ganti, keadaan yang diingat
 * (elemen, preset, kunci, tombol nama nada, kidal, sorotan) diputar ulang ke tampilan baru.
 */
class ViewFacade implements GuitarView {
  private inner: GuitarView;
  private el: HTMLElement | null = null;
  private preset: CameraPreset = 'neck';
  private chord: ChordShape | null = null;
  private labels: StringLabelOptions | null = null;
  private leftHanded: boolean;
  private highlight: { i: StrIdx; tone: 'aktif' | 'masalah' } | null = null;
  private seq = 0;
  private probed = false;
  private probing = false;
  private probeToken = 0;
  private lastFellBack: boolean;
  private lastSettingLH: boolean;
  private unsub: () => void;

  constructor(
    private readonly d: ViewManagerDeps,
    initial: GuitarView,
    private view3d: GuitarView | null,
    private no3d: boolean,
  ) {
    this.inner = initial;
    const s = d.settings.get();
    this.leftHanded = s.leftHanded;
    this.lastFellBack = s.autoFellBack;
    this.lastSettingLH = s.leftHanded;
    initial.setLeftHanded(this.leftHanded);
    this.unsub = d.settings.subscribe((n) => this.onSettings(n));
    void this.apply(this.wanted(s)); // pengaturan bisa berubah selama 3D dimuat
  }

  get kind(): '3d' | '2d' {
    return this.inner.kind;
  }

  mount(el: HTMLElement): void {
    this.el = el;
    this.inner.mount(el);
    this.maybeProbe();
  }

  unmount(): void {
    this.el = null;
    this.probeToken++;
    this.inner.unmount();
  }

  setPreset(p: CameraPreset): void {
    this.preset = p;
    this.inner.setPreset(p);
  }

  showChord(c: ChordShape | null): void {
    this.chord = c;
    this.inner.showChord(c);
  }

  showStringLabels(opts: StringLabelOptions | null): void {
    this.labels = opts;
    this.inner.showStringLabels(opts);
  }

  setLeftHanded(on: boolean): void {
    this.leftHanded = on;
    this.inner.setLeftHanded(on);
  }

  vibrate(i: StrIdx, fret: number, when: number): void {
    this.inner.vibrate(i, fret, when);
  }

  strumArrow(dir: 'D' | 'U', when: number): void {
    this.inner.strumArrow(dir, when);
  }

  highlightString(i: StrIdx | null, tone: 'aktif' | 'masalah' = 'aktif'): void {
    this.highlight = i === null ? null : { i, tone };
    this.inner.highlightString(i, tone);
  }

  dispose(): void {
    this.unsub();
    this.seq++;
    this.probeToken++;
    this.inner.dispose();
  }

  /**
   * Tampilan yang diinginkan. Pada peluncuran, autoFellBack (hasil uji FPS sebelumnya) menang atas
   * decideView; avgFps tidak dikirim (null) karena hasil ukurnya hanya hidup di sesi itu.
   */
  private wanted(s: Settings): '3d' | '2d' {
    if (s.view === 'otomatis' && s.autoFellBack) return '2d';
    if (this.no3d) return '2d';
    return decideView(s.view, true, null);
  }

  private onSettings(s: Settings): void {
    if (s.leftHanded !== this.lastSettingLH) {
      this.lastSettingLH = s.leftHanded;
      this.setLeftHanded(s.leftHanded);
    }
    // Pemakai memilih ulang setelah jatuh otomatis: uji FPS boleh berjalan lagi.
    if (this.lastFellBack && !s.autoFellBack) this.probed = false;
    this.lastFellBack = s.autoFellBack;
    void this.apply(this.wanted(s));
  }

  private async apply(kind: '3d' | '2d'): Promise<void> {
    const my = ++this.seq;
    if (kind === this.inner.kind) return;
    if (kind === '3d') {
      try {
        this.view3d ??= await this.d.load3D();
      } catch (err) {
        console.warn(err);
        this.no3d = true;
        kind = '2d';
      }
      if (my !== this.seq || kind === this.inner.kind) return;
    }
    this.swap(kind === '3d' ? this.view3d! : this.d.create2D());
  }

  private swap(next: GuitarView): void {
    const old = this.inner;
    old.unmount();
    // 3D hidup sepanjang aplikasi (satu konteks WebGL); 2D murah dibuat ulang.
    if (old !== this.view3d) old.dispose();
    this.inner = next;
    this.probeToken++;
    next.setLeftHanded(this.leftHanded);
    next.setPreset(this.preset);
    next.showChord(this.chord);
    next.showStringLabels(this.labels);
    next.highlightString(this.highlight?.i ?? null, this.highlight?.tone);
    if (this.el) {
      next.mount(this.el);
      this.maybeProbe();
    }
  }

  private maybeProbe(): void {
    if (!this.el || this.inner.kind !== '3d' || this.probed || this.probing) return;
    if (this.d.settings.get().view !== 'otomatis') return;
    const token = ++this.probeToken;
    this.probing = true;
    if ('renderContinuouslyFor' in this.inner) (this.inner as unknown as Benchmarkable).renderContinuouslyFor(FPS_PROBE_MS);
    void this.d.probe(() => token !== this.probeToken).then((fps) => {
      this.probing = false;
      if (fps === null) {
        this.maybeProbe(); // tidak adil diukur: ulangi kalau masih terpasang
        return;
      }
      this.probed = true;
      // Pemakai bisa mengganti pilihan selama uji: hanya simpan kalau masih otomatis.
      if (this.d.settings.get().view !== 'otomatis') return;
      if (decideView('otomatis', true, fps) === '2d') this.d.settings.set({ autoFellBack: true });
    });
  }
}

/** Membuat tampilan awal sesuai pengaturan lalu mengembalikan fasad yang bisa berganti tampilan. */
export async function createViewManager(d: ViewManagerDeps): Promise<GuitarView> {
  let no3d = !d.webgl;
  let view3d: GuitarView | null = null;
  const s = d.settings.get();
  const flat = (s.view === 'otomatis' && s.autoFellBack) || no3d || decideView(s.view, true, null) === '2d';
  if (!flat) {
    try {
      view3d = await d.load3D();
    } catch (err) {
      console.warn(err);
      no3d = true;
    }
  }
  return new ViewFacade(d, view3d ?? d.create2D(), view3d, no3d);
}
