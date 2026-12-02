import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AudioEngine } from '../audio/engine';
import { VisualQueue } from '../audio/scheduler';
import { GUITAR_VIEW } from '../copy';
import { color, guitar } from '../design/tokens';
import { maxFret, type ChordShape } from '../music/chords';
import type { StrIdx } from '../music/theory';
import { CALIBRATION as C, type Vec3 } from './calibration';
import { fingerDotPosition, markerPosition, stringSpacingAtNut } from './geometry';
import {
  CAMERA_TILT_DEG,
  VIB_DURATION_S,
  codeStrings,
  displayRows,
  dotDiameter,
  fretFraction,
  frameDistance,
  guitarBasis,
  headStrings,
  presetFlip,
  presetFrame,
  neckLastFret,
  pluckGlow,
  presetView,
  stringDisplacement,
  strumArrowPath,
  toDisplay,
  type CodeString,
} from './layout3d';
import { applyDrag, isRotated, type OrbitState } from './orbit';
import { StringLabelButtons } from './stringLabels';
import type { CameraPreset, GuitarView, StringLabelOptions } from './view';

const FOV = 30;
const TWEEN_MS = 300;
const ARROW_MOVE_S = 0.18;
const ARROW_FADE_S = 0.3;
const DOT_COLOR = color.accent;
const TONE_COLOR = { aktif: color.accent, masalah: color.problem } as const;
const HIGHLIGHT_RADIUS = 1.8;
/** ✕/○ selebar satu jarak antarsenar, supaya tanda di senar bersebelahan tidak bertumpuk. */
const MARKER_SPACINGS = 1;
const ARROW_HEIGHT_RADII = 0.8;
/** Jarak pusat tombol nama nada dari tepi kiri/kanan tampilan. */
const LABEL_INSET_PX = 40;

let shared: Promise<GuitarView> | null = null;

/**
 * Satu GuitarView 3D (satu konteks WebGL) untuk seluruh umur aplikasi. Panggilan berikutnya
 * mengembalikan janji yang sama; kalau gagal (tanpa WebGL, model tak termuat), panggilan berikutnya mencoba lagi.
 */
export function getScene3D(engine: AudioEngine): Promise<GuitarView> {
  if (!shared) {
    shared = createScene3D(engine).catch((err) => {
      shared = null;
      throw err;
    });
  }
  return shared;
}

/** Membuat tampilan baru. Layar memakai getScene3D supaya hanya ada satu konteks WebGL. */
export async function createScene3D(engine: AudioEngine): Promise<GuitarView> {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  try {
    const gltf = await new GLTFLoader().loadAsync(C.modelUrl);
    return new Scene3DView(renderer, gltf.scene, engine);
  } catch (err) {
    renderer.dispose();
    throw err;
  }
}

interface Vibration {
  start: number;
  fretFrac: number;
}

interface ArrowAnim {
  start: number;
  dir: 'D' | 'U';
}

interface CamParams {
  target: Vector3;
  dist: number;
  orbit: OrbitState;
}

interface CamTween {
  from: CamParams;
  to: () => CamParams;
  start: number;
}

