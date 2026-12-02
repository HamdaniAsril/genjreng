# Aturan Desain Genjreng

Revamp 2026-12-03 (rencana kerja: [revamp-2026-12-03.md](revamp-2026-12-03.md)).

Nuansa: **terang tapi penuh warna** — tidak menyilaukan, tidak pucat. Latar **krem hangat bertekstur butiran halus**,
tinta **ungu gelap**, keluarga warna **ungu – jingga – emas**, bentuk lembut membulat seperti tanah liat. Hijau
daun khusus untuk tanda "pas/berhasil". Gitar digambar kode dalam gaya lucu yang lembut, **tanpa wajah dan tanpa
animasi bernyanyi** (keputusan user 2026-12-03). Aplikasi dipakai pemula total di HP sambil memegang gitar: semua harus terbaca sekilas dan mudah disentuh.

## 1. Token adalah satu-satunya sumber nilai desain

- Semua nilai desain ditulis **sekali** di [`src/design/tokens.ts`](../../src/design/tokens.ts):
  warna, huruf, ukuran huruf, jarak, sudut, bayangan, durasi, ukuran sentuh, lapisan (z-index).
- CSS memakai variabel dari [`src/app/tokens.css`](../../src/app/tokens.css). File itu **dibuat otomatis**:
  ubah `tokens.ts`, lalu jalankan `npm run tokens`. Jangan menyunting `tokens.css` dengan tangan.
- Nama variabel CSS: `--{kelompok}-{nama}`, misalnya `--color-violet-ink`, `--font-size-lg`, `--space-3`,
  `--radius-lg`, `--shadow-card`, `--duration-base`, `--size-tap`, `--z-toast`.
- Kode kanvas dan SVG **mengimpor** dari `tokens.ts` (`color`, `cute`, `duration` + `ms()`), tidak menulis warna sendiri.
- Ikon aplikasi = simbol logo (`src/ui/logo.ts` `appIconSvg`: pick bergaya gitar lucu di atas ungu sangat gelap dengan cahaya lembut di tengah). `npm run icons` memperbarui berkas di `docs/brand/` dari kode lalu membuat PNG 180/192/512 dengan `rsvg-convert` (`scripts/make-icons.sh`). Tes menjaga berkas `docs/brand/` sama dengan kode.
- **Mode terang** (Pengaturan → Mode terang, sejak 2026-12-03; bawaan gelap): `colorLight` dan `shadowLight` di `src/design/tokens.ts` menimpa warna dan bayangan di bawah `:root[data-theme="light"]` (`npm run tokens`). Krem hangat (`bg #fdf8f3`, kartu putih) dengan tinta ungu tua; warna isi menu, "pas", dan warna jari sama dengan mode gelap; warna teks berwarna (`*Ink`) lebih gelap supaya terbaca di krem (tes kontras 4,5:1 untuk kedua mode). `src/app/theme.ts` memasang atribut dan warna bilah atas (meta theme-color); `index.html` memasangnya sebelum halaman tergambar supaya tidak berkedip gelap. Gambar buatan kode yang memakai warna antarmuka harus ikut tema: pakai `currentColor` atau `style="…: var(--color-…)"`, bukan nilai token langsung (ilustrasi gitar `cute.*` tetap sama di kedua mode).
- Tekstur butiran dibuat kode (SVG `feTurbulence` di `styles.css` dan di gambar gitar), tanpa gambar unduhan.

Dijaga tes (gagal kalau dilanggar):

| Aturan | Tes |
| --- | --- |
| `tokens.css` sama persis dengan hasil `tokens.ts` | `tests/design/tokens.test.ts` |
| Tidak ada hex/`rgb()`/`hsl()`/`white` di `styles.css` (kecuali di dalam `data:` URL) | `tests/app/styles.test.ts` |
| `font-size`, `font`, `border-radius`, `box-shadow`, durasi transisi/animasi hanya dari token | `tests/app/styles.test.ts` |
| Setiap `var()` menunjuk token yang ada (kecuali variabel komponen `--bubble-shift`, `--lbl-size`, `--sec*`) | `tests/app/styles.test.ts` |
| Tidak ada warna di file `.ts` selain `tokens.ts` | `tests/app/styles.test.ts` |
| Teks berwarna di atas latar dan `surface` ≥ 4,5:1; putih di atas ungu dan tinta di atas emas ≥ 4,5:1; putih di atas jingga/hijau ≥ 3:1 | `tests/design/tokens.test.ts` |
| Warna manifest/bilah status = `--color-bg` | `tests/build/precache.test.ts` |

