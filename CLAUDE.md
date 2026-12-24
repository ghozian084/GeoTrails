# GeoTrails

Math Trail virtual untuk siswa Grade 9 (IGCSE 0607). Kelompok 3–4 siswa memakai 1 laptop dan menjelajahi denah sekolah 2D ala Gather.town. Setiap pos berisi foto atau panorama objek nyata dan soal pemodelan. GeoTrails dipakai sebagai pemanasan sebelum trail fisik di lapangan.

Pemilik: Muhammad Ghozian Kafi Ahsan, M.Pd (guru Matematika, Semesta Bilingual Boarding School, Semarang).

## Aturan tetap
- Semua UI dan teks untuk siswa ditulis dalam Bahasa Indonesia. Kode dan komentar boleh berbahasa Inggris.
- Halaman siswa ada di domain utama: `/` (RPG 2D) dan `/3d` (Blox 3D); siswa memilih tampilan di layar mulai, setelah memilih peta. Portal Guru di `/guru`. Halaman `/nyata` (Dunia Nyata) adalah trail 3D dari denah OpenStreetMap asli, lihat bagiannya di bawah. Versi klasik (denah asli dengan Mode guru lama) ada di `/klasik/` dan `/klasik/3d`, tanpa login dan tanpa backend: datanya hanya tersimpan di browser. Alamat lama (`/peta/...`, `/blox/`) dialihkan di `vercel.json`.
- Halaman utama (siswa dan Portal Guru) boleh memakai **Firebase (Firestore, Realtime Database, Authentication) khusus untuk fitur kelas**, dengan syarat:
  - Lokasi data `asia-southeast2` (Jakarta). Google Analytics dan pelacak lain tidak diaktifkan.
  - Guru login dengan akun Google. Siswa tidak memasukkan data apa pun: mereka cukup memasukkan kode kelas atau kode sesi, dan untuk mode bersama dan hasil sesi memakai login anonim Firebase (tanpa nama/email).
  - Firestore (database `geotrails`, Jakarta): hanya kelas, peta, dan foto buatan guru, termasuk salinan peta guru di akunnya sendiri (`teachers/{uid}/maps/...`, hanya bisa dibaca guru itu) dan peta publik (`public/...`). Hasil kelompok hanya dikirim di dalam sesi trail (lihat "Sesi trail"): nama kelompok, warna, poin dan status per pos, jawaban angka yang dicoba (maks. 10 terakhir per pos), jumlah petunjuk, dan durasi. Lembar kerja, hasil ukur fisik, dan refleksi tetap lokal. Hasil tersimpan sampai guru menghapus sesi.
  - Mode bersama (multiplayer, Realtime Database, Singapura karena Jakarta belum tersedia): hanya untuk kelompok yang bergabung ke kelas. Yang dikirim hanya nama kelompok, warna, posisi dan arah avatar, poin, dan status per pos (hijau/oranye/belum). Lembar kerja, jawaban, dan refleksi tetap lokal. Siswa diberi tahu di layar mulai. Data sesi dihapus guru ("Hapus data sesi") atau otomatis bila tidak diperbarui 24 jam (dibersihkan saat ruang itu dibuka lagi).
  - Tanpa konfigurasi Firebase atau tanpa internet, Peta tetap berjalan penuh secara lokal.
  - Setiap perubahan aturan keamanan (`firebase/firestore.rules`, `firebase/database.rules.json`) harus lolos `npm run test:rules`. Aturan dipasang otomatis oleh GitHub Actions (`.github/workflows/deploy.yml`, kunci `FIREBASE_SERVICE_ACCOUNT`) setelah masuk `main`; jangan memasangnya manual lewat konsol.
  - localStorage: progres kelompok (`geotrails.v1`), pengaturan guru (`geotrails.guru`), isi pos buatan guru (`geotrails.trail`).
  - IndexedDB (`geotrails`, store `photos`): foto pos unggahan guru.
  - Halaman utama memakai kunci sendiri (namanya tetap `peta` agar progres lama tetap terbaca): `geotrails.peta.maps` (peta buatan guru), `geotrails.peta.deleted` (peta yang dihapus di perangkat ini dan belum dihapus di akun), `geotrails.peta.progress.<idPeta>` (progres per peta), `geotrails.peta.class` dan `geotrails.peta.classmaps.<kode>` (kelas yang diikuti dan salinan petanya untuk offline), `geotrails.peta.publicmaps` (peta publik yang dipilih siswa, untuk offline), `geotrails.peta.session` (sesi yang diikuti beserta petanya), `geotrails.peta.explore` ("off" bila peta Jelajah disembunyikan), serta IndexedDB `geotrails-peta` (foto pos per peta, dan denah latar editor dengan kunci `<idPeta>:#denah`). PIN dan mode demo memakai `geotrails.guru` yang sama.
