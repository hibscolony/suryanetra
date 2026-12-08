// Run from project root. CHROME_PATH may point to a local Chromium executable.
import { execFileSync } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "vite";
import { chromium } from "@playwright/test";

const tmp = await mkdtemp(path.join(tmpdir(), "suryanetra-test-"));
let server, browser;
try {
  const fixture = path.join(tmp, "fixture.json");
  execFileSync(process.env.PYTHON || "python", [
    "scripts/model-fixtures.py",
    fixture,
  ]);
  await build({
    configFile: false,
    base: "/suryanetra/",
    publicDir: false,
    logLevel: "warn",
    plugins: [
      {
        name: "validation-entry",
        resolveId(id) {
          if (id === "verify-entry") return "\0verify-entry";
        },
        load(id) {
          if (id === "\0verify-entry")
            return "export {runTensor,analyze} from '/src/model.ts';export {preparePixels} from '/src/preprocess.ts'";
        },
      },
    ],
    build: {
      outDir: path.join(tmp, "bundle"),
      emptyOutDir: true,
      rollupOptions: {
        input: "verify-entry",
        preserveEntrySignatures: "strict",
        output: { entryFileNames: "verify.js" },
      },
    },
  });
  server = createServer(async (req, res) => {
    const target = new URL(req.url, "http://localhost").pathname;
    if (target === "/suryanetra/") {
      res.end(
        '<!doctype html><link rel="icon" href="data:,"><title>Uji inferensi</title>',
      );
      return;
    }
    const asset = target.slice("/suryanetra/".length);
    const directory = asset.startsWith("model/")
      ? path.resolve("public")
      : path.join(tmp, "bundle");
    const file = path.resolve(directory, asset);
    if (!file.startsWith(directory + path.sep)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const s = await stat(file);
      const type = {
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
        ".json": "application/json",
      };
      res.writeHead(200, {
        "Content-Length": s.size,
        "Content-Type": type[path.extname(file)] || "application/octet-stream",
      });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
  });
  const page = await browser.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  await page.goto("http://127.0.0.1:" + server.address().port + "/suryanetra/");
  const checks = await page.evaluate(
    async (f) => {
      const { analyze, runTensor, preparePixels } = await import("./verify.js");
      const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const floats = (b64) => new Float32Array(bytes(b64).buffer);
      const maxDiff = (a, b) =>
        a.reduce((max, v, i) => Math.max(max, Math.abs(v - b[i])), 0);
      const matched = [];
      for (const { shape, png, pixels } of f.cases) {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = shape;
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.src = "data:image/png;base64," + png;
        await img.decode();
        ctx.drawImage(img, 0, 0);
        const prepared = preparePixels(ctx.getImageData(0, 0, ...shape));
        const error = maxDiff(prepared, bytes(pixels));
        if (error !== 0)
          throw new Error("Pillow mismatch " + shape + ", max error " + error);
        matched.push(shape.join("×"));
      }
      const { scores, maps } = await runTensor(floats(f.image));
      const scoreError = maxDiff(scores, floats(f.probabilities));
      const mapError = maxDiff(maps, floats(f.heatmaps));
      if (!(scoreError < 0.0001 && mapError < 0.003))
        throw new Error("Reference output mismatch " + [scoreError, mapError]);
      async function decode(url) {
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, img.width, img.height);
      }
      const thermal = [];
      for (const [label, source] of Object.entries(f.thermal)) {
        const file = new File([bytes(source)], label + ".jpg", {
          type: "image/jpeg",
        });
        const result = await analyze(file, () => {});
        const gray = preparePixels(await decode(result.original));
        const aligned = (await decode(result.aligned)).data;
        const overlay = (await decode(result.overlay)).data;
        const input = new Float32Array(gray.length * 3);
        for (let c = 0; c < 3; c++)
          gray.forEach(
            (v, i) =>
              (input[c * gray.length + i] =
                (v / 255 - f.preprocessing.mean[c]) / f.preprocessing.std[c]),
          );
        const raw = await runTensor(input);
        const cls = raw.scores.indexOf(Math.max(...raw.scores));
        if (result.index !== cls || result.confidence !== raw.scores[cls])
          throw new Error("Incorrect classification");
        const map = raw.maps.slice(cls * gray.length, (cls + 1) * gray.length);
        const empty = !map.some((v) => v > 0);
        for (let i = 0; i < gray.length; i++) {
          const expected = [3, 2, 1].map((k) =>
            Math.round(
              255 * Math.max(0, Math.min(1, 1.5 - Math.abs(4 * map[i] - k))),
            ),
          );
          for (let c = 0; c < 3; c++) {
            if (aligned[4 * i + c] !== gray[i])
              throw new Error("Incorrect image alignment");
            if (!empty && Math.abs(expected[c] - overlay[4 * i + c]) > 1)
              throw new Error("Incorrect Grad-CAM channel or color");
          }
          if (overlay[4 * i + 3] !== (empty ? 0 : 255))
            throw new Error("Incorrect overlay alpha");
        }
        thermal.push({
          sample: label,
          predicted: Object.keys(f.thermal)[cls],
          confidence: +result.confidence.toFixed(4),
        });
      }
      return {
        pillow: f.pillow,
        matched,
        scoreError,
        mapError,
        referenceClass: scores.indexOf(Math.max(...scores)),
        thermal,
      };
    },
    JSON.parse(await readFile(fixture, "utf8")),
  );
  console.log(
    JSON.stringify({ browser: browser.version(), ...checks }, null, 2),
  );
} finally {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  await rm(tmp, { recursive: true, force: true });
}
