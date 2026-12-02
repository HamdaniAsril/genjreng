# Aturan Desain Genjreng

Nuansa: **bersih, putih, dengan aksen oranye**. Satu warna kedua, **tosca**, khusus untuk tanda "pas/berhasil".
Aplikasi dipakai pemula total di HP sambil memegang gitar: semua harus terbaca sekilas dan mudah disentuh.

## 1. Token adalah satu-satunya sumber nilai desain

- Semua nilai desain ditulis **sekali** di [`src/design/tokens.ts`](../../src/design/tokens.ts):
  warna, huruf, ukuran huruf, jarak, sudut, bayangan, durasi, ukuran sentuh, lapisan (z-index).
- CSS memakai variabel dari [`src/app/tokens.css`](../../src/app/tokens.css). File itu **dibuat otomatis**:
  ubah `tokens.ts`, lalu jalankan `npm run tokens`. Jangan menyunting `tokens.css` dengan tangan.
- Nama variabel CSS: `--{kelompok}-{nama}`, misalnya `--color-accent-ink`, `--font-size-lg`, `--space-3`,
  `--radius-md`, `--shadow-lg`, `--duration-base`, `--size-tap`, `--z-toast`.
- Kode kanvas, Three.js, dan SVG **mengimpor** dari `tokens.ts` (`color`, `guitar`, `duration` + `ms()`), tidak menulis warna sendiri.
- Ikon aplikasi (`scripts/make-icons.py`) memakai `color.accent`; ganti aksen = jalankan ulang skrip itu.

Dijaga tes (gagal kalau dilanggar):

| Aturan | Tes |
| --- | --- |
| `tokens.css` sama persis dengan hasil `tokens.ts` | `tests/design/tokens.test.ts` |
| Tidak ada hex/`rgb()`/`hsl()`/`white` di `styles.css` | `tests/app/styles.test.ts` |
| `font-size`, `font`, `border-radius`, `box-shadow`, durasi transisi/animasi hanya dari token | `tests/app/styles.test.ts` |
| Setiap `var()` menunjuk token yang ada (kecuali variabel komponen `--bubble-shift`, `--lbl-size`) | `tests/app/styles.test.ts` |
| Tidak ada warna di file `.ts` selain `tokens.ts` | `tests/app/styles.test.ts` |
| Teks berwarna di atas putih ≥ 4,5:1; teks putih di atas isi oranye/tosca ≥ 3:1 | `tests/design/tokens.test.ts` |
| Warna manifest/bilah status = `--color-bg` | `tests/build/precache.test.ts` |

## 2. Warna menurut peran

Pilih warna dari **artinya**, bukan dari rupanya.

| Token | Nilai | Dipakai untuk | Jangan untuk |
| --- | --- | --- | --- |
| `bg` | putih | latar halaman, isi lingkaran di atas gambar | — |
| `surface` | abu sangat muda | tombol biasa, sel, tombol nada yang belum disetem | latar halaman |
| `ink` / `inkMuted` | hitam arang / abu | teks utama / teks pendukung, ikon | — |
| `line`, `lineStrong`, `grid` | hitam transparan | garis pemisah, grid panggung | teks |
| `accent` | oranye `#e8590c` | **aksi dan "sedang aktif"**: tombol utama, senar yang sedang disetem, garis target, ♭/♯ yang menyala, sakelar nyala, jejak nada yang belum pas | tanda berhasil |
| `accentInk` | oranye tua `#c2410c` | teks/tautan oranye, gelembung selisih (teks putih kecil di atasnya) | isi besar dekoratif |
| `accentSoft` | oranye pucat | latar item "sudah dipelajari" | teks |
| `ok` | **tosca `#0d9488`** | **pas/berhasil**: gelembung ✓, garis dan jejak saat pas, cincin senar yang sudah pas, lingkaran nada saat pas | aksi, peringatan |
| `okInk` | tosca tua `#0f766e` | teks tosca di atas putih ("Senar 6 sudah pas") | isi |
| `problem` | ungu | senar bermasalah di cek chord (garis putus-putus) | pesan biasa |
| `scrim`, `onDark` | hitam transparan / putih | hitung mundur, popup gelap | — |
| `guitar.*` | kayu, senar, pasak | **hanya ilustrasi gitar** (3D dan 2D) | tombol, teks |

Aturan kontras (dicek tes):
- Teks putih di atas `accent` atau `ok`: **hanya teks tebal ≥ 19 px** (tombol utama, huruf nada, ✓). Teks lebih kecil di atas oranye pakai isi `accentInk`.
- Teks oranye atau tosca di atas putih: pakai `accentInk` / `okInk`, bukan `accent` / `ok`.
- Satu layar boleh punya banyak oranye, tapi **tosca hanya muncul untuk "pas"**. Jangan dipakai sebagai hiasan.
- Masukan mikrofon adalah informasi, bukan nilai: tidak ada merah untuk "salah". Oranye = "atur lagi", tosca = "pas".

