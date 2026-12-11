// BR-C V0-01: browser bundle only. tools/content (Node compiler), tests/ and e2e/ are never inputs.
// base "./" keeps the build relocatable (no fixed deploy path); no service worker (00 §8).
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: "public", // catalog.json + adopted assets (DIP-01 §4-9); absent until V0-03
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
    rollupOptions: { input: "index.html" },
  },
  server: { port: 5173, strictPort: true },
});
