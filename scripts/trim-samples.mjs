// Memangkas rekaman nilon asli (aset/nilon-asli) ke public/audio/nilon dan menulis src/audio/sampleTable.ts.
// Aman dijalankan ulang: berkas keluaran ditimpa.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const inDir = join(root, 'aset/nilon-asli');
const outDir = join(root, 'public/audio/nilon');
const tablePath = join(root, 'src/audio/sampleTable.ts');
const FFMPEG = process.env.FFMPEG ?? (statSync('/opt/homebrew/bin/ffmpeg', { throwIfNoEntry: false }) ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');
const FADE = 0.12;

const maxDur = (midi) => (midi < 52 ? 3.5 : midi < 64 ? 2.5 : 1.8);
const entries = JSON.parse(readFileSync(join(inDir, 'hasil-ukur.json'), 'utf8'))
  .filter((e) => e.midi >= 40)
  .sort((a, b) => a.measuredHz - b.measuredHz);

mkdirSync(outDir, { recursive: true });
const rows = [];
let total = 0;
for (const e of entries) {
  const name = e.note.replace('#', 's') + '.mp3';
  const dur = Math.min(maxDur(e.midi), e.durS);
  const fadeStart = Math.max(0, dur - FADE);
  execFileSync(FFMPEG, [
    '-y', '-loglevel', 'error', '-i', join(inDir, e.file),
    '-t', String(dur), '-af', `afade=t=out:st=${fadeStart.toFixed(3)}:d=${FADE}`,
    '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', join(outDir, name),
  ]);
  total += statSync(join(outDir, name)).size;
  rows.push({ file: name, hz: e.measuredHz, midi: e.midi });
}

const body = rows.map((r) => `  { file: '${r.file}', hz: ${r.hz}, midi: ${r.midi} },`).join('\n');
writeFileSync(tablePath, `// Dibuat oleh scripts/trim-samples.mjs. Jangan diubah tangan.
export interface SampleInfo { file: string; hz: number; midi: number }

export const SAMPLE_TABLE: readonly SampleInfo[] = [
${body}
];
`);
console.log(`${rows.length} berkas, total ${total} byte (${(total / 1e6).toFixed(2)} MB)`);
