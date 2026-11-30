import type { AudioEngine } from './engine';

// Bunyi penanda "pas" di layar setem: dua nada lonceng pendek yang naik (E6 lalu B6), lembut dan cepat hilang.
// Sengaja tidak lewat GuitarVoice: bunyi ini boleh terdengar walau mikrofon sedang mendengarkan. Selama ±1 detik
// setelah pas, bacaan mikrofon memang diabaikan (jeda pindah senar), jadi lonceng ini tidak terbaca sebagai senar.

export const CHIME_NOTES_HZ = [1318.51, 1975.53] as const;
export const CHIME_GAP_S = 0.11;
const PEAK = 0.22;
const ATTACK_S = 0.008;
const DECAY_TC_S = 0.12;
export const CHIME_LENGTH_S = 0.9;

/** Membunyikan lonceng "pas". Diam saja kalau audio belum dibuka (tanpa ketukan, iOS menolak bunyi). */
export function playTunedChime(engine: AudioEngine): void {
  if (!engine.running) return;
  const ctx = engine.ctx;
  const t0 = ctx.currentTime + 0.02;
  CHIME_NOTES_HZ.forEach((hz, k) => {
    const t = t0 + k * CHIME_GAP_S;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(PEAK, t + ATTACK_S);
    gain.gain.setTargetAtTime(0, t + ATTACK_S, DECAY_TC_S);
    osc.connect(gain);
    gain.connect(engine.output);
    osc.start(t);
    osc.stop(t + CHIME_LENGTH_S);
  });
  engine.noteSound();
}