- Tidak boleh mengumpulkan data pribadi (UU PDP). Identitas kelompok hanya nama kelompok dan warna avatar. Selain itu yang disimpan hanya isi pelajaran: jawaban, lembar kerja, hasil ukur fisik, refleksi, foto objek, dan isi pos. Setiap kotak teks bebas untuk siswa wajib memuat pengingat "Jangan menulis data pribadi." Tidak ada analytics atau pelacak.
- Aplikasi harus tetap berjalan offline setelah dibuka sekali. Service worker (`public/sw.js`) menyimpan halaman yang pernah dibuka, dan tombol "Unduh untuk offline" (layar mulai siswa dan Pengaturan di Portal Guru, `src/ui/offline.ts`) menyimpan seluruh aplikasi dari daftar `offline-files.json` yang dibuat saat build (plugin di `vite.config.ts`). Bisa dipasang sebagai aplikasi (`public/manifest.webmanifest`, ikon di `public/`). Tes Playwright memblokir service worker kecuali `e2e/offline.spec.ts`. Jangan memakai CDN saat runtime. Font dan aset di-bundle. SDK Firebase di-bundle dari npm dan hanya dimuat saat fitur kelas dipakai. Pengecualian: popup login Google guru di Portal Guru memuat skrip dari Google, dan peta Jelajah memuat ubin peta OpenStreetMap (`tile.openstreetmap.org`, dengan atribusi OSM): di layar mulai siswa saat online (kecuali disembunyikan di perangkat itu), dan di editor hanya setelah "Pilih di peta" ditekan. Pustaka petanya (Leaflet) tetap di-bundle dari npm.
- **Jangan mengubah angka kunci jawaban di `src/data/posts.ts`** tanpa izin eksplisit. Setiap perubahan pada data pos harus lolos `npm test`. Isi pos yang diubah guru lewat Mode guru disimpan terpisah di localStorage dan tidak menyentuh `posts.ts`.
- Progres yang tersimpan dari versi lama harus tetap bisa dilanjutkan. Bila menambah kolom pada state, isi nilai bawaannya di `normalize()` (`src/core/store.ts`).
- Kerjakan perubahan kecil dan bertahap. Satu fitur, lalu uji, lalu commit.

