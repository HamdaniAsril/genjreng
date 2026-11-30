import { CHORDS, CHORD_ORDER } from '../../src/music/chords';
import { DOT_RATIO, STRING_GAP, VB_W, renderDiagramSvg } from '../../src/guitar/diagram2d';

const count = (s: string, cls: string) => (s.match(new RegExp(`class="${cls}"`, 'g')) ?? []).length;
const nutX = (s: string) => Number(/class="nut"[^>]*x1="([\d.]+)"/.exec(s)![1]);
const strY = (s: string, i: number) => Number(new RegExp(`data-i="${i}"[^>]*y1="([\\d.]+)"`).exec(s)![1]);

test('Em: two numbered dots, four open', () => { const s = renderDiagramSvg(CHORDS.Em, { leftHanded: false }); expect(count(s, 'dot')).toBe(2); expect(count(s, 'open')).toBe(4); expect(count(s, 'mute')).toBe(0); expect(s).toContain('>2<'); expect(s).toContain('>3<'); });
test('D: two muted strings', () => expect(count(renderDiagramSvg(CHORDS.D, { leftHanded: false }), 'mute')).toBe(2));
test('left-handed puts the nut on the right', () => {
  expect(nutX(renderDiagramSvg(CHORDS.C, { leftHanded: true }))).toBeGreaterThan(nutX(renderDiagramSvg(CHORDS.C, { leftHanded: false })));
});
test('right-handed: nut on the left half, string 6 on top, four frets', () => {
  const s = renderDiagramSvg(CHORDS.G, { leftHanded: false });
  expect(nutX(s)).toBeLessThan(VB_W / 2);
  expect(strY(s, 0)).toBeLessThan(strY(s, 5));
  expect(count(s, 'fret')).toBe(4);
});
test('left-handed mirrors dots about the centre line', () => {
  const cx = (s: string) => Number(/class="dot"><circle cx="([\d.]+)"/.exec(s)![1]);
  const a = renderDiagramSvg(CHORDS.Em, { leftHanded: false });
  const b = renderDiagramSvg(CHORDS.Em, { leftHanded: true });
  expect(cx(a) + cx(b)).toBeCloseTo(VB_W, 5);
});
test('every chord draws one dot per fretted string and a marker per open/muted string', () => {
  for (const name of CHORD_ORDER) {
    const c = CHORDS[name];
    const s = renderDiagramSvg(c, { leftHanded: false });
    expect(count(s, 'dot')).toBe(c.frets.filter((f) => f !== null && f > 0).length);
    expect(count(s, 'open')).toBe(c.frets.filter((f) => f === 0).length);
    expect(count(s, 'mute')).toBe(c.frets.filter((f) => f === null).length);
  }
});
test('no chord: strings only', () => {
  const s = renderDiagramSvg(null, { leftHanded: false });
  expect(count(s, 'dot') + count(s, 'open') + count(s, 'mute')).toBe(0);
  expect((s.match(/data-i=/g) ?? []).length).toBe(6);
});
test('highlight marks only the chosen string with its tone', () => {
  const s = renderDiagramSvg(CHORDS.Em, { leftHanded: false, highlight: { i: 2, tone: 'masalah' } });
  expect((s.match(/hl-masalah/g) ?? []).length).toBe(1);
  expect(/class="str hl-masalah" data-i="2"/.test(s)).toBe(true);
  expect(s).not.toContain('hl-aktif');
});
test('dots are at least 22 px at 375 px wide (343 px diagram)', () => {
  expect(DOT_RATIO * STRING_GAP * (343 / VB_W)).toBeGreaterThanOrEqual(22);
});