class Scene3DView implements GuitarView {
  readonly kind = '3d' as const;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 2, 1, 5000);
  private readonly guitar = new Group();
  private readonly overlay = new Group();
  private readonly wrap = document.createElement('div');
  private readonly resetBtn = document.createElement('button');
  private readonly strings: {
    mesh: Mesh;
    mat: MeshStandardMaterial;
    base: Float32Array;
    info: CodeString;
    /** Segmen nut → tiang pasak (tidak bergetar), bahan sama dengan senarnya. */
    head: Mesh;
    headInfo: CodeString;
  }[] = [];
  /**
   * Sinar senar saat dipetik: pita bercahaya (dijumlahkan ke cahaya di belakangnya) di atas bagian senar yang benar-benar
   * berbunyi, dari fret yang ditekan sampai saddle. Ikut bergetar bersama senarnya dan meredup mengikuti bunyi.
   */
  private readonly glows: { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; base: Float32Array }[] = [];
  private readonly dots: Sprite[] = [];
  private readonly markers: Sprite[] = [];
  private readonly labelBtns = new StringLabelButtons();
  private readonly arrow: Sprite;
  private readonly textures = new Map<string, CanvasTexture>();
  private readonly resize: ResizeObserver;
  private readonly spacing = stringSpacingAtNut(C);

  private queue = new VisualQueue();
  private pending = 0;
  private vibrations = new Map<StrIdx, Vibration>();
  private arrowAnim: ArrowAnim | null = null;
  private tween: CamTween | null = null;

  private preset: CameraPreset = 'neck';
  private leftHanded = false;
  private chord: ChordShape | null = null;
  private highlight: { i: StrIdx; tone: 'aktif' | 'masalah' } | null = null;
  private cam: CamParams;
  private dotSize = 0.9 * this.spacing;
  /** Fret terakhir bingkai leher (ikut kunci yang tampil; lihat layout3d.neckLastFret). */
  private lastFret = neckLastFret(0);
  /** Ukuran wadah dari onResize (dibaca di sini, bukan tiap frame, supaya tidak memaksa tata letak). */
  private size = { w: 0, h: 0 };

  private mounted = false;
  private raf = 0;
  private dirty = false;
  private forceUntil = 0;
  private drag: { id: number; x: number; y: number } | null = null;

  constructor(
    private readonly renderer: WebGLRenderer,
    model: Object3D,
    private readonly engine: AudioEngine,
  ) {
    this.prepareModel(model);
    this.guitar.matrixAutoUpdate = false;
    this.guitar.add(model);
    this.scene.add(this.guitar, this.overlay);
    this.addLights();
    this.buildStrings();
    this.buildGlows();
    for (let i = 0; i < 6; i++) {
      this.dots.push(this.overlaySprite());
      this.markers.push(this.overlaySprite());
    }
    this.arrow = this.overlaySprite();
    this.arrow.material.map = this.texture('arrow', drawArrow, 64, 128);

    const canvas = renderer.domElement;
    canvas.className = 'guitar-canvas';
    canvas.setAttribute('role', 'img');
    this.wrap.className = 'guitar-view';
    this.resetBtn.type = 'button';
    this.resetBtn.className = 'btn guitar-reset';
    this.resetBtn.textContent = GUITAR_VIEW.reset;
    this.resetBtn.hidden = true;
    this.resetBtn.addEventListener('click', () => this.resetOrbit());
    this.wrap.append(canvas, this.labelBtns.el, this.resetBtn);
    this.bindPointer(canvas);

    this.cam = { ...this.presetParams(this.preset), orbit: { yaw: 0, pitch: 0 } };
    this.applyOrientation();
    this.resize = new ResizeObserver(() => this.onResize());
    this.resize.observe(this.wrap);
    this.updateAria();
  }

  // ---- GuitarView ----

  mount(el: HTMLElement): void {
    el.append(this.wrap);
    this.mounted = true;
    this.onResize();
    // Setiap layar mulai dari sudut tetap preset, walau tampilan dipakai ulang dan pernah diputar.
    this.tween = null;
    this.cam = { ...this.presetParams(this.preset), orbit: { yaw: 0, pitch: 0 } };
    this.updateResetButton();
    this.invalidate();
  }

  /** Untuk uji FPS (bukan bagian GuitarView): render tiap frame selama `ms`, lalu kembali ke render sesuai kebutuhan. */
  renderContinuouslyFor(ms: number): void {
    this.forceUntil = performance.now() + ms;
    this.schedule();
  }

  unmount(): void {
    this.mounted = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.drag = null;
    this.queue = new VisualQueue();
    this.pending = 0;
    this.arrowAnim = null;
    this.arrow.visible = false;
    for (const i of [...this.vibrations.keys()]) this.restString(i);
    this.vibrations.clear();
    for (const g of this.glows) g.mesh.visible = false;
    if (this.tween) {
      this.cam = this.tween.to();
      this.tween = null;
    }
    this.wrap.remove();
  }

  setPreset(p: CameraPreset): void {
    if (p === this.preset) return;
    const flipped = presetFlip(p, this.leftHanded) !== this.flip;
    this.preset = p;
    // Kepala gitar tidak diputar: geser jari di atasnya menggulir halaman.
    this.renderer.domElement.style.touchAction = p === 'head' ? 'pan-y' : '';
    if (flipped || p === 'head') {
      // Kepala gitar dilihat tanpa cermin dan dari arah lain: pindah langsung, tanpa animasi.
      this.applyOrientation();
      this.tween = null;
      this.cam = { ...this.presetParams(this.preset), orbit: { yaw: 0, pitch: 0 } };
      this.updateResetButton();
      this.layoutOverlay();
      this.invalidate();
      return;
    }
    this.startTween(() => ({ ...this.presetParams(this.preset), orbit: { yaw: 0, pitch: 0 } }));
  }

  /** Baris orientasi yang dipakai preset sekarang (lihat layout3d.presetFlip). */
  private get flip(): boolean {
    return presetFlip(this.preset, this.leftHanded);
  }

  showChord(c: ChordShape | null): void {
    this.chord = c;
    const last = neckLastFret(c ? maxFret(c) : 0);
    if (last !== this.lastFret) {
      // Kunci sampai fret 4 (B, Bm): leher dibingkai sedikit lebih jauh, kamera bergeser halus.
      this.lastFret = last;
      this.updateDotSize();
      if (this.preset === 'neck') this.startTween(() => ({ ...this.presetParams(this.preset), orbit: { ...this.cam.orbit } }));
    }
    this.layoutOverlay();
    this.updateAria();
    this.invalidate();
  }

  showStringLabels(opts: StringLabelOptions | null): void {
    this.labelBtns.set(opts);
    this.layoutOverlay();
    this.invalidate();
  }

  setLeftHanded(on: boolean): void {
    if (on === this.leftHanded) return;
    this.leftHanded = on;
    this.applyOrientation();
    this.cam = { ...this.cam, ...this.presetParams(this.preset) };
    if (this.tween) this.tween = null;
    this.layoutOverlay();
    this.invalidate();
  }

  vibrate(i: StrIdx, fret: number, when: number): void {
    this.enqueue(when, (late) => {
      const fretFrac = fretFraction(C, i, fret);
      this.vibrations.set(i, { start: performance.now() / 1000 - late, fretFrac });
      this.placeGlow(i, fretFrac);
    });
  }

  strumArrow(dir: 'D' | 'U', when: number): void {
    this.enqueue(when, (late) => {
      this.arrowAnim = { start: performance.now() / 1000 - late, dir };
    });
  }

  highlightString(i: StrIdx | null, tone: 'aktif' | 'masalah' = 'aktif'): void {
    this.highlight = i === null ? null : { i, tone };
    this.strings.forEach((s, idx) => {
      const on = this.highlight?.i === idx;
      s.mat.color.set(on ? TONE_COLOR[this.highlight!.tone] : s.info.color);
      s.mat.emissive.set(on ? TONE_COLOR[this.highlight!.tone] : guitar.emissiveOff);
      s.mat.emissiveIntensity = on ? 0.6 : 0;
      const r = on ? HIGHLIGHT_RADIUS : 1;
      s.mesh.matrix.copy(this.stringMatrix(s.info, r));
      s.mesh.matrixWorldNeedsUpdate = true;
      s.head.matrix.copy(this.stringMatrix(s.headInfo, r));
      s.head.matrixWorldNeedsUpdate = true;
    });
    this.labelBtns.setActive(this.highlight?.tone === 'aktif' ? this.highlight.i : null);
    this.invalidate();
  }

  dispose(): void {
    this.unmount();
    this.resize.disconnect();
    this.scene.traverse((o) => {
      const m = o as Partial<Mesh>;
      m.geometry?.dispose();
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      for (const mat of mats) mat.dispose();
    });
    for (const t of this.textures.values()) t.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (shared) shared = null;
  }

  // ---- model, senar, sprite ----

  private prepareModel(model: Object3D): void {
    model.traverse((o) => {
      if (C.hideMeshNames.includes(o.name)) o.visible = false;
    });
    const f = C.stringFilter;
    if (!f) return;
    const mesh = model.getObjectByName(f.meshName) as Mesh | undefined;
    const geo = mesh?.geometry;
    const index = geo?.index;
    if (!geo || !index || geo.attributes.position.count !== f.meshVertexCount) {
      console.warn('Model gitar berubah: senar 2 dan 1 bawaan model tidak bisa disaring.');
      return;
    }
    const lo = f.firstVertex;
    const hi = f.firstVertex + f.vertexCount;
    const isString = (v: number) => v >= lo && v < hi;
    const src = index.array;
    const kept: number[] = [];
    for (let t = 0; t + 2 < index.count; t += 3) {
      const a = src[t];
      const b = src[t + 1];
      const c = src[t + 2];
      if (!(isString(a) && isString(b) && isString(c))) kept.push(a, b, c);
    }
    const Arr = src.constructor as new (xs: number[]) => typeof src;
    geo.setIndex(new BufferAttribute(new Arr(kept), 1));
  }

  private addLights(): void {
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    pmrem.dispose();
    const hemi = new HemisphereLight(0xfff6ea, 0x3a2a1e, 1.4);
    const sun = new DirectionalLight(0xffffff, 2.2);
    sun.position.set(-0.4, 0.8, 1);
    this.scene.add(hemi, sun);
  }

  private buildStrings(): void {
    const heads = headStrings(C);
    codeStrings(C).forEach((info, i) => {
      const geo = new CylinderGeometry(info.radius, info.radius, info.length, 8, 48, true);
      const mat = new MeshStandardMaterial({ color: info.color, metalness: 0.6, roughness: 0.35 });
      const mesh = new Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(this.stringMatrix(info, 1));
      const headInfo = heads[i];
      const head = new Mesh(new CylinderGeometry(headInfo.radius, headInfo.radius, headInfo.length, 8, 1, true), mat);
      head.matrixAutoUpdate = false;
      head.matrix.copy(this.stringMatrix(headInfo, 1));
      this.guitar.add(mesh, head);
      const base = Float32Array.from(geo.attributes.position.array as Float32Array);
      this.strings.push({ mesh, mat, base, info, head, headInfo });
    });
  }

  private buildGlows(): void {
    const map = this.texture('pluck-glow', drawPluckGlow, 64, 256);
    for (let i = 0; i < this.strings.length; i++) {
      const geo = new PlaneGeometry(1, 1, 1, GLOW_SEGMENTS);
      const mat = new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, side: DoubleSide });
      const mesh = new Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      mesh.renderOrder = 5;
      this.guitar.add(mesh);
      this.glows.push({ mesh, base: Float32Array.from(geo.attributes.position.array as Float32Array) });
    }
  }

  /** Pita sinar menutupi senar i dari titik fret (fretFrac) sampai saddle, sedikit di atas senar. */
  private placeGlow(i: StrIdx, fretFrac: number): void {
    const { info } = this.strings[i];
    const g = this.glows[i].mesh;
    const dir = new Vector3(info.end.x - info.start.x, info.end.y - info.start.y, info.end.z - info.start.z);
    const start = new Vector3(info.start.x, info.start.y, info.start.z).addScaledVector(dir, fretFrac);
    const seg = dir.clone().multiplyScalar(1 - fretFrac);
    const x = new Vector3(info.across.x, info.across.y, info.across.z);
    const y = seg.clone().normalize();
    // Ke arah atas papan gitar (ke kamera), bukan sumbu lokal silinder yang arahnya bergantung urutan perkalian silang.
    const up = guitarBasis(C).up;
    const z = new Vector3(up.x, up.y, up.z).normalize();
    const mid = start.addScaledVector(seg, 0.5).addScaledVector(z, GLOW_LIFT_RADII * info.radius);
    const width = GLOW_WIDTH_SPACING * this.spacing;
    g.matrix.makeBasis(x.multiplyScalar(width), y.multiplyScalar(seg.length()), z).setPosition(mid);
    g.matrixWorldNeedsUpdate = true;
    g.visible = true;
  }

  /** Silinder lokal: x = arah getar, y = sepanjang senar (nut di −y), z ≈ up. `r` memperbesar tebal saat disorot. */
  private stringMatrix(info: CodeString, r: number): Matrix4 {
    const x = new Vector3(info.across.x, info.across.y, info.across.z);
    const y = new Vector3(info.end.x - info.start.x, info.end.y - info.start.y, info.end.z - info.start.z).normalize();
    const z = new Vector3().crossVectors(x, y);
    const m = new Matrix4().makeBasis(x.multiplyScalar(r), y, z.multiplyScalar(r));
    m.setPosition((info.start.x + info.end.x) / 2, (info.start.y + info.end.y) / 2, (info.start.z + info.end.z) / 2);
    return m;
  }

  private overlaySprite(): Sprite {
    const s = new Sprite(new SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true }));
    s.renderOrder = 10;
    s.visible = false;
    this.overlay.add(s);
    return s;
  }

  private texture(key: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 128, h = 128): CanvasTexture {
    let t = this.textures.get(key);
    if (!t) {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      draw(cv.getContext('2d')!, w, h);
      t = new CanvasTexture(cv);
      t.colorSpace = SRGBColorSpace;
      this.textures.set(key, t);
    }
    return t;
  }

  // ---- orientasi dan tata letak ----

  /** Matriks dari ruang kalibrasi ke bingkai tampilan (lihat layout3d.displayRows). */
  private applyOrientation(): void {
    const [rx, ry, rz] = displayRows(C, this.flip);
    const o = guitarBasis(C).origin;
    const t = (r: Vec3) => -(r.x * o.x + r.y * o.y + r.z * o.z);
    this.guitar.matrix.set(rx.x, rx.y, rx.z, t(rx), ry.x, ry.y, ry.z, t(ry), rz.x, rz.y, rz.z, t(rz), 0, 0, 0, 1);
    this.guitar.matrixWorldNeedsUpdate = true;
  }

  private display(p: Vec3): Vector3 {
    const d = toDisplay(C, p, this.flip);
    return new Vector3(d.x, d.y, d.z);
  }

  private layoutOverlay(): void {
    const c = this.chord;
    for (let i = 0; i < 6; i++) {
      const idx = i as StrIdx;
      const dot = this.dots[i];
      const marker = this.markers[i];
      const fret = c ? c.frets[i] : undefined;
      dot.visible = !!c && fret !== null && fret! > 0;
      marker.visible = !this.labelBtns.on && !!c && (fret === null || fret === 0);
      if (dot.visible) {
        const finger = c!.fingers[i];
        dot.material.map = this.texture(`dot${finger ?? ''}`, (g, w, h) => drawDot(g, w, h, finger));
        dot.material.needsUpdate = true;
        dot.position.copy(this.display(fingerDotPosition(C, idx, fret!)));
        dot.scale.setScalar(this.dotSize);
      }
      if (marker.visible) {
        const muted = fret === null;
        marker.material.map = this.texture(muted ? 'mute' : 'open', muted ? drawMute : drawOpen);
        marker.material.needsUpdate = true;
        marker.position.copy(this.display(markerPosition(C, idx)));
        marker.scale.setScalar(this.spacing * MARKER_SPACINGS);
      }
    }
  }

  /** Menaruh tombol nama nada sejajar tiang pasaknya: di kolom kiri atau kanan, sesuai sisi pasak di layar. */
  private placeLabels(): void {
    const { w, h } = this.size;
    const ys: number[] = [];
    C.posts.forEach((post, i) => {
      const p = this.display(post).project(this.camera);
      const x = ((p.x + 1) / 2) * w;
      const y = ((1 - p.y) / 2) * h;
      ys.push(y);
      this.labelBtns.place(i as StrIdx, x < w / 2 ? LABEL_INSET_PX : w - LABEL_INSET_PX, y);
    });
    this.labelBtns.setSize(Math.min(Math.abs(ys[0] - ys[1]), Math.abs(ys[1] - ys[2])) - 4);
  }

  private updateAria(): void {
    this.renderer.domElement.setAttribute('aria-label', GUITAR_VIEW.aria(this.chord?.name ?? null));
  }

  // ---- kamera ----

  private presetParams(p: CameraPreset): { target: Vector3; dist: number } {
    const f = presetFrame(C, p, this.leftHanded, this.lastFret);
    const dist = frameDistance(f, FOV, this.camera.aspect);
    const target = new Vector3(f.target.x, f.target.y, f.target.z);
    if (p === 'head') {
      // Tampilan lebih tinggi dari bingkai: kepala gitar ditaruh di atas, sisa tinggi diisi leher sampai tepi bawah.
      const spare = dist * Math.tan((FOV * Math.PI) / 360) - f.halfHeight;
      if (spare > 0) {
        const up = presetView(C, 'head', this.leftHanded).up;
        target.addScaledVector(new Vector3(up.x, up.y, up.z), -spare);
      }
    }
    return { target, dist };
  }

  private placeCamera(): void {
    const { target, dist, orbit } = this.cam;
    this.camera.near = dist / 20;
    this.camera.far = dist * 20;
    this.camera.updateProjectionMatrix();
    if (this.preset === 'head') {
      const v = presetView(C, 'head', this.leftHanded);
      this.camera.position.set(target.x + dist * v.back.x, target.y + dist * v.back.y, target.z + dist * v.back.z);
      this.camera.up.set(v.up.x, v.up.y, v.up.z);
      this.camera.lookAt(target);
      return;
    }
    this.camera.up.set(0, 1, 0);
    const m = this.leftHanded ? -1 : 1;
    const el = ((CAMERA_TILT_DEG + orbit.pitch) * Math.PI) / 180;
    const az = (-orbit.yaw * m * Math.PI) / 180;
    this.camera.position.set(
      target.x + dist * Math.sin(az) * Math.cos(el),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(az) * Math.cos(el),
    );
    this.camera.lookAt(target);
  }

  private startTween(to: () => CamParams): void {
    this.tween = {
      from: { target: this.cam.target.clone(), dist: this.cam.dist, orbit: { ...this.cam.orbit } },
      to,
      start: performance.now(),
    };
    this.invalidate();
  }

  private resetOrbit(): void {
    this.startTween(() => ({ ...this.presetParams(this.preset), orbit: { yaw: 0, pitch: 0 } }));
  }

  /** @returns masih berjalan */
  private stepTween(nowMs: number): boolean {
    const tw = this.tween;
    if (!tw) return false;
    const k = Math.min(1, (nowMs - tw.start) / TWEEN_MS);
    const e = 1 - (1 - k) ** 3;
    const to = tw.to();
    const lerp = (a: number, b: number) => a + (b - a) * e;
    this.cam = {
      target: tw.from.target.clone().lerp(to.target, e),
      dist: lerp(tw.from.dist, to.dist),
      orbit: { yaw: lerp(tw.from.orbit.yaw, to.orbit.yaw), pitch: lerp(tw.from.orbit.pitch, to.orbit.pitch) },
    };
    if (k >= 1) this.tween = null;
    this.updateResetButton();
    this.dirty = true;
    return k < 1;
  }

  private updateResetButton(): void {
    this.resetBtn.hidden = !isRotated(this.cam.orbit) || this.tween !== null;
  }

  private bindPointer(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      if (this.drag || !e.isPrimary || this.preset === 'head') return; // kepala gitar tidak diputar
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      if (this.tween) {
        this.cam = { ...this.cam, ...this.tween.to(), orbit: this.cam.orbit };
        this.tween = null;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      const m = this.leftHanded ? -1 : 1;
      this.cam = { ...this.cam, orbit: applyDrag(this.cam.orbit, (e.clientX - d.x) * m, e.clientY - d.y) };
      d.x = e.clientX;
      d.y = e.clientY;
      this.updateResetButton();
      this.invalidate();
    });
    const end = (e: PointerEvent) => {
      if (this.drag?.id === e.pointerId) this.drag = null;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /** Ukuran bulatan jari menurut bingkai leher sekarang (minimal DOT_MIN_PX di layar). */
  private updateDotSize(): void {
    const h = this.size.h;
    if (!h) return;
    const neck = presetFrame(C, 'neck', this.leftHanded, this.lastFret);
    const neckDist = frameDistance(neck, FOV, this.camera.aspect);
    const pxPerUnit = h / (2 * neckDist * Math.tan((FOV * Math.PI) / 360));
    this.dotSize = dotDiameter(C, pxPerUnit);
  }

  private onResize(): void {
    const w = this.wrap.clientWidth;
    const h = this.wrap.clientHeight;
    if (!w || !h) return;
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.updateDotSize();
    if (!this.tween) this.cam = { ...this.cam, ...this.presetParams(this.preset) };
    this.layoutOverlay();
    this.invalidate();
  }

  // ---- efek terjadwal dan render sesuai kebutuhan ----

  private audioNow(): number {
    try {
      return this.engine.ctx.currentTime - this.engine.outputLatency();
    } catch {
      return Infinity; // audio belum dibuka: tampilkan langsung
    }
  }

  private enqueue(when: number, start: (lateS: number) => void): void {
    this.pending++;
    this.queue.push(when, () => {
      this.pending--;
      const now = this.audioNow();
      start(Number.isFinite(now) ? Math.max(0, now - when) : 0);
    });
    this.schedule();
  }

  private invalidate(): void {
    this.dirty = true;
    this.schedule();
  }

  private schedule(): void {
    if (!this.mounted || this.raf) return;
    this.raf = requestAnimationFrame(() => this.frame());
  }

  private frame(): void {
    this.raf = 0;
    if (this.pending) this.queue.flush(this.audioNow());
    const nowMs = performance.now();
    const tweening = this.stepTween(nowMs);
    const vibrating = this.stepVibrations(nowMs / 1000);
    const arrowing = this.stepArrow(nowMs / 1000);
    const forcing = nowMs < this.forceUntil;
    if (this.dirty || tweening || vibrating || arrowing || forcing) {
      this.placeCamera();
      this.renderer.render(this.scene, this.camera);
      if (this.labelBtns.on) this.placeLabels();
      this.dirty = false;
    }
    if (tweening || vibrating || arrowing || forcing || this.pending) this.schedule();
  }

  private stepVibrations(now: number): boolean {
    for (const [i, v] of this.vibrations) {
      const t = now - v.start;
      if (t >= VIB_DURATION_S) {
        this.vibrations.delete(i);
        this.restString(i);
        this.glows[i].mesh.visible = false;
        this.dirty = true;
        continue;
      }
      const s = this.strings[i];
      const pos = s.mesh.geometry.attributes.position as BufferAttribute;
      const arr = pos.array as Float32Array;
      const len = s.info.length;
      for (let k = 0; k < pos.count; k++) {
        const y = s.base[k * 3 + 1];
        arr[k * 3] = s.base[k * 3] + stringDisplacement(C, i, v.fretFrac, y / len + 0.5, t);
      }
      pos.needsUpdate = true;
      this.stepGlow(i, v, t);
    }
    return this.vibrations.size > 0;
  }

  /** Pita sinar ikut menyimpang bersama senar (satuan lokal: x = lebar pita, y = panjang bagian yang berbunyi). */
  private stepGlow(i: StrIdx, v: Vibration, t: number): void {
    const { mesh, base } = this.glows[i];
    mesh.material.opacity = pluckGlow(t);
    const pos = mesh.geometry.attributes.position as BufferAttribute;
    const arr = pos.array as Float32Array;
    const width = GLOW_WIDTH_SPACING * this.spacing;
    for (let k = 0; k < pos.count; k++) {
      const s = v.fretFrac + (base[k * 3 + 1] + 0.5) * (1 - v.fretFrac);
      arr[k * 3] = base[k * 3] + stringDisplacement(C, i, v.fretFrac, s, t) / width;
    }
    pos.needsUpdate = true;
  }

  private restString(i: StrIdx): void {
    const s = this.strings[i];
    const pos = s.mesh.geometry.attributes.position as BufferAttribute;
    (pos.array as Float32Array).set(s.base);
    pos.needsUpdate = true;
  }

  private stepArrow(now: number): boolean {
    const a = this.arrowAnim;
    if (!a) return false;
    const t = now - a.start;
    if (t >= ARROW_MOVE_S + ARROW_FADE_S) {
      this.arrowAnim = null;
      this.arrow.visible = false;
      this.dirty = true;
      return false;
    }
    const path = strumArrowPath(C, this.flip);
    const [from, to] = a.dir === 'D' ? [path.from, path.to] : [path.to, path.from];
    const k = Math.min(1, t / ARROW_MOVE_S);
    const e = 1 - (1 - k) ** 2;
    const h = ARROW_HEIGHT_RADII * C.soundhole.radius;
    this.arrow.visible = true;
    this.arrow.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, from.z + (to.z - from.z) * e);
    this.arrow.scale.set(h / 2, h, 1);
    this.arrow.material.rotation = a.dir === 'D' ? 0 : Math.PI;
    this.arrow.material.opacity = t <= ARROW_MOVE_S ? 1 : 1 - (t - ARROW_MOVE_S) / ARROW_FADE_S;
    return true;
  }
}