## Stack
- Vite + TypeScript, tanpa framework. Peta digambar di `<canvas>`, sedangkan UI memakai DOM biasa.
- Vitest untuk logika: parsing angka, penilaian, skor, kalkulator, CSV, rekap, validasi isi pos, sprite. Playwright untuk alur end-to-end siswa dan guru (`e2e/`), dijalankan terhadap build produksi lewat `vite preview`. Tes e2e juga memastikan tidak ada permintaan ke internet saat aplikasi dipakai: `playwright.config.ts` mengarahkan semua alamat di luar localhost ke proxy mati; tes Jelajah menjawab ubin OSM dengan `page.route`.
- `npm run build` menghasilkan `dist/` untuk deploy (Vercel, subdomain alhazed.my.id): `index.html`, `3d.html`, `guru.html`, `klasik/`. `vercel.json` menyalakan alamat tanpa `.html` dan pengalihan alamat lama.
- Tampilan 3D memakai three.js dari npm (di-bundle, tanpa CDN), dibangun dari data peta yang sama dengan 2D.
- Semua kode ada di `src/`, dikelompokkan menurut fungsi (lihat Struktur). Kode yang hanya dipakai versi klasik ada di `src/klasik/`; fitur baru masuk ke halaman utama, bukan ke versi klasik.
- Firebase: aturan di `firebase/firestore.rules` dan `firebase/database.rules.json` (tanpa Cloud Storage; foto disimpan di Firestore). Konfigurasi web lewat variabel `VITE_FIREBASE_*` (lihat `.env.example`); untuk produksi di `.env.production` (proyek `gen-lang-client-0151740306`, database Firestore bernama `geotrails` di asia-southeast2, terpisah dari database aplikasi lain di proyek itu). Mode bersama memakai Realtime Database `geotrails-live` (`VITE_FIREBASE_DATABASE_URL`); tanpa URL itu Peta tetap bermain sendiri. Pengembangan dan tes memakai Firebase Emulator dengan proyek `demo-geotrails` (`.env.emulator`), tidak pernah proyek sungguhan.
- `npm run build:single` menghasilkan satu file HTML offline versi klasik 2D di `dist-single/index.html` dengan vite-plugin-singlefile.

## Struktur
```
index.html  3d.html  guru.html   halaman siswa (RPG 2D, Blox 3D) dan Portal Guru
nyata.html                       Dunia Nyata: trail 3D dari denah OpenStreetMap (kode di src/nyata/)
klasik/                          versi klasik: index.html (2D) dan 3d.html
src/
  pages/      skrip tiap halaman: siswa2d, siswa3d, guru, klasik2d, klasik3d
  core/       logika murni: parseNumber, grade, score, estimate (Size It Up), calc, compare, csv, csvParse, recap, trail, pin, image, qr (tautan dan gambar kartu QR);
              types.ts (Post, GroupState, ...), store.ts (localStorage/IndexedDB, normalize(), migrasi progres lama)
  data/       map.ts (grid 36×24 asli), posts.ts (6 pos bawaan, KUNCI JAWABAN), reflection.ts, sizeitup.json (8 pos contoh Size It Up)
  map/        MapDef (mapdef), peta Basic (basic), peta Contoh Size It Up (sizeitup), siluet estimasi (silhouettes), validate, store (peta & progres), photos, figures (ilustrasi template dan label di foto), geo (koordinat Jelajah), session, minimap,
              remote (avatar kelompok lain)
  render2d/   kanvas 2D: world/props (tanah dan benda), sprite/anim (avatar pixel-art RPG), camera, bfs,
              draw2d + game2d (peta buatan guru), render + game (versi klasik)
  render3d/   three.js: world3d + game3d + move3d (peta buatan guru), avatar3d, movement, textures
  ui/         layar mulai (menu utama: kartu "Lanjutkan", "Cara bermain" yang bisa dilipat, langkah 1–2, pratinjau avatar, pilihan RPG 2D / Blox 3D), Jelajah (explore + worldmap/Leaflet), modal pos, HUD, log, selesai, mode bersama (live), hasil sesi (results), offline,
              kalkulator, panorama, foto, kontrol sentuh (touch, stick), dom
  portal/     Portal Guru: daftar peta, editor grid, denah latar (trace), lokasi Jelajah (place), isi pos, kelas online, sesi trail (sessions), pantauan langsung (monitor), sinkron akun (sync),
              pribadi/publik dan persetujuan admin (sharing), cetak lembar kerja dan kartu QR (print)
  cloud/      Firebase: config, cache (offline), client (kelas & peta), mymaps (peta guru di akunnya), publicmaps (peta publik), sessions + sessiondata (sesi trail dan hasil),
              live + livedata (mode bersama)
  klasik/     hanya versi klasik: state, ui/ (start, hud, post, log, finish), teacher/ (Mode guru), world3d, game3d
  styles/     base.css (token & komponen), peta.css, portal.css, blox.css
firebase/     firestore.rules, database.rules.json + tes aturannya (emulator)
tests/        Vitest
e2e/          Playwright: peta, peta3d, offline (halaman utama), touch + klasik/ (siswa, guru, blox) untuk versi klasik, cloud/ (emulator); helpers.ts
public/       sw.js (service worker offline), manifest.webmanifest + ikon; posts/ foto & panorama per pos (pos-<id>.jpg), opsional
prototype/geotrails.html   prototipe awal — acuan tampilan & perilaku
WISHLIST.md   ide fitur berikutnya (dicentang bila selesai); perintah /wishlist di .claude/commands/wishlist.md
RINGKASAN.md  ringkasan proyek untuk sesi baru (riwayat fitur, keputusan Bapak, cara kerja); perintah /ringkasan, perbarui setiap fitur selesai
```

