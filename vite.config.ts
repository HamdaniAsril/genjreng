import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, configDefaults } from 'vitest/config';
import type { Plugin } from 'vite';

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

/** Menulis dist/precache.json: daftar semua berkas hasil build + versi dari isinya, dibaca sw.js. */
function precacheManifest(): Plugin {
  let outDir = 'dist';
  return {
    name: 'genjreng-precache',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle: {
      order: 'post',
      handler() {
        const files = listFiles(outDir)
          .map((f) => relative(outDir, f).split(sep).join('/'))
          .filter((f) => f !== 'sw.js' && f !== 'precache.json')
          .sort();
        const hash = createHash('sha256');
        for (const f of files) {
          hash.update(f);
          hash.update('\0');
          hash.update(readFileSync(join(outDir, f)));
          hash.update('\0');
        }
        const version = hash.digest('hex').slice(0, 12);
        const swPath = join(outDir, 'sw.js');
        const sw = readFileSync(swPath, 'utf8');
        if (!sw.includes('__VERSION__')) throw new Error('sw.js tidak memuat placeholder __VERSION__');
        writeFileSync(swPath, sw.replaceAll('__VERSION__', version));
        writeFileSync(join(outDir, 'precache.json'), JSON.stringify({ version, files }));
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [precacheManifest()],
  // Three.js sendiri ±640 kB (±160 kB gzip) dan hanya dimuat di layar yang menampilkan gitar 3D.
  build: { chunkSizeWarningLimit: 700 },
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'tests/build/**'],
  },
});
