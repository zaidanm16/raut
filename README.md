# Raut

**Studio timelapse untuk arsip potret pribadi.**

Raut menyatukan foto wajah dari waktu yang berbeda menjadi satu video vertikal. Posisi mata diselaraskan antarfoto supaya perubahan ekspresi, rambut, dan penampilan lebih mudah terlihat saat video diputar.

![Raut dengan pratinjau potret, urutan foto, dan kontrol ekspor dalam satu jendela](docs/images/raut-studio.jpg)

Masukkan foto satu per satu atau lewat ZIP. Susun ulang urutannya, koreksi penanda pupil bila perlu, lalu atur durasi, bingkai, dan warna video. Foto diproses di tab browser dan tidak disimpan di server.

[Buka Raut di browser](https://zaidanm16.github.io/raut/) · [Ikuti panduan dari foto pertama sampai MP4](docs/panduan.md)

## Buka Raut di komputer

Siapkan Node.js 22 atau lebih baru. Gunakan Chrome atau Edge terbaru untuk ekspor MP4 melalui WebCodecs dengan encoder H.264.

```bash
npm ci
npm run dev
```

Buka alamat lokal yang dicetak Vite. Halaman awal menampilkan potret contoh dengan pembanding **Asli** dan **Selaras**. Pilih **Tambah foto atau ZIP** untuk memulai sesi.

Versi browser berjalan dengan React dan Vite. Selama pengembangan, browser mengambil komponen deteksi wajah dan pengemasan MP4 dari CDN. Instalasi Python dan FFmpeg dapat dilewati.

## Kembangkan dan uji

Komponen React ada di [ui/components](ui/components/), pemrosesan foto dan video di [ui/browser](ui/browser/), dan mockup di [Raut.figcraft](Raut.figcraft).

```bash
npx playwright install chromium
npm run test:browser
```

Tes browser menjalankan Vite, mencoba impor foto dan ZIP, mengubah urutan, menyimpan koreksi mata, lalu memeriksa unduhan MP4.
