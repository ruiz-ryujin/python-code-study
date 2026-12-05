#!/usr/bin/env node
/* CodeMirror 6 を単一ファイル js/vendor/cm.js にバンドルする。
   CDNのESMを複数読むと @codemirror/state が二重化して壊れるため、
   esbuild で束ねて同梱する（判断記録は DESIGN.md「第1段階」参照）。
   使い方: node tools/build_cm.mjs （初回は tools/cm で npm install する） */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const cmDir = join(here, "cm");
if (!existsSync(join(cmDir, "node_modules"))) {
  execFileSync("npm", ["install", "--prefix", cmDir], { stdio: "inherit" });
}
const esbuild = await import(join(cmDir, "node_modules/esbuild/lib/main.js"));
const out = join(here, "../js/vendor/cm.js");
await esbuild.build({
  entryPoints: [join(cmDir, "entry.js")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  outfile: out,
  banner: { js: "/* CodeMirror 6.0.2 bundle (MIT) — built by tools/build_cm.mjs from tools/cm/entry.js */" },
});
console.log("built", out);