// ---- gambar sprite ----

/** Banyak potongan pita sinar sepanjang senar (cukup halus untuk lengkung getaran). */
const GLOW_SEGMENTS = 32;
/** Lebar pita sinar terhadap jarak antarsenar di nut: pendar terlihat jelas tanpa menutupi senar tetangga. */
const GLOW_WIDTH_SPACING = 1.4;
/** Pita sedikit di atas senar (dalam jari-jari senar) supaya tidak tertutup senarnya sendiri. */
const GLOW_LIFT_RADII = 1.5;

/**
 * Tekstur pita sinar (dijumlahkan, jadi hitam = tidak menambah cahaya). Melintang: inti hampir putih setipis senar,
 * pendar oranye yang melebar dan menghilang ke tepi. Memanjang: ujung-ujungnya memudar lembut.
 */
function drawPluckGlow(g: CanvasRenderingContext2D, w: number, h: number): void {
  const across = g.createLinearGradient(0, 0, w, 0);
  across.addColorStop(0, guitar.emissiveOff);
  across.addColorStop(0.3, guitar.emissiveOff);
  across.addColorStop(0.42, guitar.pluckGlow);
  across.addColorStop(0.5, guitar.pluckCore);
  across.addColorStop(0.58, guitar.pluckGlow);
  across.addColorStop(0.7, guitar.emissiveOff);
  across.addColorStop(1, guitar.emissiveOff);
  g.fillStyle = across;
  g.fillRect(0, 0, w, h);
  // Pendar luar yang lebih lebar dan redup.
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.55;
  const halo = g.createLinearGradient(0, 0, w, 0);
  halo.addColorStop(0, guitar.emissiveOff);
  halo.addColorStop(0.5, guitar.pluckGlow);
  halo.addColorStop(1, guitar.emissiveOff);
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);
  // Ujung memudar: kalikan dengan gradasi hitam → putih → hitam memanjang.
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply';
  const along = g.createLinearGradient(0, 0, 0, h);
  along.addColorStop(0, guitar.emissiveOff);
  along.addColorStop(0.08, guitar.nut);
  along.addColorStop(0.92, guitar.nut);
  along.addColorStop(1, guitar.emissiveOff);
  g.fillStyle = along;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
}

