#!/usr/bin/env node
/**
 * Nimad Tak News — Instagram Importer (No Scraping)
 *
 * Supports two sanctioned workflows:
 *   A) Meta "Download your information" JSON export (posts_1.json / reels.json)
 *      node scripts/import-instagram.js --export ./path/to/export-folder
 *
 *   B) Official Instagram Graph API (requires INSTAGRAM_ACCESS_TOKEN & INSTAGRAM_USER_ID in .env)
 *      node scripts/import-instagram.js --api
 *
 * Note on refreshing a Long-Lived Instagram User Token (valid 60 days):
 *   curl -G "https://graph.instagram.com/refresh_access_token" \
 *     --data-urlencode "grant_type=ig_refresh_token" \
 *     --data-urlencode "access_token=$INSTAGRAM_ACCESS_TOKEN"
 */

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..");
const NEWS_FILE = path.join(ROOT_DIR, "data", "news.json");
const SITE_FILE = path.join(ROOT_DIR, "config", "site.json");
const PUBLIC_NEWS_DIR = path.join(ROOT_DIR, "public", "news");
const ENV_FILE = path.join(ROOT_DIR, ".env");

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

/**
 * Meta JSON exports often encode UTF-8 bytes (Devanagari / emojis) as Latin-1
 * escape sequences (e.g. "\u00e0\u00a4..."). This converts them back to UTF-8.
 */
function fixMetaEncoding(str) {
  if (!str) return "";
  try {
    // Only decode if string contains characteristic UTF-8-as-Latin1 markers
    if (/[\u00c0-\u00ff]{2,}/.test(str)) {
      const decoded = Buffer.from(str, "latin1").toString("utf8");
      if (!decoded.includes("\ufffd")) {
        return decoded;
      }
    }
  } catch {
    // Keep original string if decoding fails
  }
  return str;
}

function guessCategory(text) {
  const t = (text || "").toLowerCase();
  if (/क्राइम|पुलिस|चोरी|हत्या|गिरफ्तार|थाना|आरोपी|लूट|तस्करी|हादसा|कार्रवाई|crime|police|arrest/.test(t)) {
    return "क्राइम";
  }
  if (/चुनाव|नेता|विधायक|सांसद|भाजपा|कांग्रेस|सरकार|मंत्री|रैली|मतदान|संसद|politics|election/.test(t)) {
    return "राजनीति";
  }
  if (/मैच|खेल|क्रिकेट|कबड्डी|टूर्नामेंट|खिलाड़ी|जीत|हॉकी|फुटबॉल|स्टेडियम|match|cricket|sports/.test(t)) {
    return "खेल";
  }
  if (/बाजार|व्यापार|भाव|मंडी|किसान|फसल|कपास|सोयाबीन|सोना|चांदी|व्यापारी|mandi|market|business/.test(t)) {
    return "व्यापार";
  }
  if (/स्कूल|कॉलेज|परीक्षा|रिजल्ट|छात्र|शिक्षा|school|exam/.test(t)) {
    return "शिक्षा";
  }
  if (/बारिश|मौसम|तापमान|बाढ़|आंधी|ओले|ठंड|weather|rain/.test(t)) {
    return "मौसम";
  }
  return "निमाड़";
}

function extractTitleAndSummary(caption) {
  const clean = fixMetaEncoding(caption || "").trim();
  if (!clean) {
    return {
      title: "निमाड़ तक समाचार अपडेट",
      summary: "Nimad Tak News dispatch.",
      body: ""
    };
  }
  const firstLine = clean.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || clean;
  const title = firstLine.length > 140 ? `${firstLine.slice(0, 137)}...` : firstLine;
  const flat = clean.replace(/\s+/g, " ").trim();
  const summary = flat.length > 150 ? `${flat.slice(0, 147)}...` : flat;
  return { title, summary, body: clean };
}

