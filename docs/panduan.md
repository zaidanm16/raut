# Buat timelapse potret dengan Raut

Panduan ini membawa satu kumpulan foto dari impor hingga menjadi MP4 vertikal yang siap disimpan.

Siapkan minimal dua foto orang yang sama dalam format JPG, PNG, atau WebP. Pilih foto dengan kedua mata terlihat dan sudut wajah mendekati lurus ke kamera. Jika foto masih dalam format HEIC, ekspor salinan JPG terlebih dahulu. Gunakan Chrome atau Edge terbaru dan buka Raut melalui HTTPS atau alamat lokal Vite. [Cara menjalankan Raut di komputer](../README.md#buka-raut-di-komputer)

> Sesi tersimpan di tab yang sedang terbuka. Simpan MP4 sebelum menutup atau memuat ulang tab agar hasil sesi tidak hilang.

## 1. Impor foto dan susun urutannya

1. Pilih **Tambah foto atau ZIP** di panel **Foto**, atau seret berkas ke area impor. Satu ZIP bisa berisi foto di beberapa subfolder.
2. Tunggu sampai impor selesai. Lihat jumlah **foto siap** di judul panel. Foto yang perlu diperiksa tetap muncul di daftar.
3. Di **Urutkan foto**, pilih **Tanggal pengambilan** untuk urutan kronologis. Raut membaca tanggal dari metadata foto. Untuk foto tanpa tanggal, urutannya mengikuti nama berkas.
4. Seret pegangan di samping thumbnail atau gunakan tombol **↑** dan **↓** untuk mengubah urutan. Saat pegangan mendekati tepi daftar, daftar ikut bergulir. Klik kanan baris untuk memindahkannya ke paling atas, paling bawah, atau relatif terhadap foto yang sedang dipilih.

Klik satu baris untuk melihat foto di panel **Pratinjau**. **Putar foto** menampilkan urutan yang akan digunakan di video. Pada layar sempit, gunakan tab **Pratinjau**, **Foto**, dan **Pengaturan** untuk berpindah panel.

![Panel Foto menampilkan empat foto siap di samping pratinjau dan kontrol ekspor](images/raut-studio.jpg)

Batas impor per sesi adalah 1.000 foto, 30 MB dan 60 megapiksel per foto, serta 2 GB per ZIP dengan total foto maksimal 4 GB setelah diekstrak.

## 2. Periksa posisi pupil

1. Geser pembatas di pratinjau untuk membandingkan **Asli** dan **Selaras**.
2. Pilih **Koreksi** jika penanda meleset, wajah belum terdeteksi, atau statusnya **Ada beberapa wajah**.
3. Di **Selaraskan mata**, seret dua penanda ke pusat pupil. Jika ada beberapa wajah, pilih kedua mata dari wajah yang sama. Untuk geseran kecil, fokuskan penanda lalu gunakan tombol panah pada keyboard.
4. Periksa hasil di panel **Asli / Selaras**, lalu pilih **Simpan posisi mata**.
5. Gunakan chevron di sisi kiri atau kanan untuk berpindah foto. Jika ada perubahan yang belum disimpan, pilih **Simpan & lanjut** atau **Lanjut tanpa menyimpan**.

Pastikan setidaknya dua foto berstatus siap. Ekspor hanya memakai foto yang sudah punya posisi mata valid.

![Editor mata dengan penanda di foto asli dan pembanding hasil di sebelahnya](images/raut-koreksi.jpg)

## 3. Atur tampilan dan tempo

1. Di **Tampilan video**, pilih **Atur tampilan**. Pilih gaya **Frame** yang sesuai. **Garis sudut** menambahkan empat tanda berbentuk L, dengan panjang dan warna yang bisa disesuaikan.
2. Sesuaikan **Zoom wajah** dan **Posisi mata dari atas** sambil melihat pratinjau. Jika penyelarasan menyisakan bidang gelap di tepi foto, coba **Pantulan** atau **Buram** pada **Area kosong**.
3. Sesuaikan **Filter**, **Kecerahan**, atau **Ketajaman dan kontras** jika perlu. Pengaturan ini berlaku untuk seluruh video.
4. Di **Simpan video → Durasi & kecepatan**, pilih **Durasi** untuk menentukan panjang video atau **Kecepatan** untuk mengatur jumlah foto per detik. Periksa **Perkiraan durasi** sebelum lanjut.

Kecepatan awalnya 10 foto/detik. Misalnya, 60 foto yang sudah selaras menghasilkan sekitar 6 detik pada kecepatan ini.

## 4. Tonton dan simpan MP4

1. Pilih **Unduh MP4** dan tunggu sampai **Pratinjau MP4** siap diputar.
2. Tonton hasilnya untuk memeriksa urutan, tempo, dan tampilan.
3. Isi **Nama file MP4** atau gunakan nama bawaan `raut-YYYYMMDD-HHMMSS.mp4` berdasarkan waktu setempat.
4. Pilih **Simpan MP4**, lalu buka berkas dari folder unduhan browser.

Video berukuran 720 × 1280 piksel dengan rasio 9:16, 30 frame per detik, dan tanpa audio.

![Pratinjau MP4 dengan kontrol pemutaran, nama file, dan tombol Simpan MP4](images/raut-ekspor.jpg)

## Jika ekspor belum bisa dimulai

- Jika muncul **Selaraskan minimal dua foto untuk membuat video**, koreksi penanda mata pada foto yang belum siap.
- Jika browser melaporkan encoder MP4 H.264 tidak tersedia, buka aplikasi melalui Chrome atau Edge terbaru di HTTPS atau localhost.
- Jika model deteksi otomatis gagal dimuat, periksa koneksi atau pilih **Koreksi** untuk menandai kedua pupil secara manual.
