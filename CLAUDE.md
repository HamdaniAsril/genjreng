# Genjreng: Your First Strum

Nama aplikasi: **Genjreng**, tagline "Your First Strum".

Web app di HP untuk pemula total. Versi pertama berisi tiga fitur: setem gitar lewat mikrofon, belajar chord (posisi jari tiap kunci di gambar gitar), dan belajar genjrengan dengan metronom. Lagu, termasuk tempel chord, ditunda ke versi berikutnya.

Dokumen desain: [docs/superpowers/specs/2026-11-29-genjreng-design.md](docs/superpowers/specs/2026-11-29-genjreng-design.md)

## Status (2026-11-30)

- Versi pertama **sudah dibangun** lewat rencana 17 tugas ([docs/superpowers/plans/2026-11-30-genjreng-v1.md](docs/superpowers/plans/2026-11-30-genjreng-v1.md)), dengan eksekusi subagent-driven. Setiap tugas ditinjau, lalu ada tinjauan akhir seluruh cabang.
- Situs: https://hamdaniasril.github.io/genjreng/ (GitHub Pages, repo publik `genjreng`). Push ke `main` menjalankan tes, build, tes build, lalu pasang.
- Isi versi pertama: setem gitar (mic dan telinga), belajar chord (pengantar sebagai popup di grid, 72 kunci (A–G# × mayor, minor, 7, m7, sus2, sus4) di Buku Chord bergambar posisi jari, tiap kunci di gitar lucu 2D; tombol putar bulat di pojok leher untuk mendengarkan; Cek genjreng (mikrofon) dihapus atas permintaan user 2026-12-03), belajar genjrengan (langsung layar gitar: pilih pola bernama dan kombinasi kunci (sejak 2026-12-03; sebelumnya satu kunci dari 24 kunci), metronom; ganti kunci saat berjalan tanpa hitung mundur; tab Pindah kunci/rangkaian G–D–Em–C dihapus atas permintaan user 2026-12-02), Pengaturan, Tentang, dan mode tanpa internet.
- Sudah dicoba user di iPhone (Safari, 2026-12-02): setem lewat mikrofon, cek genjreng di halaman kunci (kunci terdeteksi), lonceng dan animasi "pas"; layar Belajar Genjreng versi 706b80a (jalur tangan, tempo + tombol ▶, ganti kunci saat berjalan tanpa hitung mundur); versi 8aa4ac0 (gitar 3D diam, sinar senar saat dipetik). Arc mobile sempat gagal dengan InvalidStateError; setelah perbaikan cadangan (sesi audio auto) belum dicoba lagi.
- **Revamp seluruh app 2026-12-03** (permintaan user: "all out, lakukan semaumu, nanti aku periksa sendiri di akhir"; belum di-commit, menunggu pemeriksaan user). Rencana dan daftar langkah: [docs/design/revamp-2026-12-03.md](docs/design/revamp-2026-12-03.md); aturan baru: [docs/design/aturan-desain.md](docs/design/aturan-desain.md). Ringkasnya: krem hangat bertekstur, tinta ungu gelap, keluarga ungu–jingga–emas (Setem ungu, Chord jingga, Genjreng emas), hijau = pas, huruf membulat `ui-rounded`, warna per jari; gitar 3D + Three.js + model dihapus, diganti **gitar lucu 2D buatan kode** (`src/guitar/cuteGuitar.ts`, `cuteView.ts`; kepala disetujui user; wajah dan animasi bernyanyi dihapus atas permintaan user; papan fret ungu tua (lebih gelap dari kepala) supaya titik jari kontras; titik jari tanpa angka, legenda = tangan hasil tracing referensi user); kenop penyetem = tombol nada di setem; ikon app = pick berwajah; Pengaturan tanpa pilihan 3D/2D.
- Masih menunggu penilaian user di iPhone:
  - suara rekaman dan metronom;
  - seluruh tampilan revamp (gitar lucu 2D di layar utama, setem, halaman kunci, genjreng; warna; huruf membulat);
  - setem dan cek kunci dengan gitar sungguhan, termasuk saat ada orang bicara;
  - layar latihan dan wake lock;
  - mode pesawat setelah situs dibuka dua kali.
- Keputusan user 2026-11-30:
  - Layar utama hanya tiga menu (Setem Gitar, Belajar Chord, Belajar Genjreng) tanpa rincian isi. Di atas menu ada gitar yang bisa langsung digenjreng (kunci Em, rekaman nilon) dengan ajakan turun lalu naik (usulan, menunggu penilaian user di iPhone). `#/genjreng` langsung membuka layar gitar (keputusan user 2026-12-01): pilihan pola Ketukan Turun (D-D-D-D), Turun-Naik (DU-DU-DU-DU), Pola Pop (D-DU-UDU = D-D-U-U-D-U), Pola Folk (D-DU-D-DU), Pola Waltz (D-DU-DU, 3 ketukan); nama dan pola tambahan masih usulan. Pola terakhir diingat. Alamat lama `#/genjreng/pola/…`, `/pindah`, `/rangkaian` diarahkan ke sana. Tautan Tentang ada di Pengaturan.
  - Layar setem mengikuti referensi kedua dari user (gaya sendiri, tema putih-oranye): kepala halaman (ikon kembali, judul rata kiri dengan pilihan jenis setem tipis tepat di bawahnya, sakelar Auto di kanan), panggung setem (grid, ♭/♯, gelembung selisih yang jadi ✓ tosca saat pas, jejak nada mengalir turun, lingkaran nada target), lalu kepala gitar 3D sampai tepi bawah dengan tombol nada bulat (cincin tosca = sudah pas). Auto = senar dikenali dari nadanya; ketuk huruf = mode manual + bunyikan nada (mic dijeda).
  - Tema seluruh app (diganti 2026-12-03 atas permintaan user "terang tapi full color, tidak jreng tidak pastel", dari referensi di folder `referensi/`): krem hangat + ungu–jingga–emas, "pas" hijau daun (#2e9b62). Tema lama putih-oranye-tosca tidak dipakai lagi.
  - Semua nilai desain lewat token: `src/design/tokens.ts` → `npm run tokens` → `src/app/tokens.css`. Aturan dan peran warna: [docs/design/aturan-desain.md](docs/design/aturan-desain.md). Tes melarang warna/ukuran mentah di luar token.
- Keputusan user 2026-12-01: Belajar Chord menampilkan semua kunci dasar dalam grid bergambar pola jari, **urut abjad** (A, Am, A#, A#m, B, Bm, C, …, G#, G#m; kunci kres ditambahkan 2026-12-02 atas permintaan user) supaya mudah dicari; panah ← → di pelajaran juga urut abjad. Tidak ada tanda "kunci berikutnya" (garis oranye dihapus atas permintaan user 2026-12-02); pengantar = popup yang selesai/ditutup tetap di halaman grid. Bentuk kunci = versi termudah di fret 1–4 (usulan, belum dinilai user): F, Fm, Gm, F#, F#m, D#, D#m, G#, G#m versi 4 senar; Cm (x3101x) dan C#m (x42120) tanpa barre; C# bentuk C digeser (x43121); A#, A#m barre fret 1; B, Bm barre fret 2. Tampilan leher membingkai sampai fret 4½ hanya untuk kunci yang sampai fret 4. Alamat pelajaran meng-encode # (`#/chord/A%23`).
- Keputusan user 2026-12-03: menu Belajar Chord langsung membuka halaman kunci (kunci terakhir, pertama kali Em); grid semua kunci pindah ke halaman sendiri **Buku Chord** (`#/buku-chord`), dibuka lewat tautan "Buku Chord ›" di bawah judul halaman kunci. Halaman kunci berjudul tetap "Belajar Chord" dengan dua slider: nada dasar (A–G#) dan variasi (mayor, minor, 7, m7, sus2, sus4 — 72 kunci, semua di fret 1–4; bentuk variasi baru masih usulan, belum dinilai user); panah ← → dihapus. Halaman Belajar Chord dibuat satu layar tanpa gulir: satu pil membungkus kedua pilihan slider, bunyi klik slider, angka fret di atas papan, tombol putar di pojok kanan bawah leher, legenda selalu di dasar layar. Belajar Genjreng tetap memakai 24 kunci dasar. Mikrofon: kunci yang nadanya sama persis (mis. Asus2 = Esus4) dianggap cocok dengan kunci yang sedang dipelajari.
- Permintaan user 2026-12-03: Belajar Genjreng disusun ulang **tanpa gulir** ("aku bebaskan kamu mendesain, all out"; usulan, menunggu penilaian user): atas dilihat, bawah disentuh. Gitar badan selebar layar, lubang suara di tengah, dengan contekan kunci (kartu kecil berselotip, angka fret 1–4) di pojok; kartu pola yang bisa digeser tanpa ujung dan mengintip di kiri-kanan (tiap kartu membawa jalur tangannya sendiri; menggantikan pilihan pola di bawah judul); slider 24 kunci (menggantikan grid tombol); tempo + Mulai di dasar layar. Ganti pola saat berjalan tanpa hitung mundur (pola baru mulai di ketukan berikutnya; hitung mundur hanya saat Mulai). Kedipan layar tiap ketukan dihapus (user bertanya; ketukan sudah terlihat dari bola jalur tangan dan senar). Kartu Buku Chord dan contekan sama-sama berangka fret 1–4. Slider kunci di Belajar Genjreng diganti **kartu kombinasi kunci** (pilihan user: siap pakai yang bisa diubah): kartu geser tanpa ujung berisi kunci berurutan (satu birama per kunci; Em–Am, G–C–D, G–D–Em–C, C–G–Am–F, Am–F–C–G, Am–Dm–E, D–A–Bm–G; daftar masih usulan), ketuk kunci di kartu terpilih = lembar pilih kunci; isi kartu diingat. Gitar Belajar Genjreng bisa digenjreng manual dan dipetik satu per satu (sama seperti leher Belajar Chord; bagian bersama `src/ui/guitarTouch.ts`).
- Keputusan user 2026-12-03: gitar tidak bisa diputar (lalu 3D dihapus sama sekali: tidak butuh 3D, cukup gitar 2D buatan kode yang presisi; gambar hasil generate hanya untuk hiasan, bukan untuk posisi jari). Geser jari di atas gitar menggulir halaman. Gitar layar utama tetap bisa digenjreng. Senar yang dipetik menyala jingga sepanjang senar.
- Definisi berhasil dan pengantar masih usulan. User menilainya setelah mencoba.
- Rute uji (tidak ditautkan): `#/uji-suara` dan `#/uji-gitar`.
- Lisensi kode belum dipilih.

## Cara kerja

- Selalu jawab dalam bahasa Indonesia.
- Pemilik proyek tidak ingin memutuskan detail teknis. Kalau ia bilang "belum tau", beri usulan konkret beserta alasannya, jangan hanya bertanya balik.
- Interaksi aplikasi harus sederhana dan toleran.
- Setiap unduhan aset atau library baru butuh izin eksplisit. Sudah diizinkan: Vite, TypeScript, dan Vitest (Three.js dihapus 2026-12-03).
- Hosting: GitHub Pages dari repo publik.

## Aturan proyek

- Jangan mengambil data otomatis (scraping) dari Ultimate Guitar atau situs chord lain. Chord masuk lewat salin-tempel oleh pemakai dan disimpan di HP pemakai saja.
- Tidak ada lagu bawaan di versi pertama (keputusan user 2026-11-30).
- Masukan dari mikrofon bersifat info, bukan nilai. Kalau tidak yakin, aplikasi diam saja daripada menyalahkan pemakai.
