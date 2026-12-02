import { ProgressStore, SettingsStore, DEFAULT_SETTINGS } from '../../src/app/storage';

const memKV = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const throwingKV = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };

test('progress round-trips', () => { const kv = memKV(); new ProgressStore(kv).markDone('chord:Em'); expect(new ProgressStore(kv).isDone('chord:Em')).toBe(true); });
test('unmarkDone removes and persists', () => {
  const kv = memKV(); const p = new ProgressStore(kv);
  p.markDone('setem'); p.unmarkDone('setem');
  expect(p.isDone('setem')).toBe(false);
  expect(new ProgressStore(kv).isDone('setem')).toBe(false);
});
test('progress works with blocked storage', () => { const p = new ProgressStore(throwingKV); p.markDone('setem'); expect(p.isDone('setem')).toBe(true); });
test('progress works with null kv', () => { const p = new ProgressStore(null); p.markDone('pengantar'); expect(p.isDone('pengantar')).toBe(true); });
test('corrupt JSON falls back to defaults', () => { const kv = memKV(); kv.setItem('genjreng.v1.settings', '{oops'); expect(new SettingsStore(kv).get()).toEqual(DEFAULT_SETTINGS); });
test('blocked storage works in memory', () => { const s = new SettingsStore(throwingKV); expect(s.set({ leftHanded: true }).leftHanded).toBe(true); });
test('tempo clamped', () => { const s = new SettingsStore(memKV()); expect(s.set({ tempo: 200 }).tempo).toBe(120); expect(s.set({ tempo: 10 }).tempo).toBe(50); });
test('subscribe notifies and unsubscribes', () => {
  const s = new SettingsStore(memKV()); const seen: boolean[] = [];
  const off = s.subscribe(v => seen.push(v.leftHanded));
  s.set({ leftHanded: true }); off(); s.set({ leftHanded: false });
  expect(seen).toEqual([true]);
});
test('settings persist across instances', () => { const kv = memKV(); new SettingsStore(kv).set({ leftHanded: true }); expect(new SettingsStore(kv).get().leftHanded).toBe(true); });
test('tuning: defaults to standar, keeps a valid id, rejects unknown ones', () => {
  const kv = memKV();
  expect(new SettingsStore(kv).get().tuning).toBe('standar');
  new SettingsStore(kv).set({ tuning: 'dropD' });
  expect(new SettingsStore(kv).get().tuning).toBe('dropD');
  kv.setItem('genjreng.v1.settings', JSON.stringify({ tuning: 'openX' }));
  expect(new SettingsStore(kv).get().tuning).toBe('standar');
});

test('strum pattern: remembered when valid, old or unknown ids fall back to the default', () => {
  const kv = memKV();
  const s = new SettingsStore(kv);
  expect(s.get().strumPattern).toBe('turun');
  s.set({ strumPattern: 'waltz' });
  expect(new SettingsStore(kv).get().strumPattern).toBe('waltz');
  kv.setItem('genjreng.v1.settings', JSON.stringify({ strumPattern: 'pola' }));
  expect(new SettingsStore(kv).get().strumPattern).toBe('turun');
});

test('last opened chord is remembered (first time: Em), unknown names are ignored', () => {
  const kv = memKV();
  expect(new SettingsStore(kv).get().lastChord).toBe('Em');
  new SettingsStore(kv).set({ lastChord: 'A#m' });
  expect(new SettingsStore(kv).get().lastChord).toBe('A#m');
  kv.setItem('genjreng.v1.settings', JSON.stringify({ lastChord: 'H7' }));
  expect(new SettingsStore(kv).get().lastChord).toBe('Em');
});
test('strum combinations: ready-made by default, edits persist, a broken card is restored', () => {
  const kv = memKV();
  const s = new SettingsStore(kv);
  expect(s.get().strumCombo).toBe(0);
  expect(s.get().strumCombos[2]).toEqual(['G', 'D', 'Em', 'C']);
  const combos = s.get().strumCombos;
  combos[2] = ['G', 'A', 'Em', 'C'];
  s.set({ strumCombo: 2, strumCombos: combos });
  expect(new SettingsStore(kv).get().strumCombo).toBe(2);
  expect(new SettingsStore(kv).get().strumCombos[2]).toEqual(['G', 'A', 'Em', 'C']);
  // Mengubah salinan hasil get() tidak mengubah isi penyimpanan.
  new SettingsStore(kv).get().strumCombos[2][0] = 'C';
  expect(new SettingsStore(kv).get().strumCombos[2][0]).toBe('G');
  kv.setItem('genjreng.v1.settings', JSON.stringify({ strumCombo: 99, strumCombos: [['X']] }));
  expect(new SettingsStore(kv).get().strumCombo).toBe(0);
  expect(new SettingsStore(kv).get().strumCombos[0]).toEqual(['Em', 'Am']);
});
test('theme: dark by default, light persists, anything else falls back to dark', () => {
  const kv = memKV();
  expect(new SettingsStore(kv).get().theme).toBe('dark');
  new SettingsStore(kv).set({ theme: 'light' });
  expect(new SettingsStore(kv).get().theme).toBe('light');
  kv.setItem('genjreng.v1.settings', JSON.stringify({ theme: 'sepia' }));
  expect(new SettingsStore(kv).get().theme).toBe('dark');
});