## Logika inti (jangan diubah tanpa diskusi)
- **Parsing angka gaya Indonesia**: "12,6" → 12.6; "2.307" → 2307; "2.307,5" → 2307.5. Kalkulator memakai aturan yang sama dan selalu dalam mode derajat.
- **Penilaian**
  - Nilai di dalam `green` → hijau.
  - Nilai di dalam `orange` → oranye. Siswa boleh merevisi atau mengunci jawaban.
  - Di luar keduanya → merah.
  - Bila |v − errors[i].v| ≤ errors[i].t, tampilkan pesan kesalahan khusus.
- **Skor**
  - Hijau: 100 − 15 × jumlah petunjuk (minimal 20).
  - Oranye yang dikunci: 60 − 15 × jumlah petunjuk (minimal 10).
  - Pos 0 tidak kena pengurangan petunjuk: 100 atau 60.
- Pos 1–5 terkunci sampai Pos 0 selesai, kecuali guru menyalakan mode demo.
- **Menu utama** (layar mulai `/` dan `/3d`, `src/ui/start.ts`): halaman penuh, bukan kotak kecil. Kelompok yang sudah pernah main di perangkat itu melihat kartu "Lanjutkan petualangan" (maks. 3, terbaru dulu) yang langsung memulai permainan. "Cara bermain" terbuka untuk pemain baru, terlipat bila sudah pernah main atau di HP. Langkah 2 menampilkan kartu peta terpilih dan pratinjau avatar (warna dan nama kelompok). Markup layar mulai di `index.html` dan `3d.html` harus tetap sama (kecuali `#err3d`).
- **Kontrol sentuh** (2D dan 3D): joystick kiri bawah dan tombol Buka (serta Lompat di 3D) muncul bila input terakhir berupa sentuhan, dan hilang lagi setelah klik mouse. Di 2D joystick memilih arah grid; di 3D analog dan mengikuti kamera.
- **Foto pos**: urutan prioritas unggahan guru (IndexedDB) → `public/posts/pos-<id>.jpg` → ilustrasi bawaan. Foto dengan rasio ≥ 2,5 : 1 tampil sebagai panorama.

## Mode guru (versi klasik)
- Dibuka dari tombol "Mode guru" di layar mulai atau di Log, dijaga PIN lokal 4–8 angka (disimpan sebagai hash). PIN hanya penghalang ringan, bukan pengaman.
- Tab: Kunci jawaban, Foto pos, Isi pos (edit + ekspor/impor JSON), Rekap kelas (gabungan log CSV, tidak disimpan), Pengaturan (mode demo, hapus progres, ganti PIN).
- Posisi pos di peta selalu mengikuti pos bawaan. Isi pos buatan guru divalidasi (`src/core/trail.ts`) sebelum dipakai.

