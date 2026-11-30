# Model gitar 3D

Dipilih user pada 2026-11-30 (bagian 8 dan 11.4 dokumen desain).

- **Model:** "DD Acoustic Guitar" oleh piscopancer.
- **Halaman:** https://sketchfab.com/3d-models/dd-acoustic-guitar-4eeb8f55c0de4521af948a343094baa4
- **Lisensi:** Creative Commons Attribution. Boleh dipakai di aplikasi umum dan di repo publik, asalkan nama pembuatnya dicantumkan.
- **Wajib di halaman "Tentang":** "Model gitar 3D 'DD Acoustic Guitar' oleh piscopancer (Sketchfab), lisensi Creative Commons Attribution."
- **Ukuran:** sekitar 6.300 segitiga, tanpa tekstur, dan file GLB sekitar 0,5 MB.
- **File:** diunduh sendiri oleh user dari Sketchfab, karena unduhan di sana perlu login. Simpan di folder ini sebagai file `.glb` aslinya.

Yang perlu diperiksa setelah file diunduh:
- Letak nut, saddle, dan tiap fret bisa diukur dari geometrinya.
- Senar bawaan model bisa disembunyikan, supaya diganti senar buatan kode.

## Hasil pemeriksaan (Tugas 9, 2026-11-30)

- **File asli:** `DD Acoustic Guitar.glb` (458.604 byte), tanpa gambar dan tanpa tekstur. Salinan untuk aplikasi: `public/models/gitar.glb`.
- Tabel kotak pembatas tiap mesh ada di `inspect.json`, dibuat oleh `node scripts/inspect-glb.mjs`.
- Metadata di dalam file menyebut pembuatnya "Igor Bistritski (https://sketchfab.com/discodancer)", lisensi CC-BY-4.0, dengan link halaman model yang sama di atas.
- Senar 6, 5, 4, 3 adalah mesh tersendiri. Senar 2 dan 1 menyatu dengan fret dan bagian logam lain, tetapi bisa dipisahkan lewat rentang verteksnya. Rinciannya di `src/guitar/calibration.ts`.
