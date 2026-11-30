import { CHORDS } from '../../src/music/chords';
import { STRUM_MIN_STRINGS, fretX, heroLayout, nextHeroStep, stepGrab, strumVelocity } from '../../src/ui/strumHero';

describe('heroLayout', () => {
  for (const [w, h] of [[390, 420], [375, 300], [320, 180], [480, 520]] as const) {
    test(`${w}×${h}: six evenly spaced strings, string 6 on top, centred`, () => {
      const L = heroLayout(w, h);
      expect(L.ys).toHaveLength(6);
      for (let i = 1; i < 6; i++) expect(L.ys[i] - L.ys[i - 1]).toBeCloseTo(L.gap, 6);
      expect((L.ys[0] + L.ys[5]) / 2).toBeCloseTo(h / 2, 6);
      expect(L.boardTop).toBeLessThan(L.ys[0]);
      expect(L.boardBottom).toBeGreaterThan(L.ys[5]);
    });

    test(`${w}×${h}: frets get closer together, the board stops before the soundhole rosette`, () => {
      const L = heroLayout(w, h);
      const xs = [L.nutX, ...L.fretXs];
      for (let k = 1; k < xs.length; k++) expect(xs[k]).toBeGreaterThan(xs[k - 1]);
      expect(L.fretXs[2] - L.fretXs[1]).toBeLessThan(L.fretXs[1] - L.fretXs[0]);
      expect(L.boardEnd).toBeGreaterThan(L.fretXs[2]);
      expect(L.boardEnd).toBeLessThan(L.hole.x - L.hole.r * 1.27);
      expect(L.bridgeX).toBeGreaterThan(w);
    });
  }

  test('Em: finger dots on strings 5 and 4 only, between fret 1 and fret 2', () => {
    const L = heroLayout(390, 420, CHORDS.Em);
    expect(L.dotXs.map((x) => x !== null)).toEqual([false, true, true, false, false, false]);
    for (const x of [L.dotXs[1]!, L.dotXs[2]!]) {
      expect(x).toBeGreaterThan(L.fretXs[0]);
      expect(x).toBeLessThan(L.fretXs[1]);
    }
    // Titik jari tidak menyentuh senar tetangga atau fret.
    expect(L.dotR * 2).toBeLessThan(L.gap);
    expect(L.dotR * 2).toBeLessThan(L.fretXs[1] - L.fretXs[0]);
  });

  test('the pull before a string lets go stays under half the string gap (one string at a time)', () => {
    const L = heroLayout(390, 420);
    expect(L.pull).toBeGreaterThan(0);
    expect(L.pull).toBeLessThan(L.gap / 2);
  });

  test('fretX follows the equal-tempered fret ratio (fret 12 = half the scale)', () => {
    expect(fretX(10, 200, 12)).toBeCloseTo(110, 6);
    expect(fretX(10, 200, 0)).toBe(10);
  });
});

describe('stepGrab', () => {
  const rest = 100;
  const pull = 10;

  test('a finger moving down drags the string, then lets go with a pluck', () => {
    let r = stepGrab(0, 90, 104, rest, pull);
    expect(r).toEqual({ grab: 1, event: null });
    r = stepGrab(r.grab, 104, 111, rest, pull);
    expect(r).toEqual({ grab: 0, event: 'pluck' });
  });

  test('moving up works the same way the other direction', () => {
    let r = stepGrab(0, 110, 97, rest, pull);
    expect(r).toEqual({ grab: -1, event: null });
    r = stepGrab(r.grab, 97, 89, rest, pull);
    expect(r).toEqual({ grab: 0, event: 'pluck' });
  });

  test('a fast swipe that jumps past the string plucks at once', () => {
    expect(stepGrab(0, 60, 140, rest, pull)).toEqual({ grab: 0, event: 'pluck' });
  });

  test('going back across the string lets it slip without a sound', () => {
    const r = stepGrab(0, 95, 104, rest, pull);
    expect(stepGrab(r.grab, 104, 96, rest, pull)).toEqual({ grab: 0, event: 'slip' });
  });

  test('moving near a string without crossing it does nothing', () => {
    expect(stepGrab(0, 80, 99, rest, pull)).toEqual({ grab: 0, event: null });
    expect(stepGrab(0, 120, 101, rest, pull)).toEqual({ grab: 0, event: null });
  });
});

test('strumVelocity: slow swipes are soft, fast ones loud, always within 0.32–1', () => {
  expect(strumVelocity(0)).toBeCloseTo(0.32, 6);
  expect(strumVelocity(1)).toBeGreaterThan(strumVelocity(0.3));
  expect(strumVelocity(50)).toBe(1);
});

test('a strum needs at least three strings in one direction', () => {
  expect(STRUM_MIN_STRINGS).toBe(3);
});

test('the invitation under the guitar: down and up in either order, then done', () => {
  expect(nextHeroStep('mulai', 'D')).toBe('sudahTurun');
  expect(nextHeroStep('mulai', 'U')).toBe('sudahNaik');
  expect(nextHeroStep('sudahTurun', 'D')).toBe('sudahTurun');
  expect(nextHeroStep('sudahTurun', 'U')).toBe('selesai');
  expect(nextHeroStep('sudahNaik', 'D')).toBe('selesai');
  expect(nextHeroStep('selesai', 'D')).toBe('selesai');
});