## Peta buatan guru (halaman utama)
- Peta "Basic" dibuat saat dimuat dari `src/data/map.ts` dan `src/data/posts.ts` (hanya dibaca). Basic tidak bisa diedit; guru menduplikatnya. Tes memastikan petak yang bisa dilalui dan kunci jawabannya sama persis dengan aslinya.
- Satu peta = JSON (`MapDef`): petak (rumput, paving, lapangan, paving teduh, taman, kolam), gedung (nama, warna, lantai), objek (pohon, tiang bendera, tandon, pot, ramp, papan), titik mulai, dan 1–12 pos dengan isi dan kunci jawaban masing-masing. Pos 0 tetap pos pembuka (gerbang, petunjuk gratis).
- Siswa hanya melihat peta yang ditampilkan guru dan lolos pemeriksaan (`src/map/validate.ts`): ukuran 12–60 × 10–40, gedung tidak bertumpuk, titik mulai bisa dilalui, setiap pos bisa dicapai dari titik mulai, isi pos sesuai aturan yang sama dengan Mode guru.
- Tampilan 3D (`/3d`) selalu dibangun dari data peta yang sama dengan 2D, dan progres kelompok sama untuk keduanya.
- Portal Guru dibuka dengan PIN lokal per perangkat. Guru yang lupa PIN bisa membuat PIN baru lewat "Lupa PIN? Masuk dengan Google", hanya bila akunnya dikenal (admin, pemilik kelas, atau punya peta di akunnya).
- Peta guru tersimpan di akun Google guru: begitu guru masuk di Portal Guru, peta di perangkat itu dan di akunnya disinkronkan (salinan yang terakhir diubah menang, `updatedAt`; foto hanya dikirim bila berubah). Peta yang dihapus ditandai `deleted` agar perangkat lain ikut menghapusnya. Kode: `src/cloud/mymaps.ts` (sinkron) dan `src/portal/sync.ts` (kapan sinkron dan baris status di daftar peta).
- Pribadi atau publik, per peta. Pribadi (bawaan): siswa hanya mendapat peta lewat kode kelas. Publik: siapa pun bisa menemukan dan memainkannya lewat tombol "Jelajahi peta publik" di layar mulai (dimuat dari internet hanya saat tombol ditekan; peta yang dipilih disimpan untuk offline). Peta guru tampil publik setelah disetujui admin, dan setiap perubahan perlu disetujui lagi; peta milik admin langsung tampil. Admin = dokumen `admins/{uid}` di Firestore, dibuat manual di konsol (tidak bisa ditulis dari aplikasi); admin melihat kotak "Persetujuan peta publik" di Portal Guru. Model data: `public/{idPeta}` (`status` pending/approved, `ownerUid`, ringkasan) dan `.../photos/{uidPos}`. Kode: `src/cloud/publicmaps.ts`, `src/portal/sharing.ts`.
- Ilustrasi template untuk pos tanpa foto: di form pos guru memilih satu dari 8 objek (tiang bendera, tandon, ramp, tangga, pohon dan bayangan, gedung, lapangan, kolam), lalu mengisi nama, angka, dan satuan tiap label kuning (bisa disembunyikan; label pengecoh boleh). Disimpan di `MapPost.figure` (`tpl`, `labels`), digambar sebagai SVG di jendela pos (2D dan 3D), pratinjau editor, dan lembar kerja. Urutan gambar pos: foto unggahan → foto bawaan → ilustrasi template → ilustrasi bawaan Basic. Kode: `src/map/figures.ts`.
- Label di foto: setelah guru memilih foto pos, bagian "Label di foto" di form pos menambah sampai 8 label kuning (nama, angka, satuan) yang diseret ke tempatnya, dengan titik penunjuk ke bagian yang diukur. Disimpan di `MapPost.marks` (posisi sebagai pecahan 0–1 dari foto). Editor menggambar label sebagai lapisan SVG di atas foto asli (`Photo.raw`); untuk siswa, panorama, dan lembar kerja, `src/map/photos.ts` membuat salinan foto berlabel (`Photo.url`). Tata letak label dipakai bersama di `markBox()` (`src/map/figures.ts`).
- Cetak lembar kerja (Portal Guru, tombol di setiap kartu peta): pratinjau lalu dialog cetak browser ("Simpan sebagai PDF"), tanpa pustaka PDF dan tanpa internet. Isinya denah dengan nomor pos, lalu per pos: foto/ilustrasi, soal, tabel hasil ukur lapangan, ruang model dan perhitungan, jawaban akhir. Kunci jawaban hanya bila guru mencentang "Sertakan kunci jawaban". Kode: `src/portal/print.ts`.
- Kartu QR untuk trail fisik (Portal Guru, tombol "Kartu QR" di setiap kartu peta): satu kartu per pos, 4 kartu per A4, dicetak lewat dialog cetak browser. QR berisi tautan halaman siswa `/?map=<idPeta>&pos=<n>`, ditambah `&kode=<kode>` bila guru mengisi kode kelas atau sesi (opsional, agar perangkat yang belum bergabung ikut memuat petanya). QR digambar sebagai SVG oleh pustaka `qrcode-generator` yang di-bundle, tanpa internet. Saat dipindai, layar mulai bergabung dengan kode itu bila perlu, memuat peta publik yang belum tersimpan, dan memilih petanya. Bila perangkat sudah punya progres kelompok untuk peta itu, permainan langsung dilanjutkan; bila belum, kelompok menulis nama dulu. Setelah itu pos tersebut terbuka dengan label "Kartu QR" dan isian "Fisik: hasil ukur di lapangan", yang tersedia walau pos belum dijawab. Bila Pos 0 belum selesai, hanya hasil ukur yang bisa diisi; jawaban virtual menunggu. Pos yang dikunci guru tetap terkunci. Hasil ukur tetap lokal (`physical` di progres kelompok). Kode: `src/core/qr.ts`, `src/portal/print.ts`, `src/ui/start.ts`, `src/ui/post.ts`.
- Sesi trail (Portal Guru, bagian "Sesi trail"): guru memilih peta dan memberi nama sesi, lalu mendapat kode sesi 6 karakter (tidak pernah sama dengan kode kelas). Siswa memasukkan kode sesi di kotak kode yang sama dengan kode kelas; peta sesi langsung terpilih, mode bersama memakai ruang sesi, dan hasil kelompok terkirim beberapa detik setelah berubah (`src/ui/results.ts`). Guru melihat tabel hasil (peringkat, status dan jawaban per pos, rekap per pos), mengunduh CSV, memantau langsung, menutup/membuka sesi (sesi ditutup tidak menerima hasil), dan menghapus sesi beserta hasilnya. Peta disalin ke sesi saat dibuat. Model data: `sessions/{kode}` (`name`, `ownerUid`, `mapId`, `json`, `photos`, `open`), `.../photos/{uidPos}`, `.../results/{uid}` (hanya ditulis kelompok itu, hanya dibaca guru pemilik). Kode: `src/cloud/sessions.ts`, `src/cloud/sessiondata.ts` (isi hasil, rekap, CSV), `src/portal/sessions.ts`.
- Jelajah (ala MathCityMap) adalah tampilan utama layar mulai: peta dunia OpenStreetMap dengan pin trail, terbuka sendiri saat online (laptop: kolom kiri, di samping kotak kode dan daftar peta; HP: di bawah kotak kode). Kelompok bisa menyembunyikannya di perangkat itu ("Sembunyikan peta", kunci `geotrails.peta.explore`); offline, daftar peta yang dipakai. Pin hijau = publik, kuning = kelas/sesi yang diikuti, abu-abu = tersimpan di perangkat; peta di tempat yang sama berbagi satu pin. Pin dibuka → kartu trail (nama, tempat, jumlah pos, denah mini) → "Main RPG 2D" atau "Main Blox 3D". Daftar peta biasa tetap ada sebagai cadangan (offline, HP lambat). Lokasi disimpan di `MapDef.place` (`name`, `lat`, `lng`), diisi guru di editor ("Lokasi di Jelajah": tempel koordinat Google Maps atau "Pilih di peta"); peta publik juga menyimpan `place`, `lat`, `lng` di `public/{idPeta}`. Basic berpin di sekolah (`BASIC_PLACE` di `src/map/basic.ts`). Pin hanya di tempat umum. Tombol "Dekat saya" (di bawah peta) meminta lokasi perangkat sekali lewat browser, hanya saat ditekan, lalu menampilkan titik "Lokasimu" dan trail terdekat beserta jaraknya; lokasi itu tidak disimpan dan tidak dikirim. Kode: `src/ui/explore.ts`, `src/ui/worldmap.ts`, `src/portal/place.ts`, `src/map/geo.ts`.
- Denah latar di editor (panel Peta, bagian "Denah latar"): guru memilih foto atau pindaian denah sekolah, lalu denah itu digambar samar di bawah garis grid, gedung, dan pos untuk dijiplak. Ada pengatur kejelasan, tampil/sembunyi, penempatan (regangkan ke seluruh grid atau jaga perbandingan), dan "Samakan baris dengan foto" (mengubah jumlah baris, bisa diurungkan). Denah hanya tersimpan di perangkat itu (IndexedDB), bukan bagian `MapDef`: tidak tersinkron ke akun, tidak diterbitkan, dan tidak terlihat siswa. Terhapus bersama petanya. Kode: `src/portal/trace.ts`.
- Kelas online: guru membuat kelas (kode 6 karakter) dan menerbitkan peta beserta fotonya; siswa memasukkan kode kelas untuk memuat peta itu. Peta kelas disimpan di laptop siswa agar tetap bisa dipakai offline. Model data: `classes/{kode}`, `classes/{kode}/maps/{idPeta}`, `.../photos/{uidPos}`.
- Mode bersama (multiplayer realtime): kelompok di kelas yang sama dan peta yang sama saling melihat avatar (2D dan 3D) dan papan skor langsung (tombol "Kelas"). Guru memantau dari Portal Guru ("Pantau langsung": peta mini dengan posisi kelompok dan papan skor) dan bisa menghapus data sesi. Model data Realtime Database: `live/{kode}/owner` (uid guru), `live/{kode}/rooms/{idPeta}/{uid}` (satu kelompok, hanya ditulis kelompok itu sendiri).
- Size It Up (estimasi ala Magnitudle): blok opsional `estimate` di `MapPost` (`kind` "length" saja; "angle"/"area" dicadangkan, `what`, `unit`, `value` = ukuran sebenarnya, `ref` {`name`, `size`, `shape`: orang/pintu/meja}, `target.shape`, `range` slider). Pos tanpa blok itu berjalan seperti biasa. Alur di jendela pos (2D dan 3D): Jelajah → Tebak (siluet merah diubah ukurannya terhadap siluet biru, slider + tombol −/+, tanpa angka meter, kunci sekali) → Ungkap (animasi, tebakan vs sebenarnya, galat, skor) → Hitung (soal biasa) → Refleksi (satu kalimat otomatis). Yang ditebak adalah ukuran yang menjadi data soal, bukan jawabannya. Skor estimasi: galat ≤ 6% → 100, ≥ 50% → 0, linear di antaranya (konstanta `EST_FULL_PCT`, `EST_ZERO_PCT` di `src/core/estimate.ts`). Skor estimasi tampil terpisah (HUD "Estimasi", layar Selesai: skor soal + estimasi + galat rata-rata tim, Log dan CSV tabel kedua) dan hanya lokal: poin yang dikirim ke mode bersama dan sesi trail tetap poin soal. Progres menyimpan `est` per pos (`guess`, `err`, `score`; diisi `null` oleh `normalize()`). Belum ada form di editor: blok diisi lewat impor JSON. Peta bawaan kedua "Contoh Size It Up" (`src/map/sizeitup.ts`, hanya dibaca, bisa diduplikat) memakai denah Basic dan 8 pos dari `src/data/sizeitup.json`; jawabannya dihitung ulang oleh `node scripts/verify-sizeitup.mjs` (juga di `npm test`). Kode: `src/core/estimate.ts`, `src/map/silhouettes.ts`, `src/ui/estimate.ts`, `src/ui/post.ts`.
- Kendali kelas langsung (di "Pantau langsung", per peta): tahan semua kelompok, mulai serentak dengan hitung mundur (jam server), kirim pesan ke semua kelompok (maks. 140 karakter), buka semua pos (melewati urutan Pos 0), dan kunci pos tertentu. Hanya pemilik kelas yang bisa menulis; siswa di kelas membaca. Model data: `live/{kode}/control/{idPeta}` (`hold`, `startAt`, `allOpen`, `msg`, `locked`). Kode: `src/map/control.ts` (status), `src/ui/live.ts` (layar siswa), `src/portal/monitor.ts` (tombol guru).

