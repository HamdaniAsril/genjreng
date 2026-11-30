export interface PlatformLike {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  audioSession?: unknown;
}

/** iPhone/iPad (termasuk iPad yang menyamar sebagai Mac). */
export function isIosLike(nav: PlatformLike): boolean {
  if (/iPhone|iPad|iPod/.test(nav.userAgent ?? '')) return true;
  return nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1;
}

/**
 * Petunjuk mode senyap hanya berguna di iOS yang belum punya `navigator.audioSession`
 * (di sana bunyi Web Audio ikut bisu bila sakelar senyap menyala) dan belum pernah ditutup.
 */
export function shouldShowSilentHint(nav: PlatformLike, silentHintSeen: boolean): boolean {
  return !silentHintSeen && isIosLike(nav) && !('audioSession' in nav && nav.audioSession);
}
