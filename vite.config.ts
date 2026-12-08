import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  base: "/suryanetra/",
  plugins: [tailwind()],
  build: { target: "es2022", assetsInlineLimit: 0 },
});
