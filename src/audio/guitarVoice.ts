import type { ChordShape } from '../music/chords';
import { fretHz, type StrIdx } from '../music/theory';
import type { AudioEngine } from './engine';
import type { SampleBank } from './samples';
import type { SynthBank } from './synth';

const STR_GAIN = [1.0, 0.95, 0.9, 0.85, 0.8, 0.78] as const;
const MAX_VOICES = 18;
const DAMP_S = 0.04;
const EVICT_S = 0.03;
const DOWN_GAP = 0.016;
const UP_GAP_FACTOR = 0.8;
const STRINGS: readonly StrIdx[] = [0, 1, 2, 3, 4, 5];

interface Voice {
  idx: StrIdx;
  src: AudioBufferSourceNode;
  gain: GainNode;
  vel: number;
  /** Saat suara ini sudah pasti diam (Infinity selama masih berbunyi bebas). */
  endsAt: number;
  /** Awal dan akhir ramp peredaman yang sudah dijadwalkan (Infinity/0 bila belum ada). */
  fadeFrom: number;
  rampEnd: number;
}

interface Chain {
  panners: AudioNode[];
}

/** Rasa C (cadangan nilon sintetis): EQ badan, lowpass 4200 Hz, gema basah 0,14. */
const SYNTH_CHAIN = { eq: [5, 3, -2], freq: [105, 210, 2800], q: [1.4, 1.8, 0.9], lp: 4200, wet: 0.14 };
/** Rasa D (rekaman asli): tanpa EQ, lowpass 16000 Hz, gema basah 0,06. */
const SAMPLE_CHAIN = { eq: [0, 0, 0], freq: [105, 210, 2800], q: [1.4, 1.8, 0.9], lp: 16000, wet: 0.06 };

export class GuitarVoice {
  private bank: SampleBank | null = null;
  private readonly sampleChain: Chain;
  private readonly synthChain: Chain;
  private voices: Voice[] = [];
  private current: (Voice | null)[] = [null, null, null, null, null, null];

  constructor(
    private readonly engine: AudioEngine,
    private readonly synth: SynthBank,
    private readonly rand: () => number = Math.random,
  ) {
    this.sampleChain = this.buildChain(SAMPLE_CHAIN);
    this.synthChain = this.buildChain(SYNTH_CHAIN);
    engine.onStopAll(() => this.stopAll());
  }

  setSampleBank(b: SampleBank): void {
    this.bank = b;
  }

  pluck(i: StrIdx, fret: number, when: number, velocity: number): boolean {
    if (this.engine.micActive) return false;
    void this.engine.ensureRunning();
    this.playNote(i, fret, when, velocity);
    this.engine.noteSound();
    return true;
  }

  strum(chord: ChordShape, dir: 'D' | 'U', when: number): void {
    if (this.engine.micActive) return;
    void this.engine.ensureRunning();
    chord.frets.forEach((f, i) => { if (f === null) this.dampString(i as StrIdx, when); });
    let order = STRINGS.filter(i => chord.frets[i] !== null);
    if (dir === 'U') order = order.filter(i => i >= 2).reverse();
    const gap = DOWN_GAP * (dir === 'U' ? UP_GAP_FACTOR : 1);
    const base = dir === 'U' ? 0.55 : 0.9;
    let t = when;
    order.forEach((i, n) => {
      if (n > 0) t += gap * (1 + (this.rand() - 0.5) * 0.4);
      this.playNote(i, chord.frets[i]!, t, base * (1 - n * 0.03) * STR_GAIN[i]);
    });
    this.engine.noteSound();
  }

  arpeggio(chord: ChordShape, when: number, stepS = 0.38): void {
    if (this.engine.micActive) return;
    void this.engine.ensureRunning();
    let n = 0;
    chord.frets.forEach((f, i) => {
      if (f === null) { this.dampString(i as StrIdx, when); return; }
      this.playNote(i as StrIdx, f, when + n * stepS, 0.8 * STR_GAIN[i]);
      n++;
    });
    this.engine.noteSound();
  }

  dampString(i: StrIdx, when: number): void {
    const v = this.current[i];
    if (!v) return;
    this.current[i] = null;
    this.release(v, when, DAMP_S, DAMP_S + 0.02);
  }