## 3. Huruf

- Satu keluarga huruf: `font.sans` (huruf sistem HP). `font.music` hanya untuk ♭ dan ♯.
- Skala ukuran (1rem = 16 px): `xs` 12 · `sm` 14 · `base` 16 · `md` 18 · `lg` 20 · `xl` 22 · `2xl` 24 · `3xl` 32 · `4xl` 48 · `display` (angka hitung mundur).
- Ketebalan: `light` (pilihan setem), `regular`, `semibold` (petunjuk, huruf nada), `bold` (tombol utama, angka penting).
- Teks isian (`<select>`, `<input>`) minimal `base` (16 px) supaya iPhone tidak memperbesar halaman.
- Judul halaman bertombol kembali: `md`, rata kiri di samping tombol, pilihan/subjudul tepat di bawahnya dengan `sm light`.

## 4. Jarak, sudut, ukuran

- Jarak memakai skala 4 px: `space-1` 4 · `2` 8 · `3` 12 · `4` 16 · `5` 24 · `6` 32. Tepi halaman = `space-4`; atas/bawah ikut area aman iPhone (`--pad-top`, `--pad-bottom`).
- Ukuran khusus komponen (misalnya lingkaran 52 px, gelembung 52 px) boleh ditulis langsung, tapi dicatat di komentar dekat aturannya.
- Sudut: `radius-sm` 8 (elemen kecil, fokus), `radius-md` 12 (tombol, kartu, popup), `radius-pill` (sakelar, gelembung), `radius-round` (lingkaran).
- **Bidang sentuh minimal `size-tap` (48 px)**. Pengecualian hanya kalau ruang memaksa (tombol nada di HP 320 px), dan harus tetap ≥ 36 px.

## 5. Bayangan dan lapisan

- Desain datar. Bayangan hanya untuk benda yang **mengambang**: `shadow-lg` (popup, banner), `shadow-md` (benda kecil di atas gambar), `shadow-sm` (kenop sakelar), `shadow-accent` / `shadow-bubble` / `shadow-ok` (benda berwarna yang sedang aktif).
- Lapisan: `z-labels` < `z-note` < `z-banner` < `z-toast` < `z-overlay`. Jangan menulis angka z-index sendiri.

## 6. Gerak

- `duration-press` (tekan), `duration-follow` (gelembung mengikuti nada), `duration-base`, `duration-slow` (sakelar, popup), `duration-vibrate` dan `duration-stroke` (animasi diagram; pewaktu di kode memakai `ms(duration.…)`).
- Setiap animasi punya versi `prefers-reduced-motion: reduce` (berhenti atau diganti kedip).

## 7. Pola komponen

