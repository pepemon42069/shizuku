import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";

// Library-mode build. `pnpm dev` ignores this `build` block and serves the
// dev/ playground via index.html; `pnpm build` emits dist/ from src/index.ts.
export default defineConfig({
  plugins: [
    react(),
    dts({
      // Emit declarations for the library source only — never the playground.
      tsconfigPath: "./tsconfig.build.json",
      include: ["src"],
      exclude: ["dev"],
      insertTypesEntry: true,
    }),
  ],
  build: {
    // Don't copy the dev playground's public/ assets (e.g. the backdrop photo)
    // into dist — only the library bundle + types should ship.
    copyPublicDir: false,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      name: "Shizuku",
      formats: ["es", "cjs"],
      // Filenames must match the package.json "exports" map exactly.
      fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
    },
    rollupOptions: {
      // Never bundle React; consumers provide it. `react/jsx-runtime` MUST be
      // listed or the JSX helper gets bundled -> duplicate React in consumers.
      external: ["react", "react-dom", "react/jsx-runtime"],
      output: {
        globals: { react: "React", "react-dom": "ReactDOM" },
        // The glass components are client-only (canvas/SVG/backdrop-filter), so
        // mark the whole package "use client" for React Server Component apps
        // (Next.js App Router). Emitted at the very top of every chunk.
        banner: '"use client";',
      },
    },
    sourcemap: true,
    minify: false,
  },
});