  stopAll(): void {
    const t = this.engine.ctx.currentTime;
    for (const v of this.voices) this.release(v, t, 0.02, 0.03);
    this.voices = [];
    this.current = [null, null, null, null, null, null];
  }

  /** Jumlah suara yang masih dihitung aktif (termasuk yang sedang meredup). */
  activeCount(): number {
    return this.voices.length;
  }

  private playNote(i: StrIdx, fret: number, when: number, velocity: number): void {
    const ctx = this.engine.ctx;
    this.dampString(i, when);
    this.voices = this.voices.filter(v => v.endsAt > when);
    while (this.voices.length >= MAX_VOICES) {
      const oldest = this.voices.shift()!;
      if (this.current[oldest.idx] === oldest) this.current[oldest.idx] = null;
      this.release(oldest, when, EVICT_S - 0.01, EVICT_S);
    }

    const src = ctx.createBufferSource();
    let offset = 0;
    let vel = velocity;
    let chain = this.synthChain;
    if (this.bank) {
      const target = fretHz(i, fret);
      const { sample, rate } = this.bank.pick(target);
      src.buffer = sample.buffer;
      src.playbackRate.value = rate;
      offset = sample.onsetS;
      vel *= sample.norm;
      chain = this.sampleChain;
    } else {
      src.buffer = this.synth.buffer(i, fret);
      src.playbackRate.value = 1 + (this.rand() - 0.5) * 0.002;
    }
    const gain = ctx.createGain();
    gain.gain.value = vel;
    src.connect(gain);
    gain.connect(chain.panners[i]);
    src.start(when, offset);
    const v: Voice = { idx: i, src, gain, vel, endsAt: Infinity, fadeFrom: Infinity, rampEnd: 0 };
    this.voices.push(v);
    this.current[i] = v;
    src.onended = () => {
      this.voices = this.voices.filter(x => x !== v);
      if (this.current[i] === v) this.current[i] = null;
      gain.disconnect();
    };
  }

  /**
   * Meredam dengan ramp gain ke 0 lalu hentikan sumbernya.
   * - Belum ada ramp, atau ramp terjadwal baru mulai setelah `when`: ramp dijadwalkan ulang dari `when`
   *   (aman, suara belum mulai meredup).
   * - Ramp sudah berjalan: gain tidak disentuh; stop hanya dimajukan dan tidak pernah sebelum ramp mencapai 0.
   */
  private release(v: Voice, when: number, rampS: number, stopS: number): void {
    const redo = when < v.fadeFrom;
    const stopAt = redo ? when + stopS : Math.max(when + stopS, v.rampEnd);
    if (!redo && stopAt >= v.endsAt) return;
    v.endsAt = stopAt;
    try {
      if (redo) {
        v.fadeFrom = when;
        v.rampEnd = when + rampS;
        v.gain.gain.cancelScheduledValues(when);
        v.gain.gain.setValueAtTime(v.vel, when);
        v.gain.gain.linearRampToValueAtTime(0, when + rampS);
      }
      v.src.stop(stopAt);
    } catch {
      // sudah berhenti
    }
  }

  private buildChain(spec: typeof SYNTH_CHAIN): Chain {
    const ctx = this.engine.ctx;
    const bus = ctx.createGain();
    bus.gain.value = 0.3;
    let tail: AudioNode = bus;
    spec.freq.forEach((f, k) => {
      const b = ctx.createBiquadFilter();
      b.type = 'peaking';
      b.frequency.value = f;
      b.Q.value = spec.q[k];
      b.gain.value = spec.eq[k];
      tail.connect(b);
      tail = b;
    });
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = spec.lp;
    lpf.Q.value = 0;
    tail.connect(lpf);
    const dry = ctx.createGain();
    dry.gain.value = 1 - spec.wet * 0.5;
    const wet = ctx.createGain();
    wet.gain.value = spec.wet;
    lpf.connect(dry);
    dry.connect(this.engine.output);
    lpf.connect(wet);
    wet.connect(this.engine.reverbSend);

    const panners = STRINGS.map(s => {
      let p: AudioNode;
      if (ctx.createStereoPanner) {
        const sp = ctx.createStereoPanner();
        sp.pan.value = -0.25 + s * 0.1;
        p = sp;
      } else {
        p = ctx.createGain();
      }
      p.connect(bus);
      return p;
    });
    return { panners };
  }
}
