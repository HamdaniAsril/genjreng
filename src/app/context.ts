import type { ProgressStore, SettingsStore } from './storage';

export interface AppContext {
  navigate(hash: string): void;
  progress: ProgressStore;
  settings: SettingsStore;
}
