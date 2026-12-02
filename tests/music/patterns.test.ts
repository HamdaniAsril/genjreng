import { STRUM_LESSON } from '../../src/copy';
import { PATTERNS, PATTERN_ORDER, beatsPerBar, isPatternId, strokes } from '../../src/music/patterns';

test('every pattern is listed once, easiest first', () => {
  expect([...PATTERN_ORDER].sort()).toEqual(Object.keys(PATTERNS).sort());
  expect(PATTERN_ORDER[0]).toBe('turun');
});

test('the written form (D-DU-UDU) matches the strokes in the cells', () => {
  for (const id of PATTERN_ORDER) {
    const { notation } = STRUM_LESSON.patterns[id];
    expect(notation.replace(/-/g, ''), id).toBe(strokes(PATTERNS[id]));
    expect(notation, id).toMatch(/^[DU]+(-[DU]+)*$/);
  }
  // D-D-U-U-D-U dan D-DU-UDU adalah pola yang sama: Pola Pop.
  expect(strokes(PATTERNS.pop)).toBe('DDUUDU');
});

test('every beat starts with a downstroke or a miss, never an upstroke (hand moves down on the beat)', () => {
  for (const id of PATTERN_ORDER) PATTERNS[id].cells.forEach((c, i) => i % 2 === 0 && expect(c, `${id} cell ${i}`).not.toBe('U'));
  for (const id of PATTERN_ORDER) PATTERNS[id].cells.forEach((c, i) => i % 2 === 1 && expect(c, `${id} cell ${i}`).not.toBe('D'));
});

test('waltz has 3 beats, the rest 4', () => {
  expect(PATTERN_ORDER.map((id) => beatsPerBar(PATTERNS[id]))).toEqual([4, 4, 4, 4, 3]);
});

test('every pattern has a name, and the picker list shows it with its written form', () => {
  for (const id of PATTERN_ORDER) expect(STRUM_LESSON.patterns[id].name.length).toBeGreaterThan(0);
  expect(STRUM_LESSON.patternOption('Pola Pop', 'D-DU-UDU')).toBe('Pola Pop · D-DU-UDU');
  expect(isPatternId('pop')).toBe(true);
  expect(isPatternId('pola')).toBe(false);
});
