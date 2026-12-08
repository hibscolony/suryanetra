import { chromium, expect } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
const url = process.argv[2] || "http://localhost:4175/suryanetra/";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 950 },
  });
  const page = await ctx.newPage(),
    errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(url);
  await expect(page.getByText("Siap digunakan luring")).toBeVisible({
    timeout: 120000,
  });
  await page.screenshot({ path: join(tmpdir(), "suryanetra-desktop.png") });
  await page.getByRole("link", { name: "Mulai Inspeksi" }).click();
  await page.getByLabel("ID panel", { exact: true }).fill("QA-001");
  await page.getByLabel("Lokasi PLTS").fill("Lokasi uji");
  await page
    .getByLabel("Pilih citra termal")
    .setInputFiles("public/media/Hot-Spot.jpg");
  await page.getByRole("button", { name: "Periksa Kondisi Panel" }).click();
  await expect(
    page.getByText("Diagnosis Awal Tersedia", { exact: true }),
  ).toBeVisible({ timeout: 90000 });
  await expect(page.getByAltText("Sorotan perhatian model")).toBeVisible();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    for (const image of await page.locator(".images figure img").all()) {
      const fits = await image.evaluate((img) => {
        const frame = img.closest("figure").firstElementChild.getBoundingClientRect();
        const bounds = img.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 &&
          bounds.left >= frame.left && bounds.top >= frame.top &&
          bounds.right <= frame.right && bounds.bottom <= frame.bottom;
      });
      expect(fits, "Citra harus berada di dalam bingkai pada lebar " + width).toBe(true);
    }
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.locator("input[type=range]").fill("35");
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Konfirmasi Hasil" }).click();
  await page.getByRole("button", { name: "Koreksi Kondisi Panel" }).click();
  await page.getByLabel("Kondisi hasil pemeriksaan langsung").selectOption("1");
  await page
    .getByRole("button", { name: "Tandai untuk Pemeriksaan Lanjutan" })
    .click();
  await page.getByLabel("Catatan petugas").fill("Uji tindak lanjut.");
  await page.getByRole("button", { name: "Simpan Pemeriksaan" }).click();
  await expect(
    page.getByText("Pemeriksaan tersimpan di perangkat ini."),
  ).toBeVisible();
  await page.pdf({
    path: join(tmpdir(), "suryanetra-laporan.pdf"),
    printBackground: true,
  });
  const detail = page.url();
  await page.reload();
  await expect(page.getByLabel("Catatan petugas")).toHaveValue(
    "Uji tindak lanjut.",
  );
  await ctx.setOffline(true);
  await page.reload();
  await expect(page.getByAltText("Sorotan perhatian model")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".mobileNav").getByText("Beranda").click();
  await page.screenshot({ path: join(tmpdir(), "suryanetra-mobile.png") });
  for (const name of ["Panduan", "Tentang", "Riwayat", "Inspeksi"]) {
    await page.locator(".mobileNav").getByText(name, { exact: true }).click();
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("Lebar meluap pada " + name);
  }
  await page
    .getByLabel("Pilih citra termal")
    .setInputFiles("public/media/Shadowing.jpg");
  await page.getByRole("button", { name: "Periksa Kondisi Panel" }).click();
  await expect(
    page.getByText("Perlu Pemeriksaan Lebih Lanjut", { exact: true }),
  ).toBeVisible({ timeout: 90000 });
  await page.locator(".mobileNav").getByText("Riwayat").click();
  await page.getByPlaceholder("ID panel, lokasi, petugas…").fill("QA-001");
  await page
    .getByLabel("Status pekerjaan")
    .selectOption("Memerlukan Tindak Lanjut");
  await page.getByRole("button", { name: /QA-001/ }).click();
  await expect(page).toHaveURL(detail);
  await page.locator(".mobileNav").getByText("Riwayat").click();
  page.once("dialog", async (d) => d.accept());
  await page.getByRole("button", { name: "Hapus pemeriksaan" }).click();
  await expect(page.getByText("Belum ada pemeriksaan")).toBeVisible();
  if (errors.length) throw Error(errors.join("\n"));
  console.log(
    "Lulus: unggahan, dua ambang prediksi, sorotan, koreksi, laporan PDF, riwayat, pencarian, filter, hapus, tampilan desktop/ponsel dan inferensi luring.",
    url,
  );
} finally {
  await browser.close();
}
