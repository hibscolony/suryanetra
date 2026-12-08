# SURYANETRA — aset inferensi browser

Model EfficientNetB0 hasil eksperimen Kaggle asli, bukan model yang dilatih ulang. Opset ONNX 17, FP32, batch tetap 1.

## Integrasi ONNX Runtime Web

- Input `image`: float32 NCHW [1,3,96,160].
- Konversi gambar ke grayscale, replikasi tiga kanal, resize bilinear dengan rasio aspek tetap (PIL ImageOps.contain), pad di tengah dengan floor rerata intensitas gambar hasil resize. Normalisasi masing-masing kanal: `(pixel/255 - mean[c])/std[c]`, mean/std ada pada model_info.json. Implementasi browser harus diverifikasi terhadap PIL, termasuk pembulatan ukuran dan interpolasi.
- Output `probabilities`: [1,12], urutan persis `classes` pada metadata.
- Output `heatmaps`: [1,12,96,160], satu peta Grad-CAM untuk setiap kelas. Ambil kanal kelas argmax probabilitas. Tensor disimpan dalam urutan NCHW; offset `classIndex * 96 * 160`. Peta dinormalisasi 0–1 (atau nol semua). Overlay pada citra grayscale yang sudah di-resize/pad, palet jet, alpha 0.42. Peta menunjukkan kontribusi model, bukan suhu absolut atau batas kerusakan.
- Jika max probabilitas < 0.73, prioritaskan verifikasi manual; skor >= 0.73 hanya diagnosis awal, bukan jaminan kebenaran.
- Gunakan ONNX Runtime Web dengan WASM sebagai fallback. Host model dan runtime WASM sebagai aset statis; belum diuji di browser.

Contoh inferensi JavaScript (inputFloat32 sudah dipraproses):

```js
import * as ort from 'onnxruntime-web';
const session = await ort.InferenceSession.create(modelUrl, {executionProviders: ['wasm']});
const result = await session.run({image: new ort.Tensor('float32', inputFloat32, [1,3,96,160])});
const probs = result.probabilities.data;
const idx = Array.from(probs).reduce((best, p, i) => p > probs[best] ? i : best, 0);
const heatmap = result.heatmaps.data.slice(idx * 96 * 160, (idx + 1) * 96 * 160);
const needsReview = probs[idx] < 0.73;
```

## Validasi

`validation.json` berisi hasil uji lima tensor sintetis, perbandingan Grad-CAM analitis dan autograd PyTorch, serta perbandingan inferensi ONNX OpenCV DNN dengan PyTorch. `test_vector.npz` memuat satu input sintetis dan keluaran referensi. Tidak ada uji citra dataset asli atau browser pada ekspor ini. Paket onnx/onnxruntime tidak tersedia di lingkungan ekspor, sehingga checker resmi belum dijalankan; exporter legacy digunakan tanpa tahap penyisipan fungsi custom (graf standar). Lakukan uji ORT Web dan citra termal asli sebelum publikasi.