## 2. Warna menurut peran

Pilih warna dari **artinya**, bukan dari rupanya.

| Token | Nilai | Dipakai untuk | Jangan untuk |
| --- | --- | --- | --- |
| `bg` | krem `#fdf8f3` | latar halaman (bertekstur butiran) | — |
| `surface` | krem tua | tombol bulat kecil (tempo), sel di dalam kartu | latar halaman |
| `raised` | putih | kartu dan tombol yang mengambang di atas krem (dengan `shadow-card`/`shadow-md`) | — |
| `ink` / `inkMuted` | ungu gelap / ungu abu | teks utama, ikon / teks pendukung | — |
| `line`, `lineStrong`, `grid` | tinta transparan | garis pemisah, jalur tangan, grid panggung setem | teks |
| `accent` (+`Ink`, `Soft`) | jingga `#e8692f` | **warna menu Chord**, aksi utama umum, popup Lanjut, panah genjreng | tanda berhasil |
| `violet` (+`Ink`, `Soft`, `onViolet`) | ungu `#7562d2` | **warna menu Setem** (juga Pengaturan) | tanda berhasil |
| `gold` (+`Ink`, `Soft`, `onGold`) | emas madu `#eda62a` | **warna menu Genjreng**; teks di atasnya memakai tinta gelap | teks di atas krem (pakai `goldInk`) |
| `ok` (+`Ink`, `Soft`) | **hijau daun `#2e9b62`** | **pas/berhasil**: gelembung ✓, cincin senar pas, kunci cocok, kartu "sudah bisa" | aksi, hiasan |
| `problem` | magenta | senar bermasalah (garis putus-putus) | pesan biasa |
| `finger1`–`finger4` | jingga, emas, ungu, merah muda | **warna jari**: 1 telunjuk, 2 tengah, 3 manis, 4 kelingking — sama di gitar, kartu, legenda, gitar layar utama | apa pun selain jari |
| `scrim`, `onDark` | ungu gelap transparan / putih | hitung mundur, popup | — |
| `cute.*` | badan madu, leher ungu, logam emas | **hanya ilustrasi gitar** | tombol, teks |

**Warna menu** dipasang per layar lewat variabel `--sec`, `--sec-ink`, `--sec-soft`, `--on-sec`, `--sec-shadow`
(`.screen.tuner` ungu, `.screen.strum-lesson` emas, bawaan jingga). Tombol utama,
tombol Mulai, sakelar, tombol nada yang aktif, garis target setem, dan senar yang disorot memakai warna ini, jadi
pemula selalu tahu sedang di menu mana.

Aturan kontras (dicek tes):
- Teks berwarna di atas krem/putih: pakai versi `…Ink`, bukan isi warnanya.
- Teks di atas isi emas: tinta gelap (`onGold`). Di atas jingga dan hijau: putih, hanya teks tebal besar.
- **Hijau hanya muncul untuk "pas"**. Masukan mikrofon adalah informasi, bukan nilai: tidak ada merah untuk "salah".

## 3. Huruf

- Satu keluarga huruf membulat: `font.sans` = `ui-rounded` (SF Pro Rounded di iPhone/Mac), cadangan huruf sistem. Tanpa unduhan. `font.music` hanya untuk ♭ dan ♯.
- Skala ukuran (1rem = 16 px): `xs` 12 · `sm` 14 · `base` 16 · `md` 18 · `lg` 20 · `xl` 22 · `2xl` 24 · `3xl` 32 · `4xl` 48 · `display` (angka hitung mundur).
- Ketebalan: `regular`, `semibold` (petunjuk, label), `bold` (judul, tombol, angka). Angka penting dibuat besar dan tebal (tempo, nama kunci, selisih setem), jarak huruf sedikit dirapatkan.
- Teks isian (`<select>`, `<input>`) minimal `base` (16 px) supaya iPhone tidak memperbesar halaman.

## 4. Jarak, sudut, ukuran

