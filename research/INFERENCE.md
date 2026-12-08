# Verifikasi inferensi browser

Model EfficientNetB0 FP32 opset 17 berasal dari SURYANETRA_WEB.zip. Browser memuat ONNX Runtime Web 1.22.0 dengan penyedia WASM satu utas, metadata, dan bobot dari origin aplikasi. Berkas inspeksi dibaca menggunakan FileReader. Model menerima satu tensor 1 × 3 × 96 × 160.

`src/preprocess.ts` menerapkan konversi luminans Pillow, ukuran ImageOps.contain dengan pembulatan ke bilangan genap saat seri, filter bilinear dua lintasan dengan dukungan yang melebar saat pengecilan, dan padding tengah dengan nilai lantai rerata intensitas. Tiga kanal grayscale dinormalisasi menurut mean dan simpangan baku dari model_info.json. Browser memakai piksel hasil dekode perangkat. Perbedaan dekoder JPEG atau profil warna dapat memengaruhi citra tertentu. Pilih citra termal yang jelas tanpa bagian transparan dan dengan orientasi modul yang sesuai. Citra hingga 24 megapiksel didukung.

Probabilitas maksimum memilih kelas dan kanal Grad-CAM pada indeks yang sama. Penggeser transparansi membaurkan palet jet dengan citra yang sudah disejajarkan. Saat seluruh nilai peta nol, lapisan sorotan transparan. Skor ambang penelitian adalah 0,73. Konfirmasi langsung tetap diperlukan.

## Uji yang dijalankan

Chrome 150.0.7871.102 di Windows, WASM SIMD, dan Pillow 10.3.0. Jalur pengujian aplikasi memakai prefiks `/suryanetra/`.

| Pemeriksaan | Hasil |
| --- | --- |
| Enam citra RGB deterministik berukuran 160×96, 32×24, 511×317, 320×117, 320×119 dan 19×75 | Seluruh piksel hasil praproses identik dengan referensi Pillow. Cakupan meliputi pembesaran, pengecilan, pembulatan seri, dan padding pada kedua sumbu. |
| 12 probabilitas tensor dari test_vector.npz | Selisih absolut maksimum 0 terhadap referensi. Kelas teratas No-Anomaly. |
| Semua 184.320 nilai dari 12 kanal Grad-CAM tensor referensi | Selisih absolut maksimum 0,00003637 terhadap referensi. |
| 12 berkas JPEG termal InfraredSolarModules, masing-masing satu per kelas | Semua berhasil didekode dan dianalisis. Piksel citra dasar serta kanal kelas, warna dan alfa sorotan diverifikasi pada setiap contoh. |

Satu contoh berlabel Shadowing menghasilkan Cell-Multi dengan skor 0,7142 sehingga memerlukan pemeriksaan lebih lanjut. Sebelas contoh lainnya menghasilkan kelas teratas yang sama dengan label asal. Sampel tersebut dipakai untuk memeriksa integrasi, tanpa estimasi akurasi lapangan. Rincian sumber sampel tersedia di IMAGES.md.

## Mengulang uji

Dari direktori proyek, pasang dependensi melalui `npm ci`, pasang Pillow dan NumPy melalui `python -m pip install Pillow numpy`, lalu jalankan:

```sh
npx playwright install chromium
node scripts/verify-model.mjs
```

Untuk menjalankan Chrome yang sudah terpasang, isi variabel lingkungan `CHROME_PATH` dengan jalur executable. Variabel `PYTHON` dapat menunjuk interpreter Python lain. Skrip membangun modul validasi dengan Vite, menyajikan aset di loopback, menguji di browser, lalu menghapus direktori sementara. Tidak diperlukan server inferensi.

