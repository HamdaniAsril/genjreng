# Genjreng: Your First Strum — Dokumen Desain

**Nama aplikasi:** Genjreng, dengan tagline "Your First Strum" **[user]**.

**Status:** DISETUJUI user pada 2026-11-30.
- Sudah dibahas dengan user: bagian 1–6.
- Pendekatan teknis: A, web app, dipilih user (bagian 7).
- Isi versi pertama ditetapkan user pada 2026-11-30: **hanya setem gitar, belajar chord, dan belajar genjrengan**. Lagu bawaan, Lagu Pilihanku, dan fitur mencari chord dihapus dari versi ini.
- Suara gitar sudah diputuskan (bagian 11.1 dan 11.2). Usulan di bagian 11.3 tidak dikoreksi user.
- Pemeriksaan oleh builder selesai 2026-11-30. User sudah menjawab pertanyaannya dan menanggapi daftar keputusan Claude (bagian 10).
- Model gitar 3D sudah dipilih user: DD Acoustic Guitar (bagian 11.4).
- Belum ada kode. Langkah berikutnya adalah rencana pembangunan (skill `superpowers:writing-plans`).

**Tanggal:** 2026-11-29, diperbarui 2026-11-30

Penanda asal keputusan:
- **[user]**: diputuskan atau diminta langsung oleh user.
- **[usulan]**: diusulkan Claude, sudah disampaikan ke user, dan tidak dibantah, tapi belum dikonfirmasi tegas.
- **[keputusan builder]**: keputusan teknis Claude yang belum pernah dibahas dengan user.

---

## 1. Latar belakang dan alasan

Banyak orang membeli gitar tapi sama sekali tidak tahu cara memainkannya. Di awal mereka semangat, lalu bingung harus mulai dari mana, dan akhirnya gitarnya cuma jadi pajangan **[user]**. Aplikasi ini menemani pemula dari gitar yang masih fals sampai bisa memainkan lagu pertamanya, lalu lagu-lagu pilihannya sendiri. Versi pertama fokus pada bekal dasarnya: setem gitar, kunci, dan genjrengan **[user]**. Lagu menyusul di versi berikutnya.

## 2. Untuk siapa

- Pemula total yang baru punya gitar akustik dan belum tahu apa-apa.
- Memakai HP, karena HP yang paling mudah dijangkau sambil memegang gitar.
- Rilis untuk umum **[user]**. User sendiri belum yakin akan banyak pemakai. Prioritasnya: aplikasinya jadi dulu.

## 3. Definisi "berhasil" **[usulan]**

User masih ragu dengan bagian ini, tapi memilih membuatnya dulu dan menilainya setelah dicoba **[user]**.


- Dalam seminggu, pemula bisa menyetem gitarnya sendiri dan membunyikan kunci Em, Am, C, G, D dengan bersih.
- Ia bisa memainkan rangkaian kunci G–D–Em–C dengan pola genjrengan dasar, mengikuti metronom di tempo pelan (sekitar 60 ketukan per menit), tanpa berhenti saat pindah kunci.
- Memainkan lagu, hafal kunci, dan bernyanyi sambil main menjadi kelanjutan, bukan target versi pertama.
- Definisi ini menggantikan definisi lama ("satu lagu utuh", lalu lagu pilihan sendiri) pada 2026-11-30, karena versi pertama tidak berisi lagu **[user]**.

## 4. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- Pemula bisa menyetem gitarnya sendiri di hari pertama.
- Pemula tahu persis di mana jari diletakkan untuk tiap kunci, lewat gitar 3D **[user]**.
- Pemula bisa melihat dan mendengar contoh genjrengan **[user]**, lalu berlatih dengan metronom yang temponya bisa diatur **[user]**.
- Pemula bisa pindah kunci mengikuti ketukan sambil menggenjreng, sebagai bekal memainkan lagu nanti **[usulan]**.

