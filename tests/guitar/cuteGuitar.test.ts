import { cuteViewBox, dotX, fretX, NUT_X, renderCuteGuitar, stringY } from '../../src/guitar/cuteGuitar';
import { CHORDS } from '../../src/music/chords';

test('frets follow the real 12-tone rule: fret 12 halfway to the saddle, cells shrink toward the body', () => {
  expect(fretX(0)).toBe(NUT_X);
  expect(fretX(12) - NUT_X).toBeCloseTo(450, 6);
  for (let n = 1; n < 12; n++) expect(fretX(n + 1) - fretX(n)).toBeLessThan(fretX(n) - fretX(n - 1));
});

test('string 6 on top, string 1 at the bottom, strings spread toward the body', () => {
  for (let i = 0; i < 5; i++) expect(stringY(i, NUT_X)).toBeLessThan(stringY(i + 1, NUT_X));
  expect(stringY(5, 900) - stringY(0, 900)).toBeGreaterThan(stringY(5, NUT_X) - stringY(0, NUT_X));
});

test('a finger dot sits inside its fret cell, closer to the fret wire', () => {
  for (let fret = 1; fret <= 4; fret++) {
    const x = dotX(fret);
    expect(x).toBeGreaterThan(fretX(fret - 1));
    expect(x).toBeLessThan(fretX(fret));
    expect(fretX(fret) - x).toBeLessThan(x - fretX(fret - 1));
  }
});

test('neck view frames the nut and half a fret past the last fret', () => {
  for (const last of [4, 5]) {
    const vb = cuteViewBox('neck', last);
    expect(vb.x).toBeLessThan(NUT_X - 20); // tanda ○/✕ di belakang nut ikut terlihat
    expect(vb.x + vb.w).toBeGreaterThan((fretX(last) + fretX(last + 1)) / 2);
  }
});

test('chord marks: one coloured dot per pressed finger, a barre counts once, no numbers, muted and open strings marked', () => {
  const svg = renderCuteGuitar({ view: 'neck', chord: CHORDS.B, id: 't' });
  // B: barre jari 1 di fret 2 + jari 2, 3, 4 di fret 4.
  expect(svg.replace(/<text class="cg-fretnum".*?<\/text>/g, '')).not.toContain('<text');
  expect(svg.split('class="cg-barre"').length - 1).toBe(1);
  expect([...svg.matchAll(/class="cg-dot" data-finger="(\d)"/g)].map((m) => m[1])).toEqual(['2', '3', '4']);
  const a = renderCuteGuitar({ view: 'neck', chord: CHORDS.A, id: 't' });
  expect(a.split('stroke-width="3.4"').length - 1).toBe(2); // ○ senar 5 dan 1
});

test('glowing strings only when asked, and no face on the guitar', () => {
  const idle = renderCuteGuitar({ view: 'full', id: 't' });
  const lit = renderCuteGuitar({ view: 'full', id: 't', glow: [0, 1] });
  expect(idle).not.toContain('stroke-width="14"');
  expect(lit.split('stroke-width="14"').length - 1).toBe(2);
  expect(renderCuteGuitar({ view: 'body', id: 't', live: true })).not.toMatch(/cg-sing|cg-idle/);
});

test('neck view: fret numbers above the board, one per framed fret', () => {
  const nums = (lastFret: number) =>
    [...renderCuteGuitar({ view: 'neck', lastFret, id: 't' }).matchAll(/class="cg-fretnum"[^>]*>(\d+)<\/text>/g)].map((m) => m[1]);
  expect(nums(3)).toEqual(['1', '2', '3']);
  expect(nums(4)).toEqual(['1', '2', '3', '4']);
  expect(renderCuteGuitar({ view: 'body', id: 't' })).not.toContain('cg-fretnum');
});

test('strum view (body): the sound hole sits in the middle, the saddle is still in view', async () => {
  const { HOLE, SADDLE_X } = await import('../../src/guitar/cuteGuitar');
  const vb = cuteViewBox('body');
  expect(vb.x + vb.w / 2).toBeCloseTo(HOLE.x, 6);
  expect(SADDLE_X).toBeLessThan(vb.x + vb.w);
});

test('upright body (home): body upright and whole, the sound hole in the upper half, centred', async () => {
  const { cuteViewBox: vbOf, uprightHolePct } = await import('../../src/guitar/cuteGuitar');
  const vb = vbOf('upright');
  expect(vb.h).toBeGreaterThan(vb.w); // tegak
  expect(renderCuteGuitar({ view: 'upright', id: 't' })).toContain('matrix(0 1 1 0 0 0)');
  const hole = uprightHolePct();
  expect(hole.x).toBeCloseTo(50, 0);
  expect(hole.y).toBeGreaterThan(25);
  expect(hole.y).toBeLessThan(55);
});
