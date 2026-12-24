// pos = [x, z] tempat soal terbuka; RADIUS = seberapa dekat avatar harus berdiri (meter).
export const RADIUS = 4;
// Data trail: ubah atau tambah pos di sini. Koordinat dalam meter (x = timur, z = selatan).
export const MATA = 1.5; // tinggi klinometer dari tanah
export const LOKASI = {
  t: { nama: 'Tugu Muda', mulai: [-79.5, 21], arah: [-62, 25],
    pos: [
      { id: 't1', pos: [-44, -12], judul: 'Tinggi Tugu Muda', jenis: 'tinggi', titik: [-63.2, 24.4], tinggi: 11.6, satuan: 'm',
        tanya: 'Berapa tinggi Tugu Muda dari tanah sampai puncak api? Tentukan sendiri apa yang perlu diukur. Klinometer dipegang 1,5 m di atas tanah.',
        sumber: 'Tinggi 11,6 m adalah perkiraan dari foto dan lebar alas di OSM. Ukur ulang di lapangan sebelum dipakai di kelas.' },
      { id: 't2', pos: [-12, 18], judul: 'Luas taman bundaran', jenis: 'lingkaran', satuan: 'm²',
        tanya: 'Taman di tengah bundaran hampir berbentuk lingkaran. Berapa luasnya, termasuk kolam? Ikuti tepi kanstin hitam-putih.',
        sumber: 'Luas pembanding dihitung dari garis taman di OSM.' } ] },
  s: { nama: 'Semesta', mulai: [-4, 18], arah: [-24, -8],
    pos: [
      { id: 's1', pos: [16, 7], judul: 'Tinggi gedung 3 lantai', jenis: 'tinggi', gedung: 395023776, satuan: 'm',
        tanya: 'Berapa tinggi dinding gedung di titik bertanda merah? Tentukan sendiri apa yang perlu diukur. Klinometer dipegang 1,5 m di atas tanah.',
        sumber: 'Jumlah lantai dari OSM. Tinggi 3,5 m per lantai adalah asumsi, jadi ukur ulang di lapangan.' },
      { id: 's2', pos: [-80, -22], judul: 'Diagonal lapangan', jenis: 'diagonal', lapangan: [[-93.9,-59.7],[-76.7,-55.2],[-84.1,-27.3],[-101.3,-31.8]], satuan: 'm',
        tanya: 'Kamu hanya boleh mengukur sisi lapangan. Berapa panjang diagonalnya? Sudutnya ditandai empat patok merah.',
        sumber: 'Ukuran lapangan dari garis di OSM.' } ] }
};
