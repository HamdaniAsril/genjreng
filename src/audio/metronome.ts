import type { AudioEngine } from './engine';

/** Satu tik metronom. Diam saat mikrofon aktif (tik akan masuk ke mikrofon). */
export function scheduleTick(engine: AudioEngine, when: number, accent: boolean): void {
  if (engine.micActive) return;
  void engine.ensureRunning();
  const ctx = engine.ctx;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = accent ? 1760 : 1320;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(accent ? 0.5 : 0.35, when + 0.002);
  g.gain.linearRampToValueAtTime(0, when + 0.05);
  osc.connect(g);
  g.connect(engine.output);
  osc.start(when);
  osc.stop(when + 0.06);
  engine.noteSound();
}