**Bukan tujuan (versi pertama)**
- Lagu dalam bentuk apa pun: lagu bawaan, tempel chord (Lagu Pilihanku), maupun mencari chord dari situs **[user]**. Keinginan awal user, yaitu belajar lagu dari chord yang ditemukan di internet, menjadi arah versi berikutnya.
- Skor, bintang, nyawa, peringkat, atau hitungan hari berturut-turut. User memilih "alat belajar biasa" **[user]**.
- Akun, login, atau sinkron antar-HP.
- Kunci barre (F, Bm, dan sejenisnya) beserta pelajarannya.
- Penilaian ketepatan ketukan genjrengan lewat mikrofon.
- Kamera atau MediaPipe untuk mengecek posisi jari. Jari di leher gitar terlalu kecil, saling bertumpuk, dan tertutup leher gitar.

**Anti-tujuan (gagal meskipun secara teknis jalan)**
- Pemula merasa dihukum atau dinilai salah oleh aplikasi, misalnya karena mikrofon salah dengar di ruangan ramai. Masukan dari mikrofon berupa info, bukan nilai, dan harus toleran.
- Kontrol yang rumit. User pernah membuang prototype yang kontrolnya susah. Gitar 3D memakai sudut kamera tetap, dengan putaran terbatas untuk melihat dari samping, atas, dan bawah **[user]**.
- Fitur rusak karena bergantung pada situs pihak ketiga, misalnya mengambil data otomatis dari Ultimate Guitar.
- Aplikasi ikut menyebarkan lirik lagu berhak cipta.

## 5. Batasan

- **Platform:** web app yang dibuka di browser HP (Android Chrome dan iOS Safari), dan tetap enak dipakai di layar kecil dengan posisi tegak.
- **Perangkat uji:** user memakai MacBook dan iPhone **[user]**.
  - iPhone Safari diuji di HP sungguhan.
  - Android tidak diuji di HP sungguhan. Karena sama-sama lewat browser, Android diharapkan jalan **[user]**. Pengujiannya lewat mode HP di Chrome pada MacBook.
  - Yang bisa berbeda antar merek HP hanya jeda audio dan perilaku mikrofon. Ini diperbaiki kalau ada laporan pemakai.
- **Mikrofon** butuh HTTPS. Di iOS, audio baru bisa diaktifkan setelah pemakai mengetuk layar.
- **Hak cipta:**
  - Versi pertama tidak berisi lagu maupun lirik **[user]**.
  - Untuk versi berikutnya: chord dari internet masuk lewat salin-tempel oleh pemakai, dan disimpan hanya di HP pemakai, tidak di server kita.
  - Tidak ada scraping ke Ultimate Guitar, Chordtela, atau situs chord lain. Ultimate Guitar tidak punya jalur resmi untuk aplikasi lain, aturan situsnya melarang pengambilan otomatis, dan mereka aktif memblokir bot.
- **Biaya:** sebisa mungkin gratis, misalnya hosting statis gratis.
- **Unduhan:** setiap unduhan aset atau library besar butuh izin eksplisit dari user. Paket pembangun Vite, TypeScript, Three.js, dan Vitest sudah diizinkan sekaligus pada 2026-11-30 **[user]**. Paket besar lain tetap butuh izin.
- **Bahasa antarmuka:** Indonesia.

## 6. Isi versi pertama: setem gitar, belajar chord, belajar genjrengan **[user]**

### Layar utama **[usulan]**

User masih ragu dengan layar utama, pengantar singkat, dan latihan rangkaian G–D–Em–C, tapi memilih membuatnya dulu dan menilainya setelah dicoba **[user]**.

```
┌──────────────────────────┐
│  Genjreng                │
│  Your First Strum        │
│                          │
│  🎵 1. Setem Gitar        │
│                          │
│  ✋ 2. Belajar Chord      │
│     ✓Em ✓Am ○C ○G ○D     │
│                          │
│  🎸 3. Belajar Genjrengan │
│     ○ Ketukan turun      │
│     ○ Pola turun-naik    │
│     ○ Pindah kunci       │
│     ○ Rangkaian G–D–Em–C │
└──────────────────────────┘
```

Kemajuan ditandai centang dan disimpan di HP. Urutan 1–2–3 disarankan, tapi semua menu bisa dibuka kapan saja.

### 6.1 Setem gitar
- Lewat mikrofon, satu senar satu kali (E A D G B E).
- Jarum menunjukkan nada kurang tinggi atau terlalu tinggi, dengan petunjuk sederhana ("putar sedikit ke arah …").
- Ini langkah pertama, karena gitar baru hampir pasti fals.

