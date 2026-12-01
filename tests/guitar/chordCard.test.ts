import { CARD_DOT_R, CARD_FRET_W, CARD_STRING_GAP, CARD_VB_W, barres, renderChordCardSvg } from '../../src/guitar/chordCard';
import { CHORDS, CHORD_ORDER } from '../../src/music/chords';

const count = (s: string, cls: string) => (s.match(new RegExp(`class="${cls}"`, 'g')) ?? []).length;

test('every chord: one dot per fretted string, a marker per open or muted string, six strings, three frets', () => {
  for (const name of CHORD_ORDER) {
    const c = CHORDS[name];
    const s = renderChordCardSvg(c, { leftHanded: false });
    expect(count(s, 'dot')).toBe(c.frets.filter((f) => f !== null && f > 0).length);
    expect(count(s, 'open')).toBe(c.frets.filter((f) => f === 0).length);
    expect(count(s, 'mute')).toBe(c.frets.filter((f) => f === null).length);
    expect(count(s, 'str')).toBe(6);
    expect(count(s, 'fret')).toBe(3);
  }
});

test('finger numbers are written in the dots', () => {
  const s = renderChordCardSvg(CHORDS.Em, { leftHanded: false });
  expect([...s.matchAll(/>(\d)<\/text>/g)].map((m) => m[1])).toEqual(['2', '3']);
});

test('dots fit between neighbouring strings and inside a fret space', () => {
  expect(CARD_DOT_R * 2).toBeLessThan(CARD_STRING_GAP);
  expect(CARD_DOT_R * 2).toBeLessThan(CARD_FRET_W);
});

test('only the easy F has a barre: index finger across strings 2 and 1 at fret 1', () => {
  expect(barres(CHORDS.F)).toEqual([{ finger: 1, fret: 1, from: 4, to: 5 }]);
  for (const name of CHORD_ORDER.filter((n) => n !== 'F')) expect(barres(CHORDS[name])).toEqual([]);
  expect(count(renderChordCardSvg(CHORDS.F, { leftHanded: false }), 'barre')).toBe(1);
});

test('left-handed mirrors the diagram about the centre line', () => {
  const cx = (s: string) => Number(/class="dot"><circle cx="([\d.]+)"/.exec(s)![1]);
  const a = renderChordCardSvg(CHORDS.Em, { leftHanded: false });
  const b = renderChordCardSvg(CHORDS.Em, { leftHanded: true });
  expect(cx(a) + cx(b)).toBeCloseTo(CARD_VB_W, 5);
});

test('the barre shows its finger number once, in the middle of the bar', () => {
  const s = renderChordCardSvg(CHORDS.F, { leftHanded: false });
  expect([...s.matchAll(/>(\d)<\/text>/g)].map((m) => m[1]).sort()).toEqual(['1', '2', '3']);
});