function drawDot(g: CanvasRenderingContext2D, w: number, h: number, finger: number | null): void {
  const r = w / 2;
  g.beginPath();
  g.arc(r, h / 2, r - 3, 0, Math.PI * 2);
  g.fillStyle = DOT_COLOR;
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = color.onAccent;
  g.stroke();
  if (finger === null) return;
  g.fillStyle = color.onAccent;
  g.font = `800 ${Math.round(w * 0.6)}px system-ui, -apple-system, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(finger), r, h / 2 + w * 0.04);
}

function strokeTwice(g: CanvasRenderingContext2D, path: () => void, w: number): void {
  g.lineCap = 'round';
  g.beginPath();
  path();
  g.lineWidth = w * 0.2;
  g.strokeStyle = guitar.markInk;
  g.stroke();
  g.beginPath();
  path();
  g.lineWidth = w * 0.1;
  g.strokeStyle = guitar.markFill;
  g.stroke();
}

function drawOpen(g: CanvasRenderingContext2D, w: number, h: number): void {
  strokeTwice(g, () => g.arc(w / 2, h / 2, w * 0.32, 0, Math.PI * 2), w);
}

function drawMute(g: CanvasRenderingContext2D, w: number, h: number): void {
  const a = w * 0.26;
  strokeTwice(
    g,
    () => {
      g.moveTo(w / 2 - a, h / 2 - a);
      g.lineTo(w / 2 + a, h / 2 + a);
      g.moveTo(w / 2 + a, h / 2 - a);
      g.lineTo(w / 2 - a, h / 2 + a);
    },
    w,
  );
}

/** Panah ke bawah (tekstur 1:2); untuk genjreng naik sprite diputar 180°. */
function drawArrow(g: CanvasRenderingContext2D, w: number, h: number): void {
  const shape = () => {
    g.moveTo(w * 0.38, h * 0.06);
    g.lineTo(w * 0.62, h * 0.06);
    g.lineTo(w * 0.62, h * 0.6);
    g.lineTo(w * 0.86, h * 0.6);
    g.lineTo(w * 0.5, h * 0.94);
    g.lineTo(w * 0.14, h * 0.6);
    g.lineTo(w * 0.38, h * 0.6);
    g.closePath();
  };
  g.beginPath();
  shape();
  g.lineJoin = 'round';
  g.lineWidth = 6;
  g.strokeStyle = color.onAccent;
  g.stroke();
  g.fillStyle = DOT_COLOR;
  g.fill();
}

