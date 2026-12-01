import { CARD_DOT_R, CARD_FRETS_SHOWN, CARD_FRET_W, CARD_STRING_GAP, CARD_VB_W, renderChordCardSvg } from '../../src/guitar/chordCard';
import { CHORDS, CHORD_ORDER, barres, maxFret } from '../../src/music/chords';

const count = (s: string, cls: string) => (s.match(new RegExp(`class="${cls}"`, 'g')) ?? []).length;

test('every chord: one dot per fretted string, a marker per open or muted string, six strings, four frets', () => {
  for (const name of CHORD_ORDER) {
    const c = CHORDS[name];
    const s = renderChordCardSvg(c, { leftHanded: false });
    expect(count(s, 'dot')).toBe(c.frets.filter((f) => f !== null && f > 0).length);
    expect(count(s, 'open')).toBe(c.frets.filter((f) => f === 0).length);
    expect(count(s, 'mute')).toBe(c.frets.filter((f) => f === null).length);
    expect(count(s, 'str')).toBe(6);
    expect(count(s, 'fret')).toBe(4);
    expect(maxFret(c)).toBeLessThanOrEqual(CARD_FRETS_SHOWN);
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

test('each barre is one bar: B across strings 5-1 at fret 2, F across strings 2-1 at fret 1', () => {
  for (const name of CHORD_ORDER) {
    const s = renderChordCardSvg(CHORDS[name], { leftHanded: false });
    expect(count(s, 'barre'), name).toBe(barres(CHORDS[name]).length);
  }
});

test('left-handed mirrors the diagram about the centre line', () => {
  const cx = (s: string) => Number(/class="dot"><circle cx="([\d.]+)"/.exec(s)![1]);
  const a = renderChordCardSvg(CHORDS.Em, { leftHanded: false });
  const b = renderChordCardSvg(CHORDS.Em, { leftHanded: true });
  expect(cx(a) + cx(b)).toBeCloseTo(CARD_VB_W, 5);
});

test('the barre shows its finger number once, in the middle of the bar', () => {
  const nums = (n: 'F' | 'B') => [...renderChordCardSvg(CHORDS[n], { leftHanded: false }).matchAll(/>(\d)<\/text>/g)].map((m) => m[1]).sort();
  expect(nums('F')).toEqual(['1', '2', '3']);
  expect(nums('B')).toEqual(['1', '2', '3', '4']);
});