## Dunia Nyata (`/nyata`)
- Trail 3D di lokasi sungguhan (Tugu Muda dan Semesta), dibangun dari denah OpenStreetMap di `src/nyata/geo.json` (sudah dikemas, tidak diambil saat dimainkan; atribusi OSM wajib tampil).
- Soal hanya tampil saat avatar di dalam lingkaran pos (`RADIUS`), hilang saat keluar. Alat ukur (klinometer, meteran laser, meteran pita) tetap bisa dipakai di luar pos. Toleransi jawaban 5%.
- Tidak menyimpan dan tidak mengirim apa pun: progres hilang saat halaman ditutup (keputusan Bapak, Des 2026).
- Lokasi, letak pos, dan soal ada di `src/nyata/soal.js`; dunia 3D, gerak, dan alat ukur di `src/nyata/game.js`. Tinggi Tugu Muda (11,6 m) dan gedung Semesta (3,5 m per lantai) masih perkiraan.
- Belum tersambung ke Portal Guru dan layar mulai.

## Uji wajib (tabel jawaban kunci)
| Pos | Input | Hasil yang diharapkan |
|---|---|---|
| 0 | 11,1 | merah + pesan "tinggi mata" |
| 0 | 12,6 | hijau |
| 1 | 2.307 | hijau |
| 2 | 4,8 | hijau |
| 3 | 12 | hijau |
| 4 | 82,7 | hijau |
| 5 | 121 | hijau |
| 5 | 146 | merah + pesan "setengah lingkaran" |

