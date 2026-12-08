#!/usr/bin/env node
/**
 * Builds static output into ./dist for Vercel deployment.
 * Prevents Vercel's special `public/` root override from hiding /css, /js, /data, /config.
 */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const htmlFiles = ["index.html", "article.html", "about.html", "admin.html"];
for (const file of htmlFiles) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(DIST, file));
  }
}

const dirs = ["css", "js", "config", "data", "public"];
for (const dir of dirs) {
  const srcDir = path.join(ROOT, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(DIST, dir), { recursive: true });
  }
}

console.log("Built ./dist for Vercel deployment.");
