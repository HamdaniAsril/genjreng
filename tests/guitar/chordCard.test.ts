import { CARD_DOT_R, CARD_FRETS_SHOWN, CARD_FRET_W, CARD_STRING_GAP, CARD_VB_W, renderChordCardSvg } from '../../src/guitar/chordCard';
import { CHORDS, CHORD_ORDER, barres, maxFret } from '../../src/music/chords';
import { color } from '../../src/design/tokens';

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

test('no numbers in the dots: the colour tells the finger (Em = middle + ring)', () => {
  const s = renderChordCardSvg(CHORDS.Em, { leftHanded: false });
  expect(s).not.toContain('<text');
  const fills = [...s.matchAll(/class="dot"><circle [^>]*fill="(#[0-9a-f]+)"/g)].map((m) => m[1]);
  expect(fills).toEqual([color.finger2, color.finger3]);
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

test('the barre bar takes the colour of its finger (index = finger 1)', () => {
  const s = renderChordCardSvg(CHORDS.B, { leftHanded: false });
  expect(s).toMatch(new RegExp(`class="barre"[^>]*fill="${color.finger1}"`));
});

test('fret numbers 1–4 above the board only when asked (Belajar Genjreng cheat card), centred over each fret space', () => {
  expect(count(renderChordCardSvg(CHORDS.G, { leftHanded: false }), 'fretnum')).toBe(0);
  const s = renderChordCardSvg(CHORDS.G, { leftHanded: false, fretNumbers: true });
  expect([...s.matchAll(/class="fretnum"[^>]*>(\d)</g)].map((m) => m[1])).toEqual(['1', '2', '3', '4']);
  // Kidal: angka 1 ada di kanan (dekat nut yang dicerminkan).
  const xs = (t: string) => [...t.matchAll(/class="fretnum" x="([\d.]+)"/g)].map((m) => Number(m[1]));
  expect(xs(s)[0]).toBeLessThan(xs(s)[3]);
  expect(xs(renderChordCardSvg(CHORDS.G, { leftHanded: true, fretNumbers: true }))[0]).toBeGreaterThan(CARD_VB_W / 2);
});
