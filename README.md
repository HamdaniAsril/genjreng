# Genjreng

*Your First Strum.* Web app di HP untuk pemula gitar total. Isinya tiga hal: setem gitar lewat mikrofon, belajar chord (posisi jari tiap kunci di gitar 3D), dan belajar genjrengan dengan metronom. Tanpa akun, tanpa pelacakan, dan bisa dipakai tanpa internet setelah dibuka sekali.

## Menjalankan

```
npm install
npm run dev          # server lokal (bisa dibuka dari HP di jaringan yang sama)
npm test             # tes unit
npm run test:build   # build lalu periksa daftar precache hasil build
npm run build        # hasil di dist/
```

Pemasangan ke GitHub Pages berjalan otomatis lewat GitHub Actions (`.github/workflows/deploy.yml`): tes, build, lalu deploy setiap kode masuk ke cabang `main`.

## Struktur

- `src/app/`: router, penyimpanan lokal, gaya, kerangka aplikasi.
- `src/audio/`: mesin audio, suara gitar (rekaman nilon + cadangan sintetis), metronom.
- `src/mic/`: input mikrofon, deteksi nada (YIN), pengecek kunci.
- `src/guitar/`: gitar 3D (Three.js), diagram 2D cadangan, geometri dan kalibrasi.
- `src/lesson/`, `src/music/`: pola genjrengan, latihan, teori dan data kunci.
- `src/screens/`: satu berkas per layar. Semua teks layar ada di `src/copy.ts`.
- `public/`: model gitar, rekaman, ikon, manifest, dan service worker.
- `docs/`: dokumen desain dan rencana pembangunan.

## Kredit

- Rekaman gitar nilon oleh [quartertone (Freesound)](https://freesound.org/people/quartertone/packs/11573/), lisensi [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- Model gitar 3D 'DD Acoustic Guitar' oleh piscopancer ([Sketchfab](https://sketchfab.com/3d-models/dd-acoustic-guitar-4eeb8f55c0de4521af948a343094baa4)), lisensi [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

Kredit yang sama tampil di halaman Tentang di dalam aplikasi.

## Lisensi

Lisensi kode belum dipilih. Kedua aset di atas tetap memakai lisensi aslinya (CC BY 4.0).
