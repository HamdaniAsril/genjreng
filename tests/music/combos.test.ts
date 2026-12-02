import { BASIC_CHORD_ORDER } from '../../src/music/chords';
import { COMBO_PRESETS, replaceComboChord, sanitizeComboIndex, sanitizeCombos } from '../../src/music/combos';

test('ready-made combinations: 2–4 chords each, only the 24 basic chords, easiest first (Em–Am)', () => {
  expect(COMBO_PRESETS[0]).toEqual(['Em', 'Am']);
  expect(COMBO_PRESETS).toContainEqual(['G', 'D', 'Em', 'C']);
  for (const c of COMBO_PRESETS) {
    expect(c.length).toBeGreaterThanOrEqual(2);
    expect(c.length).toBeLessThanOrEqual(4);
    for (const n of c) expect(BASIC_CHORD_ORDER).toContain(n);
  }
});

test('stored cards: edited ones are kept, broken ones fall back to the ready-made card', () => {
  const stored = COMBO_PRESETS.map((c) => [...c]);
  stored[0] = ['E', 'A'];
  stored[1] = ['G', 'C'] as never; // panjang berbeda
  stored[2] = ['G', 'D', 'Em', 'Cmaj9'] as never; // bukan kunci dasar
  const out = sanitizeCombos(stored);
  expect(out[0]).toEqual(['E', 'A']);
  expect(out[1]).toEqual([...COMBO_PRESETS[1]]);
  expect(out[2]).toEqual([...COMBO_PRESETS[2]]);
  expect(sanitizeCombos('rusak')).toEqual(COMBO_PRESETS.map((c) => [...c]));
});

test('card index: only a valid card, otherwise the first one', () => {
  expect(sanitizeComboIndex(2)).toBe(2);
  for (const bad of [-1, 1.5, COMBO_PRESETS.length, '2', null]) expect(sanitizeComboIndex(bad)).toBe(0);
});

test('replacing one chord changes only that slot of that card', () => {
  const before = COMBO_PRESETS.map((c) => [...c]);
  const after = replaceComboChord(before, 2, 1, 'A');
  expect(after[2]).toEqual(['G', 'A', 'Em', 'C']);
  expect(after[3]).toEqual(before[3]);
  expect(before[2]).toEqual(['G', 'D', 'Em', 'C']); // aslinya tidak diubah
});
