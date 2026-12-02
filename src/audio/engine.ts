export interface AudioSessionLike { type: string }

export interface EngineDeps {
  createContext: () => AudioContext;
  nav?: { audioSession?: AudioSessionLike };
}

/**
 * Pemilik AudioContext. Semua bunyi lewat `output` (kompresor) atau `reverbSend` (gema kecil → kompresor → master).
 * `unlock()` wajib dipanggil di dalam ketukan (aturan iOS); `ensureRunning()` dipanggil tiap pemutaran
 * supaya suara kembali sesudah telepon, Siri, atau pindah aplikasi (status 'interrupted').
 */
/** Batas tunggu resume() AudioContext (ms). */
export const RESUME_WAIT_MS = 400;

export class AudioEngine {
  private context: AudioContext | null = null;
  private out: AudioNode | null = null;
  private send: AudioNode | null = null;
  private mic = false;
  private stopAllFns: (() => void)[] = [];
  private firstSoundFns: (() => void)[] = [];
  private firstSoundDone = false;

  constructor(private readonly deps: EngineDeps) {}

  get ctx(): AudioContext {
    if (!this.context) throw new Error('AudioEngine belum di-unlock');
    return this.context;
  }

  /** Masukan jalur master: kompresor lalu master gain. */
  get output(): AudioNode {
    this.ctx;
    return this.out!;
  }

  /** Masukan gema kecil; keluarannya bergabung ke `output`. */
  get reverbSend(): AudioNode {
    this.ctx;
    return this.send!;
  }

  /** AudioContext sudah dibuat dan berjalan (sudah dibuka lewat ketukan). */
  get running(): boolean {
    return this.context?.state === 'running';
  }

  get micActive(): boolean {
    return this.mic;
  }

  async unlock(): Promise<void> {
    if (!this.context) {
      this.context = this.deps.createContext();
      this.buildMaster(this.context);
      this.setSession('playback');
    }
    await this.ensureRunning();
  }

  /**
   * Tidak pernah menolak dan tidak menunggu lebih dari RESUME_WAIT_MS: di iPhone resume() bisa menggantung
   * (mis. status 'interrupted' setelah mikrofon dipakai), dan tombol yang menunggunya akan tampak tidak berbuat
   * apa-apa. Bunyi yang dijadwalkan saat konteks belum berjalan tetap keluar begitu konteks berjalan.
   */
  async ensureRunning(): Promise<void> {
    const c = this.context;
    if (!c || c.state === 'running') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([c.resume(), new Promise<void>((r) => (timer = setTimeout(r, RESUME_WAIT_MS)))]);
    } catch {
      // diulang pada pemutaran berikutnya
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Dipanggil tepat sebelum getUserMedia. iPhone (Audio Session API, Safari iOS 17+) menolak membuka mikrofon
   * dengan InvalidStateError selama jenis sesi audio masih 'playback', jadi sesi diganti dulu ke 'play-and-record'.
   * `on=false` (mikrofon gagal/dibatalkan) mengembalikannya ke 'playback' kalau mikrofon tidak sedang aktif.
   * `'auto'`: cadangan kalau 'play-and-record' tetap ditolak (browser yang mengatur sesi audionya sendiri).
   */
  prepareCapture(on: boolean | 'auto'): void {
    if (on === 'auto') this.setSession('auto');
    else if (on) this.setSession('play-and-record');
    else if (!this.mic) this.setSession('playback');
  }

  setMicActive(on: boolean): void {
    if (on === this.mic) return;
    this.mic = on;
    if (on) for (const fn of [...this.stopAllFns]) fn();
    this.setSession(on ? 'play-and-record' : 'playback');
  }

  onStopAll(fn: () => void): void {
    this.stopAllFns.push(fn);
  }

  /**
   * Dipanggil jalur pemutaran setiap kali ada bunyi sungguhan. `fn` jalan sekali, saat bunyi pertama
   * (atau langsung kalau bunyi pertama sudah lewat). Dipakai untuk petunjuk mode senyap.
   */
  onFirstSound(fn: () => void): void {
    if (this.firstSoundDone) fn();
    else this.firstSoundFns.push(fn);
  }

  noteSound(): void {
    if (this.firstSoundDone) return;
    this.firstSoundDone = true;
    const fns = this.firstSoundFns;
    this.firstSoundFns = [];
    for (const fn of fns) fn();
  }

  outputLatency(): number {
    const c = this.ctx;
    return (c.outputLatency || 0) + (c.baseLatency || 0);
  }

  private setSession(type: string): void {
    try {
      const s = this.deps.nav?.audioSession;
      if (s) s.type = type;
    } catch {
      // tidak didukung
    }
  }

  private buildMaster(ctx: AudioContext): void {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    const master = ctx.createGain();
    master.gain.value = 0.95;
    comp.connect(master);
    master.connect(ctx.destination);

    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx);
    conv.connect(comp);

    this.out = comp;
    this.send = conv;
  }
}

function makeImpulse(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 1.5);
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      lp += ((Math.random() * 2 - 1) - lp) * 0.4;
      data[i] = lp * Math.exp(-t * 4.5) * Math.min(1, t / 0.006);
    }
  }
  return ir;
}
