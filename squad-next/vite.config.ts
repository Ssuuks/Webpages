// BR-C V0-01: browser bundle only. tools/content (Node compiler), tests/ and e2e/ are never inputs.
// base "./" keeps the build relocatable (no fixed deploy path); no service worker (00 §8).
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: "public", // catalog.json (committed) + assets/ (copied from the lock by asset-audit --sync, gitignored)
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
    rollupOptions: { input: "index.html" },
  },
  server: { port: 5173, strictPort: true },
  // DIP-01 §5: a release build refuses a dev-profile catalog (provisional data) at load time.
  define: { __SQUAD_RELEASE__: JSON.stringify(process.env.SQUAD_NEXT_RELEASE === "1") },
});