- Jarak memakai skala 4 px: `space-1` 4 · `2` 8 · `3` 12 · `4` 16 · `5` 24 · `6` 32. Tepi halaman = `size-gutter` (20 px; bagian selebar layar keluar sejauh ini); atas/bawah ikut area aman iPhone (`--pad-top`, `--pad-bottom`).
- Sudut lembut: `radius-sm` 10 · `radius-md` 16 (tombol, sel) · `radius-lg` 24 (kartu, popup) · `radius-pill` (tombol utama, tombol kembali, sakelar) · `radius-round`.
- **Bidang sentuh minimal `size-tap` (48 px)**. Pengecualian hanya kalau ruang memaksa (tombol kunci 6 kolom, tombol tempo), dan harus tetap ≥ 44 px.

## 5. Bayangan dan lapisan

- Benda di atas krem diangkat dengan bayangan tinta yang sangat tipis: `shadow-card` (kartu, tombol putih), `shadow-md` (pil putih kecil: tombol kembali, sakelar), `shadow-lg` (popup, banner), `shadow-sm` (kenop sakelar), `shadow-accent` / `shadow-violet` / `shadow-gold` / `shadow-bubble` / `shadow-ok` (benda berwarna yang aktif).
- Lapisan: `z-behind` (hiasan latar) < `z-labels` < `z-note` < `z-banner` < `z-toast` < `z-overlay`. Jangan menulis angka z-index sendiri.

## 6. Gerak

- `duration-press` (tekan: benda mengecil sedikit), `duration-follow`, `duration-base`, `duration-slow`, `duration-vibrate` (getar dan sinar senar), `duration-stroke` (panah genjreng, loncatan). Pewaktu di kode memakai `ms(duration.…)`.
- Pegas lembut (`cubic-bezier(0.34, 1.56, 0.64, 1)`) untuk benda yang muncul/meloncat; kartu menu masuk bergantian.
- Setiap animasi punya versi `prefers-reduced-motion: reduce` (berhenti atau diganti kedip).

## 7. Pola komponen

- **Gitar lucu** (`src/guitar/cuteGuitar.ts` menggambar, `src/guitar/cuteView.ts` menghidupkan; satu-satunya tampilan gitar, 3D dihapus 2026-12-03): digambar kode, gaya tanah liat (gradasi, kilau, tepi tebal, butiran). Badan madu dengan lubang suara gelap dan rosette ungu bertitik emas. **Papan fret ungu tua** (lebih gelap dari kepala, supaya bulatan jari berwarna kontras) dengan fret krem, penanda **bintang** emas, nut krem; senar krem keemasan, kepala dayung membulat berbingkai krem, kenop emas. Jarak fret mengikuti rumus fret sungguhan; leher sengaja gemuk supaya bulatan jari besar. Satu gambar, beberapa jendela: `neck` (halaman kunci: dari sedikit sebelum nut — kepala dan gulungan senar tidak terlihat supaya tanda ○/✕ bersih — sampai fret 3½ atau 4½), `body` (Belajar Genjreng: lubang suara tepat di tengah, badan dibesarkan sehingga ujung leher dan jembatan terpotong di tepi), `head` (setem, kepala tegak), `full` (Pengaturan), `upright` (layar utama: badan gitar tegak dilihat dari depan). Kidal = dicerminkan. Bulatan jari **tanpa angka** (sejak 2026-12-03): warnanya yang menunjukkan jari.
  - Senar dipetik: **bergetar dan menyala jingga** sepanjang senar, lalu meredup.
  - Digenjreng: panah arah ↓/↑ jingga di samping lubang suara.
