import { defineConfig } from "vite";
import { readFileSync, renameSync } from "node:fs";

export default defineConfig({
  publicDir: false,
  plugins: [{
    name: "assets",
    buildStart() {
      this.addWatchFile("assets/js/han.min.js");
      this.emitFile({ type: "asset", name: "han.min.js", originalFileName: "assets/js/han.min.js",
        source: readFileSync("assets/js/han.min.js") });
    },
    writeBundle() {
      renameSync("_site/assets/manifest.json", "_data/siteAssets.json");
    },
  }],
  preview: { headers: { "Cache-Control": "no-cache" } },
  css: {
    preprocessorOptions: {
      scss: { silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function"] },
    },
  },
  build: {
    outDir: "_site",
    emptyOutDir: false,
    sourcemap: true,
    manifest: "assets/manifest.json",
    rolldownOptions: {
      input: {
        main: "assets/js/main.ts",
        style: "assets/css/style.scss",
        interviews: "assets/css/interviews.scss",
        giscus: "assets/css/giscus.scss",
      },
      output: {
        entryFileNames: "assets/js/[name]-[hash].js",
        chunkFileNames: "assets/js/[name]-[hash].js",
        assetFileNames: ({ names }) => names.some((name) => name.endsWith(".js"))
          ? "assets/js/[name]-[hash][extname]" : "assets/css/[name]-[hash][extname]",
      },
    },
  },
});
