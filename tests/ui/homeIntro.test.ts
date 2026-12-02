import { INTRO_MS, PHASE, SMOOTH, crossTimes, introZoom, smoothCount, zoomedPoint } from '../../src/ui/homeIntro';

describe('pembukaan layar utama', () => {
  it('lamanya 1–2 detik', () => {
    expect(INTRO_MS).toBeGreaterThanOrEqual(1000);
    expect(INTRO_MS).toBeLessThanOrEqual(2000);
  });

  it('babak berurutan dan semuanya selesai sebelum pembukaan berakhir', () => {
    expect(PHASE.guitarIn[0]).toBeLessThan(PHASE.guitarIn[1]);
    expect(PHASE.guitarIn[1]).toBeLessThanOrEqual(PHASE.strum[0]);
    expect(PHASE.strum[0]).toBeLessThan(PHASE.ripple);
    expect(PHASE.ripple).toBeLessThan(PHASE.zoomOut[0] + 0.1);
    expect(PHASE.strum[1]).toBeLessThanOrEqual(PHASE.zoomOut[0]);
    expect(PHASE.zoomOut[1]).toBeLessThanOrEqual(1);
    expect(PHASE.words[1]).toBeLessThanOrEqual(1);
    const lastRise = PHASE.rise.start + 3 * PHASE.rise.step + PHASE.rise.length; // 3 kartu + Pengaturan
    expect(lastRise).toBeLessThanOrEqual(1);
  });

  it('gitar dari dekat: lubang suara besar di tengah layar, dibatasi wajar', () => {
    const z = introZoom(100, { w: 375, h: 812 });
    expect(z.scale * 100).toBeCloseTo(375 * 0.6);
    expect(z.to.x).toBe(375 / 2);
    expect(z.to.y).toBeGreaterThan(812 * 0.35);
    expect(z.to.y).toBeLessThan(812 * 0.55);
    expect(introZoom(10, { w: 375, h: 812 }).scale).toBe(3.2);
    expect(introZoom(1000, { w: 375, h: 812 }).scale).toBe(1.4);
  });

  it('titik di gitar ikut membesar di sekitar lubang suara', () => {
    const z = { scale: 2, to: { x: 200, y: 300 } };
    expect(zoomedPoint({ x: 100, y: 120 }, { x: 100, y: 120 }, z)).toEqual({ x: 200, y: 300 });
    expect(zoomedPoint({ x: 110, y: 100 }, { x: 100, y: 120 }, z)).toEqual({ x: 220, y: 260 });
  });

  it('senar bergetar berurutan saat pick lewat, ke kanan maupun ke kiri (kidal)', () => {
    expect(crossTimes([10, 20, 30], 0, 40, 100, 400)).toEqual([200, 300, 400]);
    expect(crossTimes([30, 20, 10], 40, 0, 100, 400)).toEqual([200, 300, 400]);
    expect(crossTimes([-10, 50], 0, 40, 100, 400)).toEqual([100, 500]);
  });
});

describe('pembukaan menunggu layar tergambar lancar', () => {
  it('menghitung gambar lancar berturut-turut, mulai ulang saat ada gambar lambat', () => {
    let c = 0;
    for (const dt of [16, 17, 400, 16, 16]) c = smoothCount(c, dt);
    expect(c).toBe(2);
    expect(smoothCount(c, 16)).toBe(SMOOTH.frames);
  });

  it('tidak menunggu selamanya', () => {
    expect(SMOOTH.maxWaitMs).toBeLessThanOrEqual(3000);
  });
});
