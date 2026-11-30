import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  // Three.js sendiri ±640 kB (±160 kB gzip) dan hanya dimuat di layar yang menampilkan gitar 3D.
  build: { chunkSizeWarningLimit: 700 },
  test: { environment: 'node', globals: true, include: ['tests/**/*.test.ts'] },
});
