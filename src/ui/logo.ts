import { color, cute, font } from '../design/tokens';

// Simbol logo Genjreng: pick gitar, digambar dengan gaya yang sama dengan gitar lucu (src/guitar/cuteGuitar.ts) —
// tanah liat lembut: badan madu bergradasi (terang di kiri atas, lebih gelap di tepi), ketebalan di sisi bawah, tepi
// krem, kilau putih kecil, butiran halus. Di tengahnya cincin rosette ungu bertitik emas dari lubang suara gitar, dengan
// bintang emas (lambang di kepala gitar). Tanpa wajah. Dipakai bersama tulisan "Genjreng" di layar utama.
// Kotak 100 × 100 satuan.

/** Pick: segitiga membulat, ujung ke bawah. */
const PICK = 'M50 7C76 7 90 21 90 38C90 58 72 80 58 93C53 97.5 47 97.5 42 93C28 80 10 58 10 38C10 21 24 7 50 7Z';

function star(x: number, y: number, r: number, fill: string): string {
  const k = r * 0.3;
  return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${fill}"/>`;
}

/**
 * Simbol logo sebagai teks SVG (hiasan: nama aplikasi dibaca dari tulisan di sebelahnya). `id` = awalan unik.
 * `fineGrain`: butiran lebih halus dan tipis, untuk gambar besar (ikon aplikasi) supaya tidak tampak seperti pasir.
 */
export function logoMarkSvg(id = 'logo', fineGrain = false): string {
  const grain = fineGrain ? { freq: 4, alpha: '0.35 0 0 0 -0.17' } : { freq: 1.4, alpha: '0.6 0 0 0 -0.22' };
  const u = (n: string) => `${id}-${n}`;
  const cx = 50;
  const cy = 41;
  const dots = Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2;
    // Titik emas di tengah pita ungu (antara tepi krem lubang dan tepi luar cincin), seperti rosette gitar.
    return `<circle cx="${(cx + Math.cos(a) * 14.4).toFixed(1)}" cy="${(cy + Math.sin(a) * 14.4).toFixed(1)}" r="1.25" fill="${cute.rosetteDot}"/>`;
  }).join('');
  return `<svg class="logo-mark" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
<radialGradient id="${u('body')}" cx="0.32" cy="0.22" r="0.9"><stop offset="0" stop-color="${cute.bodyLight}"/><stop offset="0.55" stop-color="${cute.body}"/><stop offset="1" stop-color="${cute.bodyEdge}"/></radialGradient>
<radialGradient id="${u('hole')}" cx="0.5" cy="0.62" r="0.6"><stop offset="0" stop-color="${cute.holeInner}"/><stop offset="1" stop-color="${cute.hole}"/></radialGradient>
<filter id="${u('grain')}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${grain.freq}" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.23  0 0 0 0 0.16  0 0 0 0 0.25  ${grain.alpha}" result="speck"/><feComposite in="speck" in2="SourceAlpha" operator="in" result="grain"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="grain"/></feMerge></filter>
<filter id="${u('soft')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
<clipPath id="${u('clip')}"><path d="${PICK}"/></clipPath>
</defs>
<g transform="rotate(-10 50 50)">
<path d="${PICK}" fill="${cute.bodySide}" transform="translate(0 5)"/>
<path d="${PICK}" fill="url(#${u('body')})" filter="url(#${u('grain')})"/>
<g clip-path="url(#${u('clip')})"><path d="${PICK}" fill="none" stroke="${cute.bodyEdge}" stroke-width="10" opacity="0.5" filter="url(#${u('soft')})"/><ellipse cx="33" cy="19" rx="13" ry="5" fill="${cute.bodyLight}" opacity="0.9" filter="url(#${u('soft')})"/></g>
<path d="${PICK}" fill="none" stroke="${cute.binding}" stroke-width="2.6"/>
<circle cx="${cx}" cy="${cy}" r="17" fill="${cute.rosette}"/>
${dots}
<circle cx="${cx}" cy="${cy}" r="11.5" fill="${cute.binding}"/>
<circle cx="${cx}" cy="${cy}" r="10" fill="url(#${u('hole')})"/>
${star(cx, cy, 6.5, cute.marker)}
<ellipse cx="29" cy="20" rx="5" ry="2.2" fill="${cute.sparkle}" opacity="0.7" transform="rotate(-20 29 20)"/>
</g>
</svg>`;
}

/** Isi simbol tanpa pembungkus <svg>, untuk disisipkan di gambar lain (ikon, logo lengkap). */
function markInner(id: string, fineGrain: boolean): string {
  const svg = logoMarkSvg(id, fineGrain);
  return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
}

/**
 * Logo lengkap untuk berkas (docs/brand/genjreng-logo.svg): simbol + "Genjreng" + tagline, untuk latar gelap. Huruf
 * logo: Fraunces (berkasnya ada di src/app/fonts; di luar aplikasi tampil kalau huruf itu terpasang).
 */
export function logoLockupSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="240" viewBox="0 0 430 120">
<svg x="0" y="10" width="100" height="100" viewBox="0 0 100 100">${markInner('genjreng-logo', true)}</svg>
<text x="114" y="66" font-family="${font.logo.replace(/"/g, "'")}" font-size="54" font-weight="900" letter-spacing="-0.8" fill="${color.ink}">Genjreng</text>
<text x="116" y="98" font-family="${font.logo.replace(/"/g, "'")}" font-size="23" font-weight="600" letter-spacing="0.2" fill="${color.goldInk}">Your First Strum</text>
</svg>
`;
}

/** Ukuran ikon aplikasi (satuan gambar) dan simbol di dalamnya. */
const ICON = 512;
const ICON_MARK = 330;

/**
 * Ikon aplikasi (layar utama HP): persegi penuh ungu sangat gelap dengan cahaya lembut di tengah (iPhone dan Android
 * membulatkan sudutnya sendiri), simbol pick di tengah, cukup kecil supaya tetap utuh saat dipotong bulat (Android).
 * Disimpan sebagai docs/brand/genjreng-ikon.svg, lalu dijadikan PNG oleh scripts/make-icons.sh.
 */
export function appIconSvg(): string {
  const inner = markInner('ikon', true);
  const at = (ICON - ICON_MARK) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ICON}" height="${ICON}" viewBox="0 0 ${ICON} ${ICON}">
<defs><radialGradient id="ikon-bg" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stop-color="${color.surface}"/><stop offset="1" stop-color="${color.bg}"/></radialGradient></defs>
<rect width="${ICON}" height="${ICON}" fill="url(#ikon-bg)"/>
<svg x="${at}" y="${at - 8}" width="${ICON_MARK}" height="${ICON_MARK}" viewBox="0 0 100 100">${inner}</svg>
</svg>
`;
}
