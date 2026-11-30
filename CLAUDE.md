# Genjreng: Your First Strum

Nama aplikasi: **Genjreng**, tagline "Your First Strum".

Web app di HP untuk pemula total. Versi pertama berisi tiga fitur: setem gitar lewat mikrofon, belajar chord (posisi jari tiap kunci di gitar 3D), dan belajar genjrengan dengan metronom. Lagu, termasuk tempel chord, ditunda ke versi berikutnya.

Dokumen desain: [docs/superpowers/specs/2026-11-29-genjreng-design.md](docs/superpowers/specs/2026-11-29-genjreng-design.md)

## Status (2026-11-30)

- Desain **DISETUJUI** user pada 2026-11-30. Belum ada kode.
- Pendekatan teknis sudah dipilih: A, web app.
- Suara gitar sudah diputuskan: rekaman nilon asli (bagian 11 dokumen desain).
- 2026-11-30: user menetapkan isi versi pertama: hanya setem gitar, belajar chord, dan belajar genjrengan. Lagu bawaan, Lagu Pilihanku (tempel chord), dan fitur mencari chord dihapus. Aturan anti-scraping tetap berlaku untuk versi berikutnya.
- Definisi berhasil yang baru (bagian 3), layar utama, dan langkah terakhir "rangkaian G–D–Em–C" masih usulan Claude. User ragu, tapi memilih membuatnya dulu dan menilainya setelah dicoba.
- Rekaman nilon dan hasil ukurnya disimpan di `aset/nilon-asli/`, dan halaman tes bunyi di `docs/spike/` (rujukan, bukan kode produk).
- Langkah berikutnya, berurutan:
  1. Baca dokumen desain. Brainstorming (skill `superpowers:brainstorming`) sudah melewati tahap pendekatan teknis dan isi versi pertama.
  2. Pemeriksaan builder selesai, dan user sudah menanggapi daftar keputusan Claude (2026-11-30, bagian 10 dokumen desain). Gitar 3D sekarang memakai aset siap pakai, dan hosting di GitHub Pages dengan repo publik.
  3. Model gitar 3D sudah dipilih: DD Acoustic Guitar oleh piscopancer (bagian 11.4). User mengunduh sendiri file .glb-nya dari Sketchfab. Ambil dari folder Downloads ke `aset/gitar-3d/` setelah user bilang sudah.
  4. Dokumen sudah disetujui. Rencana pembangunan sudah ditulis (2026-11-30): [docs/superpowers/plans/2026-11-30-genjreng-v1.md](docs/superpowers/plans/2026-11-30-genjreng-v1.md), berisi 17 tugas. Tunggu tinjauan user dan pilihan cara eksekusi: subagent-driven (disarankan) atau native.
  5. Folder ini belum menjadi repo git. Langkah 1 Tugas 1 adalah meminta izin user sekali untuk git init, commit, membuat repo publik, push, dan menyalakan Pages. Tugas 9 butuh file GLB yang diunduh sendiri oleh user.

## Cara kerja

- Selalu jawab dalam bahasa Indonesia.
- Pemilik proyek tidak ingin memutuskan detail teknis. Kalau ia bilang "belum tau", beri usulan konkret beserta alasannya, jangan hanya bertanya balik.
- Interaksi aplikasi harus sederhana dan toleran.
- Setiap unduhan aset atau library baru butuh izin eksplisit. Sudah diizinkan: Vite, TypeScript, Three.js (+@types/three), dan Vitest.
- Hosting: GitHub Pages dari repo publik.

## Aturan proyek

- Jangan mengambil data otomatis (scraping) dari Ultimate Guitar atau situs chord lain. Chord masuk lewat salin-tempel oleh pemakai dan disimpan di HP pemakai saja.
- Tidak ada lagu bawaan di versi pertama (keputusan user 2026-11-30).
- Masukan dari mikrofon bersifat info, bukan nilai. Kalau tidak yakin, aplikasi diam saja daripada menyalahkan pemakai.