### 6.2 Belajar chord
- Dibuka dengan pengantar singkat: nama bagian gitar, cara memegang gitar, nomor jari, dan pesan bahwa jari sakit di awal itu wajar **[usulan]**.
- Urutan kunci: Em, Am, C, G, D.
- Gitar 3D memperlihatkan leher gitar dengan bulatan jari bernomor (1 = telunjuk, 2 = tengah, 3 = manis, 4 = kelingking).
- Senar yang tidak dipetik diberi tanda ✕, dan senar terbuka diberi tanda ○.
- Tombol **"Dengarkan"** memutar bunyi kunci yang benar.
- Pemakai memetik, lalu mikrofon memberi tahu apakah kuncinya sudah bersih atau ada senar mati.

### 6.3 Belajar genjrengan
- Animasi panah atau pick turun-naik melewati senar di gitar 3D, dengan senar yang ikut bergetar dan bunyinya **[user]**.
- Metronom dengan tempo yang bisa diatur **[user]**. Disarankan mulai pelan, lalu dinaikkan sedikit demi sedikit.
- Satu sampai dua pola genjrengan dasar, misalnya ketukan turun semua, lalu pola "turun, turun-naik, naik-turun-naik".
- Latihan pindah kunci (Em ↔ Am, dan seterusnya) mengikuti ketukan.
- Latihan terakhir: rangkaian G–D–Em–C berulang dengan pola genjrengan. Kunci yang sedang dimainkan dan kunci berikutnya disorot mengikuti ketukan, jadi rasanya seperti mengiringi lagu, tanpa lirik. Rangkaian kunci seperti ini tidak dilindungi hak cipta **[usulan]**.

### Tidak ada di versi pertama **[user]**
- Lagu bawaan, Lagu Pilihanku (tempel chord), dan fitur mencari chord dari situs. Semuanya dihapus pada 2026-11-30.
- Riwayat: user sempat ingin chord diambil dari Ultimate Guitar, Chord Indonesia, atau Chordtela. Pengambilan otomatis butuh server milik kita, karena browser tidak mengizinkan halaman Genjreng membaca halaman situs lain. Akibatnya ada biaya server, aturan Ultimate Guitar dilanggar, lirik berhak cipta ikut tersebar, dan fitur bisa rusak kalau situsnya berubah. Setelah itu user memilih menghapus fitur lagu sama sekali dari versi ini.

### Ditunda ke versi berikutnya
- Mikrofon menilai ketepatan ketukan genjrengan.
- Kunci barre dan pelajarannya.
- Akun dan sinkron.
- Lebih banyak pola genjrengan.
- Lagu: Lagu Pilihanku (tempel chord, pengenal kunci, saran capo) dan cara mendapatkan chord dari situs **[user]**.
- Paket untuk Play Store atau App Store.

## 7. Pendekatan teknis: A dipilih **[user]**

**A. Web app biasa (direkomendasikan)**
- Vite + TypeScript, Three.js untuk gitar 3D, dan Web Audio API untuk tuner, pengecek kunci, metronom, dan suara gitar.
- Bisa dipasang ke layar utama HP sebagai PWA, dan dihosting statis gratis dengan HTTPS.
- Kelebihan:
  - Satu kode untuk Android dan iPhone.
  - Tidak perlu akun toko aplikasi.
  - User sudah pernah memakai Three.js di prototype sebelumnya.
  - Paling cepat jadi.
- Kekurangan:
  - Jeda audio di browser sedikit lebih besar daripada aplikasi native. Tidak masalah untuk tuner dan pengecekan kunci.
  - Tidak muncul di Play Store.

**B. Aplikasi native (Flutter atau React Native)**
- Kelebihan: ada di Play Store dan App Store, dan audio lebih responsif.
- Kekurangan:
  - 3D jauh lebih repot.
  - Perlu akun developer (Google sekitar US$25 sekali bayar, Apple sekitar US$99 per tahun) dan melewati proses review.
  - Membangunnya lebih lama.
- Tidak cocok dengan prioritas "jadi dulu".

**C. Web app dulu, dibungkus jadi aplikasi toko belakangan**
- Sama dengan A, lalu nanti dibungkus (misalnya dengan Capacitor) kalau ternyata ada peminat.
- Ini sebenarnya jalur lanjutan dari A, bukan pilihan terpisah untuk sekarang.

