import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// These check the built package, so they only run after `npm run build` (which `prepublishOnly` and CI do).
// Tests run from the repo root. (Under jsdom, `new URL(..., import.meta.url)` does not resolve to a file path, so use cwd.)
const path = (f: string) => resolve(process.cwd(), "dist", f);
const built = existsSync(path("react.js"));
const read = (f: string) => readFileSync(path(f), "utf8");

describe.skipIf(!built)("built package", () => {
  it('marks the React bindings "use client" so they work in the Next.js App Router', () => {
    expect(read("react.js").startsWith('"use client"')).toBe(true);
    expect(read("react.cjs").startsWith('"use client"')).toBe(true);
  });

  it("does not bundle a second copy of the core into the React entry, so hooks and `sounds` share one player", () => {
    for (const f of ["react.js", "react.cjs"]) {
      const src = read(f);
      expect(src).not.toContain("AudioContext");
      expect(src).toMatch(/apsoundly/);
    }
  });

  it("ships a browser bundle that exposes window.Apsoundly", () => {
    const src = read("apsoundly.global.js");
    expect(src).toContain("Apsoundly");
    expect(src.length).toBeLessThan(25_000);
  });

  it("ships type declarations for both entries", () => {
    for (const f of ["index.d.ts", "react.d.ts"]) expect(existsSync(path(f))).toBe(true);
    expect(read("react.d.ts")).toContain("SoundsProvider");
  });
});
