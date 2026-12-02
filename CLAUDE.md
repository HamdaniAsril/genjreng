# Genjreng: Your First Strum

Nama aplikasi: **Genjreng**, tagline "Your First Strum".

Web app di HP untuk pemula total. Versi pertama berisi tiga fitur: setem gitar lewat mikrofon, belajar chord (posisi jari tiap kunci di gitar 3D), dan belajar genjrengan dengan metronom. Lagu, termasuk tempel chord, ditunda ke versi berikutnya.

Dokumen desain: [docs/superpowers/specs/2026-11-29-genjreng-design.md](docs/superpowers/specs/2026-11-29-genjreng-design.md)

## Status (2026-11-30)

- Versi pertama **sudah dibangun** lewat rencana 17 tugas ([docs/superpowers/plans/2026-11-30-genjreng-v1.md](docs/superpowers/plans/2026-11-30-genjreng-v1.md)), dengan eksekusi subagent-driven. Setiap tugas ditinjau, lalu ada tinjauan akhir seluruh cabang.
- Situs: https://hamdaniasril.github.io/genjreng/ (GitHub Pages, repo publik `genjreng`). Push ke `main` menjalankan tes, build, tes build, lalu pasang.
- Isi versi pertama: setem gitar (mic dan telinga), belajar chord (pengantar sebagai popup di grid, 24 kunci A–G# mayor dan minor termasuk kres dalam grid urut abjad bergambar posisi jari, tiap kunci di gitar 3D atau diagram 2D; [Dengarkan] [Cek genjreng] berdampingan, mic mengenali kunci yang digenjreng di antara 24 kunci dan menandai sudah bisa otomatis saat cocok; kotak "Saya sudah bisa" dan cek per senar dihapus 2026-12-02), belajar genjrengan (langsung layar gitar: pilih pola bernama dan satu kunci dari 24 kunci, metronom; ganti kunci saat berjalan tanpa hitung mundur; tab Pindah kunci/rangkaian G–D–Em–C dihapus atas permintaan user 2026-12-02), Pengaturan, Tentang, dan mode tanpa internet.
- Sudah dicoba user di iPhone (Safari, 2026-12-02): setem lewat mikrofon, cek genjreng di halaman kunci (kunci terdeteksi), lonceng dan animasi "pas"; layar Belajar Genjreng versi 706b80a (jalur tangan, tempo + tombol ▶, ganti kunci saat berjalan tanpa hitung mundur); versi 8aa4ac0 (gitar 3D diam, sinar senar saat dipetik). Arc mobile sempat gagal dengan InvalidStateError; setelah perbaikan cadangan (sesi audio auto) belum dicoba lagi.
- Masih menunggu penilaian user di iPhone:
  - suara rekaman dan metronom;
  - tampilan gitar 3D: orientasi kepala gitar di kiri dan senar 6 di atas, ukuran bulatan, bingkai leher sampai sekitar fret 3½;
  - setem dan cek kunci dengan gitar sungguhan, termasuk saat ada orang bicara;
  - layar latihan dan wake lock;
  - mode pesawat setelah situs dibuka dua kali.
- Keputusan user 2026-11-30:
  - Layar utama hanya tiga menu (Setem Gitar, Belajar Chord, Belajar Genjreng) tanpa rincian isi. Di atas menu ada gitar yang bisa langsung digenjreng (kunci Em, rekaman nilon) dengan ajakan turun lalu naik (usulan, menunggu penilaian user di iPhone). `#/genjreng` langsung membuka layar gitar (keputusan user 2026-12-01): pilihan pola Ketukan Turun (D-D-D-D), Turun-Naik (DU-DU-DU-DU), Pola Pop (D-DU-UDU = D-D-U-U-D-U), Pola Folk (D-DU-D-DU), Pola Waltz (D-DU-DU, 3 ketukan); nama dan pola tambahan masih usulan. Pola terakhir diingat. Alamat lama `#/genjreng/pola/…`, `/pindah`, `/rangkaian` diarahkan ke sana. Tautan Tentang ada di Pengaturan.
  - Layar setem mengikuti referensi kedua dari user (gaya sendiri, tema putih-oranye): kepala halaman (ikon kembali, judul rata kiri dengan pilihan jenis setem tipis tepat di bawahnya, sakelar Auto di kanan), panggung setem (grid, ♭/♯, gelembung selisih yang jadi ✓ tosca saat pas, jejak nada mengalir turun, lingkaran nada target), lalu kepala gitar 3D sampai tepi bawah dengan tombol nada bulat (cincin tosca = sudah pas). Auto = senar dikenali dari nadanya; ketuk huruf = mode manual + bunyikan nada (mic dijeda).
  - Tema seluruh app: putih bersih dengan aksen oranye (#e8590c); tanda "pas" tosca (#0d9488, "sementara" kata user 2026-11-30).
  - Semua nilai desain lewat token: `src/design/tokens.ts` → `npm run tokens` → `src/app/tokens.css`. Aturan dan peran warna: [docs/design/aturan-desain.md](docs/design/aturan-desain.md). Tes melarang warna/ukuran mentah di luar token.
- Keputusan user 2026-12-01: Belajar Chord menampilkan semua kunci dasar dalam grid bergambar pola jari, **urut abjad** (A, Am, A#, A#m, B, Bm, C, …, G#, G#m; kunci kres ditambahkan 2026-12-02 atas permintaan user) supaya mudah dicari; panah ← → di pelajaran juga urut abjad. Tidak ada tanda "kunci berikutnya" (garis oranye dihapus atas permintaan user 2026-12-02); pengantar = popup yang selesai/ditutup tetap di halaman grid. Bentuk kunci = versi termudah di fret 1–4 (usulan, belum dinilai user): F, Fm, Gm, F#, F#m, D#, D#m, G#, G#m versi 4 senar; Cm (x3101x) dan C#m (x42120) tanpa barre; C# bentuk C digeser (x43121); A#, A#m barre fret 1; B, Bm barre fret 2. Gitar 3D membingkai sampai fret 4½ hanya untuk kunci yang sampai fret 4. Alamat pelajaran meng-encode # (`#/chord/A%23`).
- Keputusan user 2026-12-03: semua tampilan gitar 3D diam (tidak bisa diputar dengan jari, tombol "Kembali ke awal" dihapus); geser jari di atas gitar menggulir halaman. Gitar layar utama tetap bisa digenjreng. Senar yang dipetik menyala oranye sepanjang senar.
- Definisi berhasil dan pengantar masih usulan. User menilainya setelah mencoba.
- Rute uji (tidak ditautkan): `#/uji-suara` dan `#/uji-gitar`.
- Lisensi kode belum dipilih.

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
