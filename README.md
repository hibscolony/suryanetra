# SURYANETRA

**Menjaga Matahari, Menjaga Energi Negeri.** Aplikasi inspeksi termal untuk petugas PLTS. [Buka aplikasi](https://hibscolony.github.io/suryanetra/).

## Menggunakan aplikasi

1. Buka **Inspeksi Panel**, isi identitas bila tersedia, lalu unggah citra termal satu modul. Gunakan JPEG, PNG, WebP, atau BMP yang dapat dibaca browser, maksimum 24 megapiksel.
2. Pilih **Periksa Kondisi Panel**. Bandingkan citra asli dengan sorotan perhatian. Atur transparansi untuk melihat detail.
3. Verifikasi atau koreksi kondisi, isi checklist, catatan petugas, dan tindak lanjut. Pilih **Simpan Pemeriksaan** setiap selesai mengubah hasil.
4. Buka **Riwayat Pemeriksaan** untuk mencari, menyaring, membuka kembali, atau menghapus pemeriksaan. Dari detail, gunakan **Cetak / PDF** dan pilih printer atau Simpan sebagai PDF di dialog browser.

## Instalasi dan akses luring

Pada Chrome atau Edge gunakan menu instal aplikasi. Pada Safari iOS gunakan Bagikan → Tambah ke Layar Utama. Saat pertama membuka, pertahankan koneksi hingga status **Siap digunakan luring**. Service worker menyimpan aplikasi, model, berkas WASM, font, dan citra panduan. Perangkat harus mendukung WebAssembly, IndexedDB, service worker dan HTTPS. Instalasi PWA bergantung pada browser. Penyimpanan lokal dapat dihapus oleh pengguna maupun browser. Riwayat hanya tersedia pada profil browser, perangkat dan origin yang sama.

## Pengembangan dan deployment

Gunakan Node.js 22.12+ dan npm. Jalankan `npm ci`, lalu `npm run dev`. Untuk versi produksi jalankan `npm run build`, kemudian `npm run preview`. Buka jalur `/suryanetra/`. Mode luring bekerja pada build produksi. Aplikasi menggunakan React, TypeScript, Vite, Tailwind CSS, ONNX Runtime Web dan IndexedDB. Navigasi menggunakan hash sehingga tautan detail dapat dimuat ulang di GitHub Pages.

Workflow `.github/workflows/pages.yml` membangun dan menerbitkan artefak pada push ke main. GitHub Pages menggunakan sumber **GitHub Actions**. Semua aset inferensi dilayani dari origin aplikasi. Citra yang dipilih pengguna tidak dikirim ke server.

## Model penelitian dan validasi

Model dan metadata berasal dari paket penelitian SURYANETRA_WEB.zip yang diberikan pemilik proyek. Bobot EfficientNetB0 ONNX tersimpan di public/model. Algoritme mengubah citra menjadi grayscale, menyesuaikan rasio aspek, memberi padding rerata intensitas, lalu menormalisasi tensor tiga kanal menggunakan metadata. Kanal Grad-CAM dipilih sesuai kelas dengan probabilitas tertinggi dan ditumpangkan pada citra yang sudah diselaraskan. Prediksi awal selalu dipertahankan saat petugas mengoreksi kondisi.

Baca [dokumentasi ekspor](research/README.md), [hasil pengujian inferensi browser](research/INFERENCE.md), serta [sumber dan lisensi citra](research/IMAGES.md). Contoh panduan berasal dari InfraredSolarModules oleh Raptor Maps. Dengan Python, Pillow, NumPy, dan Chrome tersedia, jalankan `node scripts/verify-model.mjs` untuk mengulang validasi. Untuk uji alur aplikasi, jalankan preview produksi lalu `node scripts/verify-app.mjs http://localhost:4173/suryanetra/`. Skrip memakai profil browser terisolasi dan menguji ulang inferensi saat jaringan diputus.

## Batas penggunaan

Ambang keyakinan 73% menentukan kebutuhan pemeriksaan lebih lanjut. Skor di atas ambang tetap memerlukan penilaian petugas. Sorotan menunjukkan kontribusi citra terhadap prediksi. Ia tidak mengukur suhu absolut ataupun menentukan batas kerusakan fisik. Sistem mengandalkan petugas untuk memilih citra termal yang benar. Penelitian melaporkan 19.972 citra setelah audit, 12 kategori, akurasi klasifikasi 81,34%, akurasi skrining normal/anomali 93,49%, dan ROC-AUC skrining anomali 98,00%. Kinerja lapangan dapat berbeda dari pengujian internal ini.

