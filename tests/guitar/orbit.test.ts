import { applyDrag, isRotated, ORBIT_LIMITS } from '../../src/guitar/orbit';

test('drag rotates with degPerPx', () => expect(applyDrag({ yaw: 0, pitch: 0 }, 40, -20)).toEqual({ yaw: 10, pitch: -5 }));
test('clamped to limits', () => expect(applyDrag({ yaw: 30, pitch: 20 }, 1000, 1000)).toEqual({ yaw: 35, pitch: 25 }));
test('clamped on the negative side too', () =>
  expect(applyDrag({ yaw: 0, pitch: 0 }, -1000, -1000)).toEqual({ yaw: -ORBIT_LIMITS.yaw, pitch: -ORBIT_LIMITS.pitch }));
test('does not mutate the input state', () => {
  const s = { yaw: 1, pitch: 2 };
  applyDrag(s, 40, 40);
  expect(s).toEqual({ yaw: 1, pitch: 2 });
});
test('rotated threshold', () => { expect(isRotated({ yaw: 2, pitch: 2 })).toBe(false); expect(isRotated({ yaw: 0, pitch: -4 })).toBe(true); });
