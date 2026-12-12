import { defineConfig } from "tsup";

export default defineConfig([
  // Core: framework-agnostic.
  { entry: { index: "src/index.ts" }, format: ["esm", "cjs"], dts: true, sourcemap: true, treeshake: true, target: "es2020", outDir: "dist" },
  // React bindings. "use client" so it works in the Next.js App Router.
  { entry: { react: "src/react.tsx" }, format: ["esm", "cjs"], dts: true, sourcemap: false, treeshake: true, target: "es2020", outDir: "dist", external: ["react", "react-dom", "apsoundly"] },
  // One file for <script> tags and CDNs: window.Apsoundly
  { entry: { "apsoundly.global": "src/index.ts" }, format: ["iife"], globalName: "Apsoundly", minify: true, target: "es2019", outDir: "dist", outExtension: () => ({ js: ".js" }) },
]);
