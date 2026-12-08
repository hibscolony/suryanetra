import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
import moduleUrl from "../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import { height, preparePixels, width } from "./preprocess";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {
  wasm: new URL(wasmUrl, location.href).href,
  mjs: new URL(moduleUrl, location.href).href,
};
const size = width * height;
type Metadata = {
  input_name: string;
  classes: string[];
  preprocessing: { mean: number[]; std: number[] };
};
async function load() {
  const base = import.meta.env.BASE_URL + "model/";
  const metadata = await fetch(base + "model_info.json");
  if (!metadata.ok) throw new Error("Metadata pemeriksaan belum tersedia.");
  const info: Metadata = await metadata.json();
  if (info.classes.length !== 12 || info.input_name !== "image")
    throw new Error("Metadata model tidak cocok.");
  const session = await ort.InferenceSession.create(base + "suryanetra.onnx", {
    executionProviders: ["wasm"],
  });
  return { info, session };
}
let pending: ReturnType<typeof load> | undefined;
function getModel() {
  pending ??= load().catch((error) => {
    pending = undefined;
    console.error("Gagal memuat SURYANETRA", error);
    throw new Error(
      "Model pemeriksaan gagal dimuat. Periksa koneksi saat mengunduh aset pertama kali, lalu coba lagi.",
    );
  });
  return pending;
}

export async function runTensor(data: Float32Array) {
  const { info, session } = await getModel();
  const input = new ort.Tensor("float32", data, [1, 3, height, width]);
  try {
    const result = await session.run({ [info.input_name]: input });
    try {
      const probabilities = result.probabilities;
      const heatmaps = result.heatmaps;
      if (
        probabilities?.dims.join() !== "1,12" ||
        heatmaps?.dims.join() !== "1,12,96,160"
      ) {
        throw new Error("Dimensi keluaran model tidak cocok.");
      }
      const scores = (probabilities.data as Float32Array).slice();
      const maps = (heatmaps.data as Float32Array).slice();
      if (!scores.every(Number.isFinite) || !maps.every(Number.isFinite))
        throw new Error("Keluaran model tidak valid.");
      return { scores, maps };
    } finally {
      Object.values(result).forEach((t) => t.dispose());
    }
  } catch (error) {
    console.error("Gagal menjalankan SURYANETRA", error);
    throw new Error(
      "Analisis gagal dijalankan pada perangkat ini. Tutup aplikasi lain, lalu ulangi pemeriksaan.",
    );
  } finally {
    input.dispose();
  }
}

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Peramban tidak dapat membaca piksel citra.");
  return { canvas, ctx };
}

function png(paint: (i: number) => number[]) {
  const { canvas, ctx } = surface(width, height);
  const pixels = ctx.createImageData(width, height);
  for (let i = 0; i < size; i++) pixels.data.set(paint(i), i * 4);
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}

function jet(value: number, center: number) {
  return 255 * Math.max(0, Math.min(1, 1.5 - Math.abs(4 * value - center)));
}

function originalDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Berkas citra gagal dibaca."));
    reader.readAsDataURL(file);
  });
}

export async function analyze(file: File, progress: (message: string) => void) {
  progress("Menyiapkan pemeriksaan");
  const original = await originalDataUrl(file);
  const image = new Image();
  image.src = original;
  try {
    await image.decode();
  } catch {
    throw new Error(
      "Citra tidak dapat dibaca. Pilih berkas gambar PNG atau JPEG yang utuh.",
    );
  }
  if (image.naturalWidth * image.naturalHeight > 24_000_000)
    throw new Error(
      "Citra melebihi 24 megapiksel. Potong bagian satu modul terlebih dahulu.",
    );
  const { ctx } = surface(image.naturalWidth, image.naturalHeight);
  ctx.drawImage(image, 0, 0);
  const pixels = preparePixels(
    ctx.getImageData(0, 0, image.naturalWidth, image.naturalHeight),
  );
  const { info } = await getModel();
  const data = new Float32Array(size * 3);
  for (let channel = 0; channel < 3; channel++)
    for (let i = 0; i < size; i++)
      data[channel * size + i] =
        (pixels[i] / 255 - info.preprocessing.mean[channel]) /
        info.preprocessing.std[channel];
  progress("Menganalisis kondisi panel");
  await new Promise((resolve) => setTimeout(resolve, 20));
  const { scores, maps } = await runTensor(data);
  const index = scores.reduce((best, v, i) => (v > scores[best] ? i : best), 0);
  const map = maps.subarray(index * size, (index + 1) * size);
  const empty = !map.some((v) => v > 0);
  progress("Menyiapkan hasil pemeriksaan");
  await new Promise((resolve) => setTimeout(resolve, 20));
  const aligned = png((i) => [pixels[i], pixels[i], pixels[i], 255]);
  const overlay = png((i) => [
    jet(map[i], 3),
    jet(map[i], 2),
    jet(map[i], 1),
    empty ? 0 : 255,
  ]);
  return { index, confidence: scores[index], original, aligned, overlay };
}
