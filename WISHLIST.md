# Wishlist GeoTrails

Ide fitur berikutnya, urut dari yang paling bermanfaat. Centang bila sudah selesai.

## Prioritas tinggi
- [x] **Mode offline sungguhan (PWA)**: service worker, tombol "Unduh untuk offline" (layar mulai dan Portal Guru), dan bisa dipasang seperti aplikasi.
- [x] **Hasil kelompok terkirim ke guru**, hanya di dalam sesi trail (kode sesi): poin, status dan jawaban angka per pos, petunjuk, durasi; tabel hasil, rekap per pos, unduh CSV.
- [x] **QR code untuk trail fisik**: kartu QR per pos untuk ditempel di objek nyata; siswa memindai di lapangan dan mengisi hasil ukur fisik.
- [ ] **Bahasa Inggris**: tombol ID/EN untuk antarmuka dan soal dua bahasa.
- [x] **Tes otomatis di GitHub** di setiap PR (CI), plus pemasangan aturan Firebase otomatis.

## Jelajah berbentuk peta (ala MathCityMap)
- [ ] **Layar Jelajah berupa peta dunia sungguhan** dengan pin trail di lokasi nyata. Pin dibuka → kartu trail (nama, tempat, jumlah pos, denah mini) → **Main RPG 2D** atau **Main Blox 3D**.
  - Pin hijau = publik, kuning = kelas yang diikuti, abu-abu = tersimpan di perangkat; peta Basic jadi pin pertama di Semesta BBS Semarang.
  - Daftar biasa tetap ada di bawah peta sebagai cadangan (HP lambat, offline).
  - Sumber peta (diputuskan): OpenStreetMap saat online, daftar saat offline.
  - Privasi: pin hanya di tempat umum (sekolah, taman); lokasi siswa untuk "Dekat saya" tidak disimpan dan tidak dikirim.
  - Tahapan:
    - [x] 1. Data lokasi peta (lat, lng, nama tempat), isian pin di editor, aturan keamanan untuk kolom baru.
    - [x] 2. Layar Jelajah: peta + pin + kartu trail (tampilan utama layar mulai, terbuka sendiri saat online; daftar peta tetap sebagai cadangan).
    - [x] 3a. Tombol "Dekat saya": lokasi perangkat dan trail terdekat beserta jaraknya (lokasi tidak disimpan dan tidak dikirim).
    - [ ] 3b. Titik nyata per pos sebagai jembatan ke trail fisik (GPS; kartu QR per pos sudah ada).

## Dunia bersama ala Roblox
- [ ] **Server dunia terbuka**: siswa dari kelas dan sekolah mana pun masuk ke dunia 3D yang sama dan saling berinteraksi secara realtime, tidak hanya melihat avatar.
  - Bergerak bersama dan bertabrakan (tidak saling tembus), animasi lompat terlihat oleh semua.
  - Ekspresi atau isyarat aman (lambaian, tepuk tangan, "ikuti aku") dari daftar tetap, bukan obrolan bebas, agar aman untuk anak.
  - Tim lintas kelompok: menyelesaikan pos bersama, papan skor tim.
  - Beberapa "server" per dunia dengan batas jumlah pemain, seperti Roblox.
  - Perlu: batas koneksi dan biaya Realtime Database, moderasi, aturan UU PDP (tanpa data pribadi, tanpa obrolan bebas).
- [x] Dasar sudah ada: mode bersama per kelas (avatar kelompok lain dan papan skor langsung, 2D dan 3D).

## Untuk guru
- [x] Denah sekolah (foto) sebagai latar di editor grid untuk dijiplak (hanya di perangkat guru, tidak terlihat siswa).
- [x] Kendali kelas langsung: tahan dan mulai serentak, kirim pesan ke semua kelompok, buka/kunci pos (hentikan sesi = "Hapus data sesi").
- [ ] Analisis kesalahan: pos yang paling sering salah dan kesalahan umum yang paling sering muncul (dasarnya sudah ada: jawaban angka per pos di hasil sesi dan rekap per pos).
- Gambar soal dengan label ukuran (seperti ilustrasi Basic):
  - [x] Tahap 2 (dikerjakan dulu): ilustrasi template, 8 objek; guru mengisi nama, angka, dan satuan label.
  - [x] Tahap 1: label bebas di atas foto (tambah label, ketik nama/angka/satuan, seret label dan titik penunjuknya); tampil untuk siswa, di panorama, dan di lembar kerja.
- [ ] Bank soal: salin pos antar peta atau dari peta publik.
- [x] Cetak lembar kerja (PDF) untuk trail fisik: denah bernomor, tiap pos dengan foto, tabel hasil ukur, ruang perhitungan; kunci jawaban opsional untuk guru.
- [x] Peta guru tersimpan online di akun Google.
- [x] Peta pribadi (lewat kode kelas) atau publik (setelah disetujui admin).

## Untuk siswa
- [ ] Jenis soal lain: pilihan ganda, jawaban dua angka, cek satuan.
- Size It Up (estimasi sebelum menghitung, ala Magnitudle):
  - [x] Tebakan panjang dengan siluet pembanding, skor estimasi terpisah, galat rata-rata tim, peta "Contoh Size It Up" (8 pos).
  - [ ] Form blok estimasi di editor pos (sekarang lewat impor JSON).
  - [ ] Tebakan sudut dan luas (skema sudah menyisakan tempat: `kind`).
  - [ ] Skor estimasi ikut ke hasil sesi trail (perlu aturan Firestore baru).
- [ ] Mode lomba dengan waktu dan papan peringkat di proyektor.
- [ ] Aksesibilitas: soal dibacakan, ukuran huruf bisa diperbesar.
- [ ] Lencana dan pencapaian.

## Teknis dan keamanan
- [ ] Pembersihan data sesi terjadwal (fungsi terjadwal Firebase).
- [ ] Firebase App Check agar database hanya dipakai dari situs GeoTrails.
- [ ] Domain `geotrails.alhazed.my.id` diarahkan ke Vercel.