- **Kepala halaman** (`src/ui/pageHead.ts`): tombol kembali = **pil putih mengambang** · judul `xl bold` rata kiri + pilihan di bawahnya berwarna menu (`titlePicker`: jenis setem) · kontrol opsional di kanan (sakelar Auto berbentuk pil, ?, kunci sebelumnya/berikutnya). Latar polos tanpa gradasi. Tidak ada tombol "Kembali" di bawah halaman.
- **Layar utama** (`src/screens/home.ts`, dirancang ulang total 2026-12-03; konsep sebelumnya — gitar sebagai peta menu, gitar 3D bersandar, pojok ruangan — ditolak user): **"Your First Strum": genjrengan pertama terjadi di sini.** Urutan dari atas: **logo** di kiri atas — simbol pick bergaya gitar lucu (`src/ui/logo.ts`: pick madu bergradasi dengan ketebalan, tepi krem, kilau, cincin rosette ungu bertitik emas, lubang gelap, bintang emas; tanpa wajah) + "Genjreng" `3xl black` dan tagline emas `base semibold` (lebih tebal supaya huruf berkaki tetap terbaca di mode terang) dengan **huruf logo Fraunces** (`--font-logo`, `black` untuk nama; Google Fonts, berkas variabel Latin 37 KB disimpan di `src/app/fonts` + `@font-face`, jalan offline, lisensi SIL OFL di `public/fonts/OFL-Fraunces.txt` dan kredit di Tentang; dipilih user setelah American Typewriter supaya sama di Android); berkas logo di `docs/brand/` → **panggung**: badan gitar lucu tegak dilihat dari depan (tampilan `upright`: ujung papan fret masuk dari atas dan memudar ke atas, badan utuh, lubang suara, senar, jembatan), besar (lebar ±layar, dibatasi tinggi panggung), **lubang suara tepat di tengah panggung** (sedikit di bawah tengah di HP pendek supaya leher tidak naik ke judul), **bagian bawah badan turun ke belakang kartu** (kartu agak tembus pandang dan memburamkan gitar di belakangnya); usap melintang senar (ke kiri-kanan) = genjreng kunci Em, ketuk dekat satu senar = petik (`src/ui/guitarTouch.ts`, `transposed`); tiap genjrengan **gelombang bunyi** berupa tiga lingkaran emas tipis keluar dari lubang suara (petikan = satu lingkaran), dan satu gelombang menyapa saat layar dibuka → **tiga kartu pelajaran sama besar bernomor 1-2-3** sesuai urutan belajar (Setem Gitar ungu, Belajar Chord jingga, Belajar Genjreng emas): latar gelap berwarna lembut menu, nomor langkah bulat warna menu di pojok, ilustrasi bergaya gitar lucu di tengah (`src/ui/menuArt.ts`), nama rata tengah dua baris → **Pengaturan** sebagai baris ringkas di paling bawah (ilustrasi kenop ampli, panah). Masuk: gitar naik pelan, kartu muncul bergiliran. **Pembukaan "genjrengan pertama"** (`src/ui/homeIntro.ts`, permintaan user 2026-12-02, untuk lucu-lucuan): hanya saat aplikasi dibuka atau dimuat ulang (`src/app/intro.ts`), tidak saat kembali ke layar utama dari menu; `--duration-intro` 1,9 detik. Di layar utama: pick logo muncul di tengah → gitar layar utama muncul dari dekat (lubang suara besar di tengah) → pick menggenjreng keenam senar (senar menyala dan bergetar satu per satu, gelombang bunyi dari lubang suara, tanpa suara karena HP belum mengizinkan bunyi sebelum disentuh) → kamera mundur ke layar utama, pick terbang ke tempat logo, nama aplikasi dan kartu muncul. Dimuat ulang di halaman lain: versi pendek (tirai warna latar, pick muncul dan berayun, tirai memudar, tetap di halaman itu). Ketuk di mana saja = langsung selesai; gerak dikurangi = tanpa pembukaan. Supaya awalnya tidak terlewat di iPhone (uji user 2026-12-03: menggambar gitar yang dibesarkan pertama kali makan ±1 detik), gitar dibesarkan tetap di balik tirai warna latar yang hampir pekat dan pembukaan baru berjalan setelah layar tergambar lancar (paling lama ditunggu 2,5 detik); sinar senar berupa garis tipis tersendiri, bukan menggambar ulang gitar. Satu layar, tanpa gulir. Tanpa rincian isi.
- **Buku Chord** (`#/buku-chord`, `src/screens/chordList.ts`, kartu dari `src/guitar/chordCard.ts`; dibuka dari tautan di halaman kunci, kembali = ke kunci terakhir, ? = pengantar): semua kunci urut abjad. **Judul dan legenda tetap di atas**; hanya grid kunci yang digulir di wadahnya sendiri, dan kartu yang lewat di bawah legenda **memudar perlahan** (gradasi transparan 48 px pada wadah, tanpa garis potong; dasar wadah juga memudar sedikit). Kartu putih mengambang, nama kunci `2xl bold`, diagram kecil dengan **papan krem terang** (khusus kartu; fret dan senar kecokelatan, nut ungu tua), **angka fret 1–4 kecil di atas papan** (opsi `fretNumbers`, sama dengan contekan di Belajar Genjreng), **bulatan berwarna jari**, barre = satu batang. Semua kartu sama (tanda "sudah bisa" hijau + centang dihapus 2026-12-03 karena Cek genjreng yang menandainya sudah dihapus). Legenda (kartu putih, juga di halaman kunci): **lencana gelap berisi siluet tangan putih** (`handLegendSvg`, hasil tracing gambar referensi user di `src/guitar/handTrace.ts`; ibu jari di kiri) yang ujung tiap jarinya berwarna sama dengan bulatan jarinya (tanpa angka), lalu ○ dan ✕; kidal = tangan dicerminkan.
- **Halaman Belajar Chord** (`src/screens/chordLesson.ts`, judul tetap "Belajar Chord"; menu `#/chord` langsung membuka kunci terakhir, pertama kali Em; kembali = layar utama). **Tepat satu layar tanpa gulir**: judul + tautan kecil **Buku Chord ›**; pita dua slider (`src/ui/scrollPicker.ts`) — atas nada dasar A–G#, bawah variasi (mayor, minor, 7, m7, sus2, sus4) — dengan garis di atas, di antara (terputus di pil), dan di bawah, **satu pil warna menu di tengah yang membungkus kedua pilihan**, garis ukur kecil yang ikut bergeser, tepi memudar, **bunyi klik** (`src/audio/tick.ts`) tiap pilihan lewat tengah (slider nada dasar ikut membunyikan nadanya); lalu gitar (leher, **angka fret kecil di atas papan**, di antara **garis penanda tipis di belakang gitar** yang lurus dengan nut dan tiap kawat fret, memanjang melewati gambar lalu memudar halus (tertutup pita slider dan legenda)) yang ukurannya menyesuaikan sisa tinggi layar (`--vb-aspect`), dengan **tombol putar bulat** warna menu di pojok kanan bawah leher (sedikit menumpuk gambar) = Dengarkan; **senar di gambar leher bisa dimainkan**: usap melintasi senar = genjreng (tiap senar yang dilewati berbunyi dengan posisi jari kunci itu, bergetar dan menyala; ≥ 3 senar searah memunculkan panah arah), ketuk dekat satu senar = petik senar itu (`src/ui/guitarTouch.ts`, hitungannya di `src/ui/neckStrum.ts`; dipakai juga gitar Belajar Genjreng); senar ✕ diam saat diusap, dan berbunyi "cek" teredam tanpa nada hanya saat diketuk sendiri (`src/audio/mutedString.ts`); legenda selalu di dasar layar. Ganti kunci terjadi di tempat (alamat ikut berganti). Cek genjreng (mikrofon) dihapus 2026-12-03. Pengantar muncul sekali saat pertama kali.
- **Setem**: panggung dengan grid ungu tipis yang memudar ke tepi, garis target dan gelembung selisih warna menu (jadi hijau + ✓ saat pas), lingkaran nada target putih bercincin. Di bawahnya kepala gitar tegak: **kenop penyetem emas adalah tombol nadanya** (lingkaran putih = belum, isi ungu = sedang disetem, cincin hijau = sudah pas).
- **Belajar Genjreng** (`src/screens/strumLesson.ts`, susunan ulang 2026-12-03): **tepat satu layar tanpa gulir**. Prinsipnya: **bagian atas untuk dilihat, bagian bawah untuk disentuh jempol**. Urutan: judul (tanpa pilihan di bawahnya) → **panggung gitar** (badan, selebar layar, lubang suara di tengah, mengisi sisa tinggi dan duduk di dasar panggung; **bisa digenjreng manual dan dipetik satu per satu** dengan kunci yang sedang tampil, sama seperti leher di Belajar Chord, juga sambil latihan berjalan) dengan **contekan kunci** di pojok atas sisi leher: kartu kecil seperti Buku Chord (nama + diagram warna jari + **angka fret 1–4 di atas papan**) yang ditempel **selotip warna menu**, sedikit miring, sedikit menumpuk gitar (tampilan badan tidak memperlihatkan fret 1–4; kidal = pindah ke kanan) → **kartu pola yang bisa digeser tanpa ujung** (`ScrollPicker` mode `loop`, berisi kartu, kelas `picker-deck`; deretan digandakan dan dilompatkan diam-diam ke salinan tengah saat berhenti): tiap kartu = nama pola, cara tulis berwarna menu, dan **jalur tangannya sendiri** (`src/ui/strumLane.ts`: gelombang memotong tiga garis senar; bulatan tinta berpanah = kena senar, lingkaran kosong = ayunan kosong; yang berbunyi jingga; bola emas = tangan), jadi bentuk pola terlihat sebelum dipilih; kartu tengah berbingkai warna menu, kartu kiri-kanan **jelas mengintip** (sedikit lebih kecil dan redup) supaya terlihat bisa digeser (tanpa titik penanda, dihapus 2026-12-03); gelombang **tepat satu birama dan penuh dari tepi ke tepi kartu** (dari puncak setengah sel sebelum tanda pertama sampai puncak sesudah tanda terakhir: tiap silangan senar punya tanda, tidak ada silangan berlebih; bola yang keluar di kanan masuk lagi dari kiri); Waltz (6 sel) memakai sel yang lebih lebar, jadi gelombangnya tetap penuh dan tandanya sama besar dengan pola 4 ketukan → **kartu kombinasi kunci** (2026-12-03, menggantikan slider kunci; `src/music/combos.ts`): kartu yang digeser tanpa ujung seperti kartu pola (`ScrollPicker` mode `loop` + `itemTag: 'div'`, kelas `picker-deck picker-combos`), isinya tombol kunci berurutan (satu birama per kunci, berulang). Siap pakai dari yang termudah: Em–Am, G–C–D, G–D–Em–C, C–G–Am–F, Am–F–C–G, Am–Dm–E, D–A–Bm–G. **Ketuk kunci di kartu terpilih = lembar pilih kunci** (keterangan kecil "Ketuk kunci untuk menggantinya" di bawah kartu) (`src/ui/chordSheet.ts`: muncul dari bawah, kisi 24 kunci dasar 6 kolom, kunci sekarang berwarna menu) untuk menggantinya; jumlah kunci per kartu tetap; isi kartu diingat. Saat berjalan: kunci yang sedang dimainkan = isi warna menu, kunci berikutnya (ketukan terakhir birama) = garis warna menu; gitar dan contekan ikut berganti tiap birama. Diam: gitar menampilkan kunci pertama kartu (atau kunci yang baru dipilih) → **panel kendali berbentuk pil** di dasar layar (tempo − angka +, tombol Mulai bulat emas, jadi tinta saat berjalan). Ganti satu kunci di kombinasi saat berjalan tanpa berhenti (dimainkan saat gilirannya); **ganti pola atau kartu kombinasi juga tanpa hitung mundur** (2026-12-03): yang baru mulai sebagai birama baru di ketukan berikutnya, dari kunci pertama kombinasi (tidak pernah di "dan", supaya turun tetap di ketukan), ketukan itu beraksen. Hitung mundur hanya saat Mulai. **Tidak ada kedipan layar** di tiap ketukan (dihapus 2026-12-03): ketukan terlihat dari bola di jalur tangan, senar yang menyala, dan panah. Layar tanpa gulir memakai `overflow: clip` supaya bagian selebar layar tidak bisa menggeser halaman ke samping.
- **Pengaturan**: kartu putih berisi mode kidal (sakelar pil) dan gitar kecil yang ikut bercermin saat sakelar diubah.
- **Popup** (`.toast`): ungu gelap membulat (`radius-lg`) dengan teks putih, muncul di atas layar dengan pegas, tombol aksi pil jingga. Pengantar Belajar Chord memakai bentuk yang sama.
- **Hitung mundur**: tirai ungu gelap + angka raksasa membulat.
- **Perayaan "pas"**: lonceng pendek (`src/audio/chime.ts`) + hijau + loncatan kecil (`ok-bounce`) dan gelombang hijau (`ok-ripple`). Tidak ada bunyi untuk "belum pas".
- **Ikon** (`src/ui/icons.ts`): ikon garis 24×24 buatan sendiri, garis bulat, `currentColor`. Tanpa emoji sebagai ikon, tanpa pustaka ikon.

## 8. Mengubah atau menambah token

1. Ubah/tambah di `src/design/tokens.ts`, beri komentar **peran**nya.
2. `npm run tokens` (menulis ulang `src/app/tokens.css`).
3. Pakai di CSS sebagai `var(--…)` atau di kode lewat impor.
4. Ganti warna gitar atau logo? Jalankan juga `npm run icons`.
5. `npm test` harus lulus.
