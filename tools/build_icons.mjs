#!/usr/bin/env node
/* Lucide（0.469.0, ISC License）から、このアプリで使うアイコンだけを抽出して
   js/icons.js を生成する。CDNに依存せずオフラインでもアイコンが消えないための
   ビルド時取り込み（判断記録は DESIGN.md「第1段階」参照）。
   使い方: node tools/build_icons.mjs  （UMDを /tmp にダウンロードして抽出する） */
import { execFileSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const VERSION = "0.469.0";
const UMD = "/tmp/lucide.min.js";
if (!existsSync(UMD)) {
  execFileSync("curl", ["-sL", `https://cdn.jsdelivr.net/npm/lucide@${VERSION}/dist/umd/lucide.min.js`, "-o", UMD]);
}
const require = createRequire(import.meta.url);
const lucide = require(UMD);

// kebab-case 名の一覧（カテゴリ／単元／UI）。増やす時はここに足して再実行する。
const NAMES = [
  // カテゴリ
  "graduation-cap", "sprout", "wrench", "rocket", "gift",
  // 基礎学習
  "type", "git-branch", "repeat", "refresh-ccw", "list", "square-function",
  "book-open", "triangle-alert", "layout-grid", "layers",
  // 実践・入門
  "terminal", "search", "text", "list-checks", "shapes", "dices", "hash",
  "arrow-down-up", "grid-2x2", "milestone",
  // 実践・基礎
  "sigma", "crosshair", "table-2", "network", "iteration-ccw", "coins",
  "gauge", "database", "scissors", "trophy",
  // 実践・応用
  "puzzle", "route", "combine", "pyramid", "target", "percent",
  "minimize-2", "factory", "waypoints", "crown",
  // おまけ
  "bot", "message-square", "workflow", "brain", "file-text", "sparkles",
  "users", "shield-check", "lock", "plug",
  // UI
  "settings", "play", "check", "x", "lightbulb", "eye", "rotate-ccw",
  "download", "upload", "trash-2", "chevron-right", "arrow-left",
];

const pascal = (s) => s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
function serialize(node) {
  const [tag, attrs, children] = node;
  const attrStr = Object.entries(attrs || {}).map(([k, v]) => `${k}="${v}"`).join(" ");
  const inner = (children || []).map(serialize).join("");
  return `<${tag}${attrStr ? " " + attrStr : ""}>${inner}</${tag}>`;
}

const out = {};
for (const name of NAMES) {
  const node = lucide.icons[pascal(name)];
  if (!node) { console.error("missing icon:", name); process.exit(1); }
  out[name] = node[2].map(serialize).join("");
}

const body = `/* 生成物（手編集禁止）: tools/build_icons.mjs が Lucide ${VERSION}（ISC License）から
   必要アイコンのSVGパスだけを抽出したもの。window.ICONS に name -> svg内側HTML を持つ。 */
"use strict";
window.ICONS = ${JSON.stringify(out, null, 1)};
window.iconSvg = function (name, size) {
  const inner = window.ICONS[name];
  if (!inner) return "";
  const s = size || 22;
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
};
window.applyIcons = function (scope) {
  (scope || document).querySelectorAll("i[data-lucide]").forEach((el) => {
    const name = el.getAttribute("data-lucide");
    const size = el.getAttribute("data-size");
    const span = document.createElement("span");
    span.className = "ic";
    span.innerHTML = window.iconSvg(name, size ? parseInt(size, 10) : 22);
    el.replaceWith(span);
  });
};
`;
writeFileSync(new URL("../js/icons.js", import.meta.url), body);
console.log(`icons.js generated: ${NAMES.length} icons, ${body.length} bytes`);