**Dipilih: A** **[user]**, dengan C sebagai jalan keluar kalau nanti ingin masuk toko aplikasi.

## 8. Rincian cara kerja **[keputusan builder]**

Keputusan teknis Claude. Ringkasannya sudah ditanggapi user pada 2026-11-30. Bagian yang disetujui atau diubah user diberi tanda **[user]**.

- **Gitar 3D memakai aset siap pakai** dari Sketchfab, bukan dibuat dari nol lewat kode **[user]**.
  - Syarat aset:
    - lisensi CC0 atau CC Attribution, bukan NonCommercial dan bukan lisensi toko;
    - format glTF/GLB;
    - gitar akustik dengan fret yang jelas;
    - ringan untuk HP, dengan target di bawah 2 MB setelah dikompres.
  - **Dipilih: "DD Acoustic Guitar" oleh piscopancer**, lisensi CC Attribution **[user]**. Kandidat lain ada di bagian 11.4.
  - Posisi bulatan jari dihitung dari letak fret pada model itu sendiri (diukur dari geometrinya), supaya pas walaupun ukuran model tidak persis sama dengan gitar asli.
  - Senar bawaan model disembunyikan dan diganti senar buatan kode, supaya bisa bergetar dan selaras dengan bulatan jari.
  - Nama pembuat model dicantumkan di halaman "Tentang".
  - Kalau model ternyata tidak bisa diselaraskan, cadangannya kandidat lain, lalu gitar buatan kode.
  - Kalau tekstur model perlu dikompres dengan alat tambahan (misalnya gltf-transform), alat itu butuh izin unduh tersendiri.
- **Kamera:**
  - Berawal dari sudut tetap yang memandang leher gitar dari arah pemain.
  - Pemakai bisa memutar sedikit dengan satu jari untuk melihat dari samping, atas, atau bawah **[user]**.
  - Putaran dibatasi sekitar ±35° ke samping dan ±25° ke atas-bawah, tanpa zoom. Tombol "kembali ke awal" muncul setelah gitar diputar **[keputusan builder]**. *Diubah 2026-12-03 atas permintaan user: semua tampilan gitar diam, tidak bisa diputar; tombol "kembali ke awal" dihapus.*
