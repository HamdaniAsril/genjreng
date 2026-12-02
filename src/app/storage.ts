import { DEFAULT_TUNING, isTuningId, type TuningId } from '../music/tunings';
import type { ChordName } from '../music/chords';
import { isPatternId, type PatternId } from '../music/patterns';

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export type ProgressKey =
  | 'setem'
  | 'pengantar'
  | `chord:${ChordName}`
  /** Latihan satu kunci dengan pola ini selesai (8 birama). */
  | `genjreng:${PatternId}`
  | 'genjreng:pindah'
  | 'genjreng:rangkaian';

export interface Settings {
  leftHanded: boolean;
  view: 'otomatis' | '3d' | '2d';
  autoFellBack: boolean;
  tempo: number;
  exampleSound: boolean;
  silentHintSeen: boolean;
  /** Jenis setem terakhir di layar setem. */
  tuning: TuningId;
  /** Layar setem mengenali senar yang dipetik sendiri. */
  tunerAuto: boolean;
  /** Pola genjreng terakhir di Belajar Genjreng. */
  strumPattern: PatternId;
}

export const DEFAULT_SETTINGS: Settings = {
  leftHanded: false,
  view: 'otomatis',
  autoFellBack: false,
  tempo: 60,
  exampleSound: true,
  silentHintSeen: false,
  tuning: DEFAULT_TUNING,
  tunerAuto: true,
  strumPattern: 'turun',
};

const PROGRESS_KEY = 'genjreng.v1.progress';
const SETTINGS_KEY = 'genjreng.v1.settings';

function read(kv: KV | null, key: string): unknown {
  try {
    const raw = kv?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(kv: KV | null, key: string, value: unknown): void {
  try {
    kv?.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked or full: state stays in memory
  }
}

export class ProgressStore {
  private done = new Set<string>();

  constructor(private kv: KV | null) {
    const data = read(kv, PROGRESS_KEY);
    if (Array.isArray(data)) {
      for (const k of data) if (typeof k === 'string') this.done.add(k);
    }
  }

  isDone(k: ProgressKey): boolean {
    return this.done.has(k);
  }

  markDone(k: ProgressKey): void {
    this.done.add(k);
    this.save();
  }

  unmarkDone(k: ProgressKey): void {
    this.done.delete(k);
    this.save();
  }

  private save(): void {
    write(this.kv, PROGRESS_KEY, [...this.done]);
  }
}

function clampTempo(n: number): number {
  return Math.min(120, Math.max(50, Math.round(n)));
}

function sanitize(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  if (typeof r.leftHanded === 'boolean') out.leftHanded = r.leftHanded;
  if (r.view === 'otomatis' || r.view === '3d' || r.view === '2d') out.view = r.view;
  if (typeof r.autoFellBack === 'boolean') out.autoFellBack = r.autoFellBack;
  if (typeof r.tempo === 'number' && Number.isFinite(r.tempo)) out.tempo = clampTempo(r.tempo);
  if (typeof r.exampleSound === 'boolean') out.exampleSound = r.exampleSound;
  if (typeof r.silentHintSeen === 'boolean') out.silentHintSeen = r.silentHintSeen;
  if (isTuningId(r.tuning)) out.tuning = r.tuning;
  if (typeof r.tunerAuto === 'boolean') out.tunerAuto = r.tunerAuto;
  if (isPatternId(r.strumPattern)) out.strumPattern = r.strumPattern;
  return out;
}

export class SettingsStore {
  private value: Settings;
  private listeners = new Set<(s: Settings) => void>();

  constructor(private kv: KV | null) {
    this.value = sanitize(read(kv, SETTINGS_KEY));
  }

  get(): Settings {
    return { ...this.value };
  }

  set(p: Partial<Settings>): Settings {
    this.value = sanitize({ ...this.value, ...p });
    write(this.kv, SETTINGS_KEY, this.value);
    const snapshot = this.get();
    for (const fn of [...this.listeners]) fn(snapshot);
    return snapshot;
  }

  subscribe(fn: (s: Settings) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
}
