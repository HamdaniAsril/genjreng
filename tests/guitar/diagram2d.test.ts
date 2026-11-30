import { CHORDS, CHORD_ORDER } from '../../src/music/chords';
import { DOT_RATIO, STRING_GAP, VB_W, HEAD_TOP, headLabelPct, renderDiagramSvg } from '../../src/guitar/diagram2d';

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

test('labels on: headstock with six posts, each string drawn nut→post and down the neck, no chord marks', () => {
  const s = renderDiagramSvg(CHORDS.D, { leftHanded: false, labels: true });
  expect(count(s, 'head')).toBe(1);
  expect(count(s, 'post')).toBe(6);
  expect(count(s, 'str')).toBe(12);
  expect(count(s, 'mute') + count(s, 'open') + count(s, 'dot')).toBe(0);
});
test('labels on: both segments of the aktif string are highlighted', () => {
  const s = renderDiagramSvg(null, { leftHanded: false, labels: true, highlight: { i: 3, tone: 'aktif' } });
  expect((s.match(/class="str hl-aktif" data-i="3"/g) ?? []).length).toBe(2);
});
test('label buttons: strings 6-4 in the left column, 3-1 on the right, level with their posts', () => {
  const p = ([0, 1, 2, 3, 4, 5] as const).map((i) => headLabelPct(i, false));
  for (const i of [0, 1, 2]) expect(p[i].x).toBeLessThan(50);
  for (const i of [3, 4, 5]) expect(p[i].x).toBeGreaterThan(50);
  expect(p[0].y).toBeGreaterThan(p[1].y); // senar 6 paling dekat nut (paling bawah)
  expect(p[1].y).toBeGreaterThan(p[2].y);
  expect(p[5].y).toBeGreaterThan(p[4].y); // senar 1 paling bawah di kanan
  expect(p[0].y).toBeCloseTo(p[5].y, 9);
  const s = renderDiagramSvg(null, { leftHanded: false, labels: true });
  const posts = [...s.matchAll(/class="post" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => Number(m[2]));
  expect(posts.map((y) => ((y - HEAD_TOP) / (300 - HEAD_TOP)) * 100).sort()).toEqual(p.map((q) => q.y).sort());
});
test.each([false, true])('label buttons (kidal=%s): each one on the same side and at the same height as its own post', (lh) => {
  const s = renderDiagramSvg(null, { leftHanded: lh, labels: true });
  const posts = [...s.matchAll(/class="post" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
  expect(posts).toHaveLength(6);
  posts.forEach((p, i) => {
    const l = headLabelPct(i as 0 | 1 | 2 | 3 | 4 | 5, lh);
    expect(l.x < 50).toBe(p.x < 150);
    expect(l.y).toBeCloseTo(((p.y - HEAD_TOP) / (300 - HEAD_TOP)) * 100, 9);
  });
});
test('label buttons: left-handed mirrors the columns', () => {
  expect(headLabelPct(0, true).x).toBeGreaterThan(50);
  expect(headLabelPct(5, true).x).toBeLessThan(50);
});
