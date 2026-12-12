// The bundler drops module-level directives, but the React bindings use hooks, so Next.js's App Router needs "use client" at the top.
import { readFileSync, writeFileSync } from "node:fs";

for (const f of ["dist/react.js", "dist/react.cjs"]) {
  const url = new URL(`../${f}`, import.meta.url);
  const src = readFileSync(url, "utf8");
  if (!/^\s*["']use client["']/.test(src)) writeFileSync(url, `"use client";\n${src}`);
}
console.log('added "use client" to the React entry');