- **Kepala halaman** (`src/ui/pageHead.ts`, semua layar kecuali layar utama): tombol kembali berupa ikon (48 px) · judul `md` rata kiri + baris kecil opsional di bawahnya ("1 dari 4", atau pilihan lewat `titlePicker`: jenis setem, pola genjreng — teks `sm light` + panah kecil, daftar asli boleh lebih lengkap, mis. "Pola Pop · D-DU-UDU") · kontrol opsional di kanan (sakelar Auto, kunci sebelumnya/berikutnya). Sejajar tengah. **Tidak ada tombol "Kembali" di bawah halaman.**
- **Layar utama** (`src/screens/home.ts`): nama aplikasi `3xl` + tagline `base light` di kiri, tombol pengaturan (ikon) di kanan; di tengah **gitar yang bisa digenjreng** selebar layar; di bawahnya satu baris ajakan; tiga baris menu di bagian bawah (dekat jempol): isi `surface`, ikon oranye dalam lingkaran `accentSoft`, nama menu `md semibold`, panah › `inkMuted`. Tanpa emoji, tanpa nomor, tanpa rincian isi.
- **Gitar layar utama** (`src/ui/strumHero.ts`, kanvas): dilihat dari mata pemain (kepala gitar di kiri, senar 6 di atas; kidal = dicerminkan). Papan fret `guitar.wood` dengan sambungan `guitar.nut`, titik jari kunci Em `accentInk` bernomor, lubang suara `guitar.woodInk` dengan roset cincin `accent`. Senar diseret jari lalu lepas dan berbunyi (rekaman nilon), bergetar, dan gelombang bunyi oranye keluar dari lubang suara. Ajakan: pick oranye menyapu senar tanpa bunyi (paling banyak 3 kali, berhenti begitu disentuh; tidak ada saat gerak dikurangi). Ajakan teks: turun → naik → "Itu genjrengan pertamamu!" (`accentInk`). Bunyi hanya dari sentuhan pemakai; Enter/Spasi/↓ = genjreng turun, ↑ = naik.
- **Grid kunci** (Belajar Chord, `src/guitar/chordCard.ts`): urut abjad (A, Am, B, Bm, …). Kartu `surface` berisi nama kunci `2xl bold` dan diagram kecil dengan bahasa gambar yang sama dengan diagram pelajaran (kepala gitar di kiri, senar 6 di atas, 4 fret, ○/✕ di kiri sambungan, bulatan `accentInk` bernomor jari, barre = satu batang dengan satu angka). Sudah bisa = isi `accentSoft` + centang di lingkaran `accentInk`. Tidak ada penanda "kunci berikutnya". Barre juga digambar sebagai batang di diagram pelajaran. Dua kolom di HP (juga 320 px), tiga di layar lebar; kidal = diagram dicerminkan.
- **Halaman kunci** (`src/screens/chordLesson.ts`): legenda tanda di bawah judul, gitar, lalu [Dengarkan] (utama) dan [Cek genjreng] (jadi "Berhenti" saat mendengarkan) berdampingan, pesan kecil di bawahnya, lalu kotak kunci yang terdengar: nama `4xl bold`; cocok = `okInk` + "Pas, ini kunci …", beda = `ink` + "Bukan …, cek posisi jarimu" (tanpa merah). Tidak yakin = tidak tampil apa-apa.
- **Sinar senar** (gitar 3D, `src/guitar/scene3d.ts`): senar yang dipetik menyala — pita cahaya `guitar.pluckGlow` dengan inti `guitar.pluckCore`, sepanjang senar dari nut sampai saddle (tidak berhenti di titik tekan, keputusan user 2026-12-02), ikut bergetar, menyala seketika lalu meredup mengikuti bunyi (`pluckGlow` di `layout3d.ts`). Senar ✕ tidak menyala. Diagram 2D: senar berkedip `accent` lalu kembali ke warnanya.
- **Jalur tangan** (Belajar Genjreng, `src/ui/strumLane.ts`): gelombang gerak tangan (`lineStrong`) memotong tiga garis senar di setiap setengah ketukan. Titik potong: bulatan `ink` berpanah putih = kena senar (↓/↑), lingkaran kosong = ayunan tanpa menyentuh senar. Yang sedang berbunyi: `accent` + denyut. Bola `accent` (tangan) meluncur di gelombang mengikuti tempo. Tanpa angka ketukan di bawahnya (dihapus 2026-12-02; urutan ketukan tetap dibacakan untuk pembaca layar). Bukan tombol: tanpa kotak/latar.
- **Panel kendali latihan** (Belajar Genjreng): tepat di bawah jalur tangan, selalu terlihat tanpa menggulir. Kiri: tempo (− angka `3xl bold` "ketukan/menit" +), tombol bulat `surface`. Kanan: tombol Mulai bulat 56 px `accent` (setinggi kendali tempo) berikon ▶, jadi `ink` berikon ■ saat berjalan. Di bawahnya langsung grid kunci (6 kolom); tab Pindah kunci dihapus 2026-12-02. Ganti kunci saat berjalan = genjrengan berlanjut dengan kunci baru tanpa hitung mundur; ganti pola = mulai ulang dengan hitung mundur. Bunyi contoh selalu menyala.
- **Ikon** (`src/ui/icons.ts`): ikon garis 24×24 buatan sendiri, garis bulat, warna `currentColor`. Tidak memakai emoji sebagai ikon dan tidak mengunduh pustaka ikon.
- **Tombol nada** (setem): lingkaran. `surface` = belum · isi `accent` = sedang disetem · cincin `ok` = sudah pas.
- **Popup** (`.toast`): gelap (`ink`) dengan teks `onDark`, muncul **di atas layar**, hilang sendiri ±8 detik, bisa ditutup ×. Untuk pemberitahuan, bukan untuk pilihan. Variasi berisi beberapa langkah (pengantar Belajar Chord, `src/ui/introPopup.ts`): judul, teks, "1 dari 4", tombol Lanjut berbentuk pil `accentInk`; tidak hilang sendiri karena perlu dibaca.
- **Panggung setem**: grid `grid`, garis target `accent` (jadi `ok` saat pas), gelembung selisih `accentInk` (jadi `ok` + ✓ saat pas), ♭/♯ redup `inkMuted` dan menyala `accent` di sisi nada.
- **Perayaan "pas"** (setem: senar pas; halaman kunci: kunci yang digenjreng cocok): lonceng pendek (`src/audio/chime.ts`) + warna tosca + loncatan kecil (`ok-bounce`) dan gelombang tosca (`ok-ripple`). Tidak ada bunyi untuk "belum pas" atau kunci lain.

## 8. Mengubah atau menambah token

1. Ubah/tambah di `src/design/tokens.ts`, beri komentar **peran**nya.
2. `npm run tokens` (menulis ulang `src/app/tokens.css`).
3. Pakai di CSS sebagai `var(--…)` atau di kode lewat impor.
4. Ganti aksen? Jalankan juga `python3 scripts/make-icons.py`.
5. `npm test` harus lulus.