- **Suara gitar memakai rekaman gitar klasik nilon asli** dari perekam quartertone di Freesound, dengan lisensi Creative Commons Attribution **[user]**. Rinciannya di bagian 11.2.
  - File dipangkas ke rentang nada yang terpakai (E2–A#5, ±27 file), dengan target ukuran ±1 MB.
  - Rekaman diputar dengan nada hasil ukur, supaya rekaman yang sedikit fals terkoreksi. Nada di antara dua rekaman dibuat dengan menggeser rekaman terdekat paling jauh 1 fret.
  - Rekaman dimuat sekali, lalu disimpan supaya bisa dipakai tanpa internet. Selama rekaman dimuat, atau kalau gagal dimuat, aplikasi memakai bunyi C buatan kode (Karplus-Strong) sebagai cadangan. User menilai ini "bagus sekali" **[user]**.
  - Bunyi tik metronom tetap dibuat oleh kode.
  - Nama perekam dicantumkan di halaman "Tentang".
- **Tuner** memakai deteksi nada (autocorrelation atau YIN) dari input mikrofon.
- **Pengecek kunci, dua mode** (disetujui user) **[user]**:
  1. *Genjreng sekali:* bandingkan profil nada (chroma) dengan templat kunci. Hasilnya "bersih" atau "ada nada yang kurang".
  2. *Petik satu-satu dari senar atas ke bawah:* deteksi nada per senar. Cara ini andal untuk menunjukkan **senar mana** yang mati atau fals, dan cocok untuk pemula yang sedang belajar satu kunci.
  - Ambang penilaian dibuat toleran. Kalau tidak yakin, aplikasi diam saja daripada menyalahkan.
- **Pembaca chord tempelan dan saran capo** tidak dibangun di versi pertama. Catatan untuk nanti: format chord-di-atas-lirik dan ChordPro (`[Am]`), dan saran capo dengan mencoba capo 0–7.
- **Penyimpanan:** localStorage atau IndexedDB di HP untuk kemajuan belajar dan pengaturan, tanpa server.
- **Metronom:** dijadwalkan dengan jam Web Audio, bukan setTimeout, supaya ketukannya stabil.
- **HP yang didukung** (disetujui user) **[user]**: iPhone dengan iOS 16.4 ke atas, dan Android 10 ke atas dengan Chrome terbaru. Kalau HP tidak mendukung WebGL atau gitar 3D terlalu patah-patah, aplikasi otomatis memakai diagram 2D.
- **Tanpa tahap mockup terpisah** **[user]**. Langkah awal rencana adalah memasang model gitar 3D di halaman uji dan membukanya di iPhone. Tanggapan user atas tampilan itu menjadi titik periksa sebelum layar pelajaran dibangun.
- **Uji di HP sungguhan sejak awal** (disetujui user) **[user]**: versi uji ber-HTTPS dipasang sejak awal. Ada titik uji di iPhone user setelah tuner, pengecek kunci, dan metronom masing-masing selesai. Kesalahan di iPhone dilacak lewat Safari Web Inspector di MacBook, dengan iPhone tersambung kabel.
- **Hosting:**
  - Kode disimpan di repo GitHub publik milik user. User tidak keberatan repo publik **[user]**.
  - Situs dipasang lewat GitHub Pages dengan HTTPS **[keputusan builder]**. Alasannya: cukup satu akun, tidak perlu menyambungkan dua layanan, dan pemasangan berjalan otomatis setiap kode dikirim.
  - Cloudflare Pages menjadi cadangan kalau nanti butuh alamat uji terpisah untuk tiap versi. VPS tidak diperlukan.
  - Karena repo publik, catatan pribadi tentang user di CLAUDE.md dipindah ke catatan lokal yang tidak ikut terkirim, sebelum push pertama **[keputusan builder]**.
  - Rekaman nilon dan model 3D berlisensi CC Attribution, jadi boleh ikut di repo publik asalkan nama pembuatnya dicantumkan.

## 9. Yang diserahkan ke builder

- Susunan pelajaran rinci dan teks petunjuk di tiap langkah.
- Gaya visual antarmuka. User menanggapinya saat halaman uji pertama dibuka di iPhone (bagian 8).
- Pustaka kecil pendukung, misalnya router sederhana. Library besar butuh izin user.

## 10. Jawaban user atas pemeriksaan builder (2026-11-30)

1. Perangkat uji: MacBook dan iPhone **[user]**. Lihat bagian 5 dan 8.
2. Izin sekali untuk memasang Vite, TypeScript, Three.js, dan Vitest lewat npm: **ya** **[user]**.
3. Akun dan hosting: sudah dijawab user **[user]**. Hosting yang dipilih ada di bagian 8.

**Tanggapan user atas daftar keputusan Claude (2026-11-30):**
1. Repo GitHub publik tidak masalah, jadi hosting pindah ke GitHub Pages.
2. Uji di iPhone sejak awal: setuju.
3. Android: "kan web ya lewat browser, harusnya bisa". Android tidak lagi ditandai "belum terbukti" (bagian 5).
4. Tidak perlu mockup. Gitar 3D memakai aset siap pakai: "cari aset aja".
5. HP yang didukung: setuju.
6. Kamera tetap, tapi bisa diputar sedikit untuk melihat dari samping, atas, dan bawah.
7. Pengecek kunci dua cara: setuju.
8. Bunyi cadangan C: "bagus sekali".
9. Pengganti lagu (layar utama tiga menu, pengantar, rangkaian G–D–Em–C, definisi berhasil): user masih ragu, tapi dibuat dulu dan dinilai setelah dicoba.
10. Tanpa statistik pemakai: setuju.

Model gitar 3D: user memilih DD Acoustic Guitar (bagian 11.4). Tidak ada pertanyaan terbuka lagi.

## 11. Aset, suara, dan celah lain

### 11.1 Tes bunyi
- Ada halaman tes sekali pakai berisi tiga bunyi gitar buatan kode: A Polos, B Akustik, dan C Hangat. Link: https://claude.ai/artifact/98jxeZQntdXmzh2jz3Kf6B
- Semua nada buatan kode sudah dicek tepat, dengan selisih paling besar 0,2 sen.
- Hasil: menurut user, **C (hangat, mirip gitar nilon) "lumayan bagus"** **[user]**.
- Versi 2 halaman tes menambahkan **D, rekaman nilon asli**, serta bagian "nada di seluruh fret" untuk mendengar fret 0–19 per senar.
- **Diputuskan: aplikasi memakai rekaman D** **[user]**. Bunyi C buatan kode menjadi cadangan **[keputusan builder]**.

### 11.2 Sumber rekaman gitar asli (lisensi sudah dicek 2026-11-29)

| Sumber | Bunyi | Lisensi | Ukuran |
|---|---|---|---|
| Freesound, koleksi 11573 dari perekam "quartertone". Sudah dipotong per nada di repo `nbrosowsky/tonejs-instruments`, folder `samples/guitar-nylon` | Gitar klasik nilon (Yamaha) | Attribution: gratis, termasuk untuk aplikasi umum, asalkan nama perekam dicantumkan | 29 nada, ±2,3 MB mp3 |
| University of Iowa Electronic Music Studios, lewat repo yang sama, folder `samples/guitar-acoustic` | Gitar akustik senar besi | Bebas dipakai untuk proyek apa pun tanpa syarat | 37 nada, ±6,8 MB mp3 |
| FluidR3_GM (`gleitz/midi-js-soundfonts`) | Bunyi General MIDI, terdengar seperti keyboard | README: CC BY 3.0. File LICENSE repo: MIT | Tidak disarankan, karena tidak lebih bagus dari C |
| Rekam gitar sendiri | Bunyi gitar user | Milik sendiri | ±12–15 rekaman, satu tiap 3 fret |

- Paket berbayar "royalty-free" (Splice, LANDR) dihindari. Lisensinya untuk membuat musik, bukan untuk membagikan ulang bunyinya di dalam aplikasi.
- **Rekaman nilon sudah diunduh atas izin user dan diukur (2026-11-29):**
  - Nama file benar semua kecuali `D5.mp3`, yang sebenarnya berisi D#5. B1 dan D2 memang nada rendah di bawah E2, jadi tidak terpakai pada setelan standar.
  - Nada yang terpakai mencakup E2 sampai A#5. Ketepatannya rata-rata dalam ±5 sen, dan paling jauh 12 sen. Selisih ini dikoreksi dengan memakai nada hasil ukur saat memutar rekaman.
  - Untuk keenam senar, fret 0–19 hanya perlu menggeser rekaman terdekat sejauh 0 atau 1 fret.
  - Satu nada hanya punya satu rekaman, jadi nada yang sama di senar berbeda terdengar sama.
  - Durasi rekaman: nada rendah ±5 detik, nada tengah ±3 detik, dan nada tinggi ±1,6 detik.
  - Wajib mencantumkan nama perekam (quartertone, Freesound, lisensi Creative Commons Attribution) di aplikasi.
- **Lokasi file:** folder proyek `aset/nilon-asli/`, berisi 29 mp3, `hasil-ukur.json`, dan README lisensi. Halaman tes disimpan sebagai rujukan di `docs/spike/` **[keputusan builder]**.
- Kalau rekaman dipakai, ukurannya bisa dipangkas menjadi sekitar 1 MB dengan membuang nada yang tidak terpakai dan memendekkan durasinya. File diunduh sekali, lalu tersimpan untuk dipakai tanpa internet.

### 11.3 Usulan aset dan celah lain [usulan, disampaikan di rangkuman 2026-11-30 dan tidak dikoreksi user]
- Posisi jari cukup ditandai bulatan bernomor, tanpa model tangan 3D. Gitar 3D memakai aset siap pakai (bagian 8 dan 11.4). Tidak ada unduhan huruf.
- Metronom memakai bunyi tik, dengan ketukan pertama lebih keras, ditambah kedipan besar di layar.
- Kedua tangan pemakai memegang gitar. Karena itu tombol dibuat besar, ada hitungan mundur 3-2-1 sebelum mulai, layar tetap menyala selama latihan, dan ketukan layar dibuat sesedikit mungkin.
- Ada pengantar singkat sebelum kunci pertama: nama bagian gitar, cara memegang gitar, nomor jari, dan pesan bahwa jari sakit di awal itu wajar (bagian 6.2).
- Ada mode kidal, dengan gitar 3D dicerminkan.
- Disediakan diagram kunci 2D sebagai cadangan untuk HP yang tidak kuat menjalankan 3D.
- Aplikasi tidak memutar suara apa pun saat mikrofon sedang mendengarkan.
- Ada petunjuk untuk iPhone dalam mode senyap.
- Kalau izin mikrofon ditolak, tersedia setem dengan telinga lewat nada contoh.
- Tuner memperingatkan kalau nada senar sudah melewati target, supaya senar tidak putus.
- Aplikasi bisa dipakai tanpa internet setelah dibuka sekali.
- Versi pertama tanpa statistik pemakai dan tanpa pelacakan apa pun **[user]**. Ini paling sederhana dan paling menjaga privasi, dan bisa ditambahkan nanti.

### 11.4 Model gitar 3D (dicari dan dipilih 2026-11-30)

Dicari lewat pencarian publik Sketchfab, terbatas pada model yang boleh diunduh. Semua kandidat berlisensi CC Attribution: boleh dipakai di aplikasi umum asalkan nama pembuatnya dicantumkan.

| # | Model | Pembuat | Tampilan | Berat | Link |
|---|---|---|---|---|---|
| 1 | DD Acoustic Guitar | piscopancer | Bersih, warna polos tanpa tekstur, mirip ilustrasi | 6.300 segitiga, ±0,5 MB | https://sketchfab.com/3d-models/dd-acoustic-guitar-4eeb8f55c0de4521af948a343094baa4 |
| 2 | Acoustic Guitar | afurokn | Realistis (bentuk dreadnought), tekstur kayu | 50.000 segitiga, ±4,1 MB, perlu dikompres | https://sketchfab.com/3d-models/acoustic-guitar-b52fcec4b641493f8939c50c253c4ac3 |
| 3 | Guitar | Yarik16 | Realistis, fret sangat jelas | 133.000 segitiga, ±5,5 MB, 20 tekstur, berat untuk HP | https://sketchfab.com/3d-models/guitar-f8ccd75e8c2648ffbbc9e6208ed919c1 |

- **Dipilih user: nomor 1, DD Acoustic Guitar** **[user]**. Ini juga rekomendasi Claude, karena paling ringan, tampilannya bersih, dan aman untuk HP lama.
- Teks wajib di halaman "Tentang": "Model gitar 3D 'DD Acoustic Guitar' oleh piscopancer (Sketchfab), lisensi Creative Commons Attribution."
- Cadangan kalau model ini tidak bisa diselaraskan: nomor 2, lalu gitar buatan kode.
- Dikesampingkan:
  - "Acoustic Guitar - steel string" (glowbox3d), karena deskripsinya melarang penggunaan untuk AI generatif.
  - Model berlisensi NonCommercial atau "Free Standard".
  - "Cartoon Guitar", karena itu gitar listrik atau bass.
- Mengunduh dari Sketchfab perlu login dengan akun gratis. Jadi user mengunduh sendiri file "glTF Binary (.glb)" dari model yang dipilih, lalu menaruhnya di `aset/gitar-3d/`.
- Setelah diunduh, builder memeriksa:
  - letak nut, saddle, dan tiap fret bisa diukur dari geometrinya;
  - senar bawaan model bisa disembunyikan;
  - ukurannya setelah dikompres masuk target.

- **Hasil pemeriksaan model (2026-11-30, Tugas 9–10)** **[keputusan builder]**:
  - Nut, saddle, dan 21 fret terukur dari geometri. Senar 6–3 berupa mesh sendiri, sedangkan senar 2–1 menyatu dengan mesh lain tapi bisa dipisahkan berdasarkan rentang verteksnya. Kedua kelompok disembunyikan dan diganti senar buatan kode.
  - Nama pembuat di Sketchfab saat ini adalah "piscopancer". Metadata file menyebut nama akun lama (discodancer).
  - Tampilan leher membingkai sampai sekitar fret 3½, bukan fret 5, dan bulatan jari minimal 22 px. Dengan bingkai sampai fret 5, bulatan Em 2 dan 3 bertumpuk di layar 375 px. Kelima kunci versi pertama ada di fret 1–3.
  - Orientasi: kepala gitar di kiri dan senar 6 di atas, seperti pemain melihat gitarnya sendiri. Ini menunggu penilaian user di iPhone.
