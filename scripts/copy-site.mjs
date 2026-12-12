// Keeps the landing page's copy of the browser bundle in sync with the build.
import { copyFileSync, existsSync } from "node:fs";

const from = new URL("../dist/apsoundly.global.js", import.meta.url);
if (!existsSync(from)) throw new Error("Run the build first: dist/apsoundly.global.js is missing");
copyFileSync(from, new URL("../docs/apsoundly.js", import.meta.url));
console.log("copied browser bundle to docs/apsoundly.js");
