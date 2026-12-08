// PIL.ImageOps.contain followed by Pillow's separable 8-bit bilinear filter.
export const width = 160;
export const height = 96;
const precision = 2 ** 22;

function roundEven(value: number) {
  const lower = Math.floor(value);
  return value - lower === 0.5 ? lower + (lower % 2) : Math.round(value);
}

function filterWeights(sourceSize: number, outputSize: number) {
  const scale = sourceSize / outputSize;
  const support = Math.max(1, scale);
  return Array.from({ length: outputSize }, (_, pos) => {
    const center = (pos + 0.5) * scale;
    const start = Math.max(0, Math.trunc(center - support + 0.5));
    const end = Math.min(sourceSize, Math.trunc(center + support + 0.5));
    const weights = Array.from({ length: end - start }, (_, i) =>
      Math.max(0, 1 - Math.abs((i + start - center + 0.5) / support)),
    );
    const sum = weights.reduce((a, b) => a + b, 0);
    return {
      start,
      weights: weights.map((w) => Math.floor((w / sum) * precision + 0.5)),
    };
  });
}

function sample(
  pixels: Uint8Array,
  offset: number,
  stride: number,
  weights: number[],
) {
  let sum = precision / 2;
  for (let i = 0; i < weights.length; i++)
    sum += pixels[offset + i * stride] * weights[i];
  return Math.min(255, Math.floor(sum / precision));
}

export function preparePixels(data: ImageData) {
  const sw = data.width;
  const sh = data.height;
  const dw = sw / sh < width / height ? roundEven((sw / sh) * height) : width;
  const dh = sw / sh > width / height ? roundEven((sh / sw) * width) : height;
  if (dw < 1 || dh < 1)
    throw new Error(
      "Proporsi citra terlalu ekstrem. Pilih citra satu modul panel.",
    );
  const gray = new Uint8Array(sw * sh);
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4;
    if (data.data[p + 3] !== 255)
      throw new Error(
        "Citra memiliki bagian transparan. Pilih citra termal dengan latar utuh.",
      );
    gray[i] =
      (19595 * data.data[p] +
        38470 * data.data[p + 1] +
        7471 * data.data[p + 2] +
        32768) >>
      16;
  }
  const rows = new Uint8Array(dw * sh);
  const xs = filterWeights(sw, dw);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < dw; x++)
      rows[y * dw + x] = sample(gray, y * sw + xs[x].start, 1, xs[x].weights);
  const resized = new Uint8Array(dw * dh);
  const ys = filterWeights(sh, dh);
  for (let y = 0; y < dh; y++)
    for (let x = 0; x < dw; x++)
      resized[y * dw + x] = sample(
        rows,
        ys[y].start * dw + x,
        dw,
        ys[y].weights,
      );
  const aligned = new Uint8Array(width * height);
  aligned.fill(Math.floor(resized.reduce((a, b) => a + b, 0) / resized.length));
  const left = Math.floor((width - dw) / 2);
  const top = Math.floor((height - dh) / 2);
  for (let y = 0; y < dh; y++)
    aligned.set(
      resized.subarray(y * dw, (y + 1) * dw),
      (top + y) * width + left,
    );
  return aligned;
}
