// Sejak 2026-12-03 gitar 3D tidak bisa diputar dengan jari (permintaan user); putaran selalu 0. applyDrag/isRotated
// disimpan untuk kalau putaran dihidupkan lagi.
/** Putaran kamera dalam derajat, relatif terhadap sudut awal preset. */
export interface OrbitState {
  yaw: number;
  pitch: number;
}

export const ORBIT_LIMITS = { yaw: 35, pitch: 25, degPerPx: 0.25 } as const;

const clamp = (v: number, lim: number): number => Math.min(lim, Math.max(-lim, v));

export function applyDrag(s: OrbitState, dx: number, dy: number): OrbitState {
  return {
    yaw: clamp(s.yaw + dx * ORBIT_LIMITS.degPerPx, ORBIT_LIMITS.yaw),
    pitch: clamp(s.pitch + dy * ORBIT_LIMITS.degPerPx, ORBIT_LIMITS.pitch),
  };
}

export function isRotated(s: OrbitState): boolean {
  return Math.abs(s.yaw) > 3 || Math.abs(s.pitch) > 3;
}
