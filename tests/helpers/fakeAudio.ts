// AudioContext palsu untuk tes. Tambah jenis node baru lewat satu baris di `NODE_PARAMS`
// (nama create* → daftar AudioParam) atau subkelas FakeNode.

export class FakeParam {
  value: number;
  calls: { fn: string; args: number[] }[] = [];
  constructor(v = 0) { this.value = v; }
  setValueAtTime(v: number, t: number) { this.calls.push({ fn: 'setValueAtTime', args: [v, t] }); this.value = v; return this; }
  linearRampToValueAtTime(v: number, t: number) { this.calls.push({ fn: 'linearRampToValueAtTime', args: [v, t] }); return this; }
  setTargetAtTime(v: number, t: number, k: number) { this.calls.push({ fn: 'setTargetAtTime', args: [v, t, k] }); return this; }
  cancelScheduledValues(t: number) { this.calls.push({ fn: 'cancelScheduledValues', args: [t] }); return this; }
  rampsTo(v: number): { args: number[] }[] { return this.calls.filter(c => c.fn === 'linearRampToValueAtTime' && c.args[0] === v); }
}

export class FakeNode {
  connections: unknown[] = [];
  params: Record<string, FakeParam> = {};
  [k: string]: unknown;
  constructor(public kind: string, paramNames: readonly string[] = []) {
    for (const p of paramNames) { this.params[p] = new FakeParam(); this[p] = this.params[p]; }
  }
  connect(n: unknown) { this.connections.push(n); return n; }
  disconnect() { this.connections = []; }
}

export class FakeSource extends FakeNode {
  buffer: unknown = null;
  starts: { when: number; offset: number }[] = [];
  stops: number[] = [];
  onended: (() => void) | null = null;
  constructor() { super('bufferSource', ['playbackRate']); }
  start(when = 0, offset = 0) { this.starts.push({ when, offset }); }
  stop(when = 0) { this.stops.push(when); }
}

export class FakeOscillator extends FakeNode {
  type = 'sine';
  starts: number[] = [];
  stops: number[] = [];
  constructor() { super('oscillator', ['frequency']); }
  start(when = 0) { this.starts.push(when); }
  stop(when = 0) { this.stops.push(when); }
}

export class FakeBuffer {
  private ch: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    this.ch = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(i: number) { return this.ch[i]; }
}

export class FakeAnalyser extends FakeNode {
  fftSize = 2048;
  smoothingTimeConstant = 0.8;
  timeData: Float32Array | null = null;
  freqData: Float32Array | null = null;
  constructor() { super('analyser'); }
  getFloatTimeDomainData(buf: Float32Array) { if (this.timeData) buf.set(this.timeData.subarray(0, buf.length)); }
  getFloatFrequencyData(buf: Float32Array) { if (this.freqData) buf.set(this.freqData.subarray(0, buf.length)); else buf.fill(-100); }
}

// create* → nama AudioParam yang dimiliki node itu
const NODE_PARAMS: Record<string, readonly string[]> = {
  gain: ['gain'],
  biquadFilter: ['frequency', 'Q', 'gain'],
  stereoPanner: ['pan'],
  dynamicsCompressor: ['threshold', 'knee', 'ratio', 'attack', 'release'],
  convolver: [],
};

export class FakeAudioContext {
  state: string = 'running';
  currentTime = 0;
  sampleRate = 48000;
  outputLatency = 0;
  baseLatency = 0;
  destination = new FakeNode('destination');
  resumeCalls = 0;
  sources: FakeSource[] = [];
  nodes: FakeNode[] = [];

  resume() { this.resumeCalls++; this.state = 'running'; return Promise.resolve(); }

  createBuffer(ch: number, len: number, sr: number) { return new FakeBuffer(ch, len, sr); }
  createBufferSource() { const s = new FakeSource(); this.sources.push(s); return s; }
  createGain() { return this.make('gain'); }
  createBiquadFilter() { return this.make('biquadFilter'); }
  createStereoPanner() { return this.make('stereoPanner'); }
  createDynamicsCompressor() { return this.make('dynamicsCompressor'); }
  createConvolver() { return this.make('convolver'); }
  createAnalyser() { const a = new FakeAnalyser(); this.nodes.push(a); return a; }
  createMediaStreamSource(stream: unknown) { const n = this.make('mediaStreamSource'); n.stream = stream; return n; }
  createOscillator() { const o = new FakeOscillator(); this.nodes.push(o); return o; }

  private make(kind: string) {
    const n = new FakeNode(kind, NODE_PARAMS[kind]);
    this.nodes.push(n);
    return n;
  }
}

/** Mesin audio sungguhan di atas FakeAudioContext yang sudah di-unlock. */
export async function unlockedEngine(c: FakeAudioContext = new FakeAudioContext()) {
  const { AudioEngine } = await import('../../src/audio/engine');
  const e = new AudioEngine({ createContext: () => c as unknown as AudioContext });
  await e.unlock();
  return e;
}