function readExistingNews() {
  if (!fs.existsSync(NEWS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(NEWS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSiteConfig() {
  if (!fs.existsSync(SITE_FILE)) {
    return {
      editor: "Rauf Sheikh",
      instagram: "https://www.instagram.com/nimadtaknews"
    };
  }
  return JSON.parse(fs.readFileSync(SITE_FILE, "utf8"));
}

function writeNews(items) {
  const sorted = [...items].sort((a, b) => {
    return new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime();
  });
  fs.mkdirSync(path.dirname(NEWS_FILE), { recursive: true });
  fs.writeFileSync(NEWS_FILE, JSON.stringify(sorted, null, 2), "utf8");
  return sorted;
}

function findExportJsonFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (
        entry.isFile() &&
        /^(posts_\d+|reels|archived_posts|recently_deleted_content)\.json$/i.test(entry.name)
      ) {
        results.push(full);
      }
    }
  }
  walk(dir);
  return results;
}

function copyExportMedia(exportRoot, uri, id) {
  if (!uri) return { image: "", videoUrl: null };
  const cleanRel = uri.replace(/^\/+/, "");
  const srcCandidates = [
    path.join(exportRoot, cleanRel),
    path.join(exportRoot, "media", cleanRel)
  ];
  const srcPath = srcCandidates.find((p) => fs.existsSync(p));
  const ext = path.extname(cleanRel).toLowerCase() || ".jpg";
  const isVideo = [".mp4", ".mov", ".m4v", ".webm"].includes(ext);

  if (!srcPath) {
    return { image: "", videoUrl: null };
  }

  fs.mkdirSync(PUBLIC_NEWS_DIR, { recursive: true });
  const safeName = `${id}${ext}`;
  const destPath = path.join(PUBLIC_NEWS_DIR, safeName);
  if (!fs.existsSync(destPath)) {
    fs.copyFileSync(srcPath, destPath);
  }

  const publicUrl = `/public/news/${safeName}`;
  return isVideo
    ? { image: "", videoUrl: publicUrl }
    : { image: publicUrl, videoUrl: null };
}

function normalizeExportEntries(rawJson) {
  if (Array.isArray(rawJson)) return rawJson;
  if (rawJson && Array.isArray(rawJson.ig_reels_media)) return rawJson.ig_reels_media;
  if (rawJson && Array.isArray(rawJson.ig_other_media)) return rawJson.ig_other_media;
  if (rawJson && Array.isArray(rawJson.media)) return rawJson.media;
  return [];
}

function importFromExportFolder(exportDir) {
  const site = readSiteConfig();
  const defaultAuthor = `${site.editor} | Nimad Tak Desk`;
  const existing = readExistingNews();
  const existingIds = new Set(existing.map((item) => String(item.id)));

  const jsonFiles = findExportJsonFiles(exportDir);
  if (!jsonFiles.length) {
    throw new Error(
      `No Instagram export JSON files (posts_1.json / reels.json) found in: ${exportDir}`
    );
  }

  let added = 0;
  for (const file of jsonFiles) {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    const entries = normalizeExportEntries(parsed);

    for (const entry of entries) {
      const mediaList = Array.isArray(entry.media) ? entry.media : [entry];
      const primaryMedia = mediaList[0] || {};
      const caption = entry.title || primaryMedia.title || entry.caption || "";
      const rawTs = entry.creation_timestamp || primaryMedia.creation_timestamp;
      const timestampMs = rawTs ? (Number(rawTs) > 1e12 ? Number(rawTs) : Number(rawTs) * 1000) : Date.now();
      const publishedAt = new Date(timestampMs).toISOString();

      const idSeed = `${rawTs || ""}|${primaryMedia.uri || ""}|${caption.slice(0, 60)}`;
      const id = `ig-${crypto.createHash("sha1").update(idSeed).digest("hex").slice(0, 12)}`;

      if (existingIds.has(id)) continue;

      let chosenImage = "";
      let chosenVideo = null;
      for (const m of mediaList) {
        const copied = copyExportMedia(exportDir, m.uri, `${id}-${mediaList.indexOf(m)}`);
        if (copied.image && !chosenImage) chosenImage = copied.image;
        if (copied.videoUrl && !chosenVideo) chosenVideo = copied.videoUrl;
      }

      const { title, summary, body } = extractTitleAndSummary(caption);
      const item = {
        id,
        title,
        summary,
        body,
        category: guessCategory(body),
        image: chosenImage,
        videoUrl: chosenVideo,
        instagramUrl: entry.permalink || site.instagram,
        publishedAt,
        author: defaultAuthor
      };

      existing.push(item);
      existingIds.add(id);
      added++;
    }
  }

  const finalItems = writeNews(existing);
  console.log(`Export import complete. Added ${added} new items. Total items in news.json: ${finalItems.length}`);
}

async function importFromGraphApi() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;

  if (!token || !userId) {
    throw new Error(
      "Missing INSTAGRAM_ACCESS_TOKEN or INSTAGRAM_USER_ID in .env. Refusing to run Graph API import without credentials."
    );
  }

  const site = readSiteConfig();
  const defaultAuthor = `${site.editor} | Nimad Tak Desk`;
  const existing = readExistingNews();
  const existingIds = new Set(existing.map((item) => String(item.id)));

  let nextUrl =
    `https://graph.instagram.com/v21.0/${encodeURIComponent(userId)}/media` +
    `?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=50` +
    `&access_token=${encodeURIComponent(token)}`;

  let added = 0;
  let pageCount = 0;
  const maxPages = 10;

  while (nextUrl && pageCount < maxPages) {
    pageCount++;
    const res = await fetch(nextUrl);
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Instagram Graph API error (${res.status}): ${errBody}`);
    }
    const payload = await res.json();
    const records = Array.isArray(payload.data) ? payload.data : [];

    for (const post of records) {
      const id = `ig-${post.id}`;
      if (existingIds.has(id)) continue;

      const { title, summary, body } = extractTitleAndSummary(post.caption || "");
      const isVideo = post.media_type === "VIDEO";

      const item = {
        id,
        title,
        summary,
        body,
        category: guessCategory(body),
        image: isVideo ? post.thumbnail_url || "" : post.media_url || "",
        videoUrl: isVideo ? post.media_url || null : null,
        instagramUrl: post.permalink || site.instagram,
        publishedAt: post.timestamp ? new Date(post.timestamp).toISOString() : new Date().toISOString(),
        author: defaultAuthor
      };

      existing.push(item);
      existingIds.add(id);
      added++;
    }

    nextUrl = payload.paging && payload.paging.next ? payload.paging.next : null;
  }

  const finalItems = writeNews(existing);
  console.log(`Graph API import complete (${pageCount} page(s)). Added ${added} new items. Total: ${finalItems.length}`);
}

function printHelp() {
  console.log(`
Nimad Tak News — Instagram Importer

Usage:
  1) Import from Meta "Download your information" JSON export:
     node scripts/import-instagram.js --export ./instagram-export

  2) Import from Instagram Graph API (uses INSTAGRAM_ACCESS_TOKEN & INSTAGRAM_USER_ID in .env):
     node scripts/import-instagram.js --api
`);
}

(async function main() {
  loadEnv(ENV_FILE);
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args.includes("--api")) {
    await importFromGraphApi();
    return;
  }

  const exportFlagIdx = args.indexOf("--export");
  const exportDir =
    (exportFlagIdx !== -1 && args[exportFlagIdx + 1]) ||
    process.env.INSTAGRAM_EXPORT_DIR ||
    path.join(ROOT_DIR, "instagram-export");

  importFromExportFolder(path.resolve(exportDir));
})().catch((err) => {
  console.error("Import failed:", err.message);
  process.exit(1);
});
