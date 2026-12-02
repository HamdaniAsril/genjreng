#!/bin/sh
# Membuat ikon aplikasi (PNG) dari logo: simbol pick bergaya gitar lucu (src/ui/logo.ts, appIconSvg).
#   1. docs/brand/genjreng-ikon.svg diperbarui dari kode (tes logo dengan UPDATE_ICON=1);
#   2. SVG itu dijadikan PNG 180 (iPhone), 192, dan 512 (Android/PWA) dengan rsvg-convert (librsvg, Homebrew).
# Dijalankan manual: npm run icons
set -e
cd "$(dirname "$0")/.."
UPDATE_ICON=1 npx vitest run tests/ui/logo.test.ts > /dev/null
for pair in 180:apple-touch-icon 192:icon-192 512:icon-512; do
  size=${pair%%:*}
  name=${pair#*:}
  rsvg-convert -w "$size" -h "$size" docs/brand/genjreng-ikon.svg -o "public/icons/$name.png"
  echo "wrote public/icons/$name.png"
done