## Gaya visual
- Nuansa peta survei lapangan. Aksen hijau #0E6B5B, sorotan kuning pita ukur #F2B705, netral kehijauan.
- Peta bergaya realistis dari atas (tekstur, atap seng, bayangan ke kanan bawah). Avatar pixel-art RPG. Warna peta diambil dari token `--map-*` di `src/styles.css`.
- Font: Chakra Petch (judul), Atkinson Hyperlegible (teks), JetBrains Mono (angka). Semua di-bundle lokal.
- Mode terang dan gelap mengikuti sistem. Tanpa emoji, tanpa gradien ungu.

## Perintah
- `npm run dev`: server lokal
- `npm test`: Vitest
- `npm run typecheck`: pemeriksaan TypeScript (aplikasi dan e2e)
- `npm run build` / `npm run build:single`
- `npm run test:rules`: tes aturan keamanan Firestore dan Realtime Database (menjalankan emulator)
- `npm run e2e:cloud`: tes fitur online di emulator (peta guru di akun, peta publik dan persetujuan admin, sesi trail dan hasil, guru menerbitkan, siswa memuat, mode bersama)
- CI (`.github/workflows/ci.yml`) menjalankan semua perintah di atas pada setiap pull request; PR baru digabung bila CI hijau.
- `npm run e2e`: Playwright. Di laptop baru jalankan dulu `npx playwright install chromium`. Tes 3D (Blox dan Peta 3D) berjalan di proyek `blox` dengan WebGL perangkat lunak.
