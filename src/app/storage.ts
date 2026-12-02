import { DEFAULT_TUNING, isTuningId, type TuningId } from '../music/tunings';
import { CHORDS, type ChordName } from '../music/chords';
import { isPatternId, type PatternId } from '../music/patterns';
import { COMBO_PRESETS, sanitizeComboIndex, sanitizeCombos } from '../music/combos';

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export type ProgressKey =
  | 'setem'
  | 'pengantar'
  | `chord:${ChordName}`
  /** Latihan satu kunci dengan pola ini selesai (8 birama). */
  | `genjreng:${PatternId}`;

/** Tema tampilan: gelap (bawaan) atau terang (krem). */
export type Theme = 'dark' | 'light';

export interface Settings {
  leftHanded: boolean;
  /** Mode terang (Pengaturan): krem hangat dengan tinta ungu tua. */
  theme: Theme;
  tempo: number;
  exampleSound: boolean;
  silentHintSeen: boolean;
  /** Jenis setem terakhir di layar setem. */
  tuning: TuningId;
  /** Layar setem mengenali senar yang dipetik sendiri. */
  tunerAuto: boolean;
  /** Pola genjreng terakhir di Belajar Genjreng. */
  strumPattern: PatternId;
  /** Kunci terakhir yang dibuka: menu Belajar Chord langsung membukanya (pertama kali: Em, kunci termudah). */
  lastChord: ChordName;
  /** Kartu kombinasi kunci yang dipilih di Belajar Genjreng. */
  strumCombo: number;
  /** Isi tiap kartu kombinasi (kartu siap pakai, termasuk kunci yang sudah diganti pemakai). */
  strumCombos: ChordName[][];
}

export const DEFAULT_SETTINGS: Settings = {
  leftHanded: false,
  theme: 'dark',
  tempo: 60,
  exampleSound: true,
  silentHintSeen: false,
  tuning: DEFAULT_TUNING,
  tunerAuto: true,
  strumPattern: 'turun',
  lastChord: 'Em',
  strumCombo: 0,
  strumCombos: COMBO_PRESETS.map((c) => [...c]),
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
  if (r.theme === 'light' || r.theme === 'dark') out.theme = r.theme;
  if (typeof r.tempo === 'number' && Number.isFinite(r.tempo)) out.tempo = clampTempo(r.tempo);
  if (typeof r.exampleSound === 'boolean') out.exampleSound = r.exampleSound;
  if (typeof r.silentHintSeen === 'boolean') out.silentHintSeen = r.silentHintSeen;
  if (isTuningId(r.tuning)) out.tuning = r.tuning;
  if (typeof r.tunerAuto === 'boolean') out.tunerAuto = r.tunerAuto;
  if (isPatternId(r.strumPattern)) out.strumPattern = r.strumPattern;
  if (typeof r.lastChord === 'string' && Object.hasOwn(CHORDS, r.lastChord)) out.lastChord = r.lastChord as ChordName;
  out.strumCombo = sanitizeComboIndex(r.strumCombo);
  out.strumCombos = sanitizeCombos(r.strumCombos);
  return out;
}

export class SettingsStore {
  private value: Settings;
  private listeners = new Set<(s: Settings) => void>();

  constructor(private kv: KV | null) {
    this.value = sanitize(read(kv, SETTINGS_KEY));
  }

  get(): Settings {
    return { ...this.value, strumCombos: this.value.strumCombos.map((c) => [...c]) };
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
