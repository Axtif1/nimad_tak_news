#!/usr/bin/env node
/**
 * Nimad Tak News — Zero-Dependency Editorial Server & Admin API
 * Serves static site + /data/news.json + /config/site.json + password-protected /admin API.
 */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_FILE = path.join(ROOT_DIR, ".env");
const NEWS_FILE = path.join(ROOT_DIR, "data", "news.json");
const SITE_FILE = path.join(ROOT_DIR, "config", "site.json");
const PUBLIC_NEWS_DIR = path.join(ROOT_DIR, "public", "news");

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

loadEnv(ENV_FILE);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const COOKIE_NAME = "nimad_admin_session";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon"
};

function readSiteConfig() {
  try {
    return JSON.parse(fs.readFileSync(SITE_FILE, "utf8"));
  } catch {
    return {
      editor: "Rauf Sheikh",
      instagram: "https://www.instagram.com/nimadtaknews"
    };
  }
}

function readNews() {
  if (!fs.existsSync(NEWS_FILE)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(NEWS_FILE, "utf8"));
    return Array.isArray(data) ? sortNews(data) : [];
  } catch {
    return [];
  }
}

function sortNews(items) {
  return [...items].sort(
    (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
  );
}

function writeNews(items) {
  const sorted = sortNews(items);
  fs.mkdirSync(path.dirname(NEWS_FILE), { recursive: true });
  fs.writeFileSync(NEWS_FILE, JSON.stringify(sorted, null, 2), "utf8");
  return sorted;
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

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const map = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return map;
}

function createSessionToken() {
  const payload = `${Date.now()}.${crypto.randomBytes(12).toString("hex")}`;
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [ts, nonce, sig] = parts;
  const payload = `${ts}.${nonce}`;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  // 24-hour session validity
  return Date.now() - Number(ts) < 24 * 60 * 60 * 1000;
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

function readJsonBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function parseBulkBlocks(rawText) {
  const site = readSiteConfig();
  const defaultAuthor = `${site.editor} | Nimad Tak Desk`;
  const blocks = String(rawText || "")
    .split(/^\s*---\s*$/m)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split(/\r?\n/);
    let instagramUrl = site.instagram;
    let image = "";
    let videoUrl = null;
    let category = "";
    let publishedAt = new Date(Date.now() - idx * 60000).toISOString();
    const captionLines = [];

    for (const line of lines) {
      const m = line.match(/^(URL|INSTAGRAM|IMAGE|VIDEO|CATEGORY|DATE)\s*:\s*(.+)$/i);
      if (m) {
        const key = m[1].toUpperCase();
        const val = m[2].trim();
        if (key === "URL" || key === "INSTAGRAM") instagramUrl = val;
        else if (key === "IMAGE") image = val;
        else if (key === "VIDEO") videoUrl = val || null;
        else if (key === "CATEGORY") category = val;
        else if (key === "DATE" && !Number.isNaN(new Date(val).getTime())) {
          publishedAt = new Date(val).toISOString();
        }
      } else {
        captionLines.push(line);
      }
    }

    const body = captionLines.join("\n").trim();
    const firstLine = captionLines.find((l) => l.trim()) || "निमाड़ तक समाचार";
    const title = firstLine.length > 140 ? `${firstLine.slice(0, 137)}...` : firstLine;
    const flat = body.replace(/\s+/g, " ").trim();
    const summary = flat.length > 150 ? `${flat.slice(0, 147)}...` : flat;
    const id = `bulk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;

    return {
      id,
      title,
      summary,
      body,
      category: category || guessCategory(body),
      image,
      videoUrl,
      instagramUrl,
      publishedAt,
      author: defaultAuthor
    };
  });
}

async function handleApi(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/admin/me") {
    return sendJson(res, 200, {
      authenticated: isAuthenticated(req),
      storageMode: "local"
    });
  }

  if (req.method === "POST" && pathname === "/api/admin/login") {
    const configuredPw = process.env.ADMIN_PASSWORD;
    if (!configuredPw) {
      return sendJson(res, 500, {
        error: "ADMIN_PASSWORD is not configured in .env on the server."
      });
    }
    const { password } = await readJsonBody(req, 16 * 1024);
    const pwBuf = Buffer.from(String(password || ""));
    const cfgBuf = Buffer.from(configuredPw);
    const valid = pwBuf.length === cfgBuf.length && crypto.timingSafeEqual(pwBuf, cfgBuf);
    if (!valid) {
      return sendJson(res, 401, { error: "Invalid password." });
    }
    const token = createSessionToken();
    return sendJson(
      res,
      200,
      { authenticated: true },
      {
        "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`
      }
    );
  }

  if (req.method === "POST" && pathname === "/api/admin/logout") {
    return sendJson(
      res,
      200,
      { authenticated: false },
      {
        "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
      }
    );
  }

  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  if (req.method === "GET" && pathname === "/api/admin/news") {
    return sendJson(res, 200, { items: readNews() });
  }

  if (req.method === "POST" && pathname === "/api/admin/news") {
    const payload = await readJsonBody(req);
    const site = readSiteConfig();
    const items = readNews();

    const title = String(payload.title || "").trim();
    const body = String(payload.body || payload.summary || "").trim();
    if (!title) {
      return sendJson(res, 400, { error: "Headline (title) is required." });
    }

    const flatSummary = String(payload.summary || body).replace(/\s+/g, " ").trim();
    const summary = flatSummary.length > 180 ? `${flatSummary.slice(0, 177)}...` : flatSummary;
    const id = String(payload.id || "").trim() || `nt-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const publishedAt =
      payload.publishedAt && !Number.isNaN(new Date(payload.publishedAt).getTime())
        ? new Date(payload.publishedAt).toISOString()
        : new Date().toISOString();

    const record = {
      id,
      title,
      summary,
      body: body || summary,
      category: String(payload.category || "").trim() || guessCategory(`${title} ${body}`),
      image: String(payload.image || "").trim(),
      videoUrl: payload.videoUrl ? String(payload.videoUrl).trim() : null,
      instagramUrl: String(payload.instagramUrl || site.instagram).trim(),
      publishedAt,
      author: String(payload.author || `${site.editor} | Nimad Tak Desk`).trim()
    };

    const existingIdx = items.findIndex((i) => String(i.id) === id);
    if (existingIdx !== -1) {
      items[existingIdx] = record;
    } else {
      items.push(record);
    }

    const sorted = writeNews(items);
    return sendJson(res, 200, { item: record, total: sorted.length });
  }

  if (req.method === "DELETE" && pathname.startsWith("/api/admin/news/")) {
    const id = decodeURIComponent(pathname.slice("/api/admin/news/".length));
    const items = readNews();
    const filtered = items.filter((i) => String(i.id) !== id);
    if (filtered.length === items.length) {
      return sendJson(res, 404, { error: "Item not found." });
    }
    const sorted = writeNews(filtered);
    return sendJson(res, 200, { deleted: id, total: sorted.length });
  }

  if (req.method === "POST" && pathname === "/api/admin/bulk-import") {
    const { text } = await readJsonBody(req);
    const parsed = parseBulkBlocks(text);
    if (!parsed.length) {
      return sendJson(res, 400, { error: "No captions found. Separate items with --- on its own line." });
    }
    const items = readNews();
    const sorted = writeNews([...parsed, ...items]);
    return sendJson(res, 200, { added: parsed.length, total: sorted.length });
  }

  if (req.method === "POST" && pathname === "/api/admin/upload") {
    const { filename, dataUrl } = await readJsonBody(req, 15 * 1024 * 1024);
    const match = String(dataUrl || "").match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
    if (!match) {
      return sendJson(res, 400, { error: "Invalid image format. Upload PNG, JPG, WEBP, or GIF." });
    }
    const extMap = {
      "image/png": ".png",
      "image/jpeg": ".jpg",
      "image/jpg": ".jpg",
      "image/webp": ".webp",
      "image/gif": ".gif"
    };
    const ext = extMap[match[1].toLowerCase()] || ".jpg";
    const safeBase = path
      .basename(String(filename || "upload"), path.extname(String(filename || "")))
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 40) || "news";
    const outName = `${safeBase}-${Date.now().toString(36)}${ext}`;

    fs.mkdirSync(PUBLIC_NEWS_DIR, { recursive: true });
    fs.writeFileSync(path.join(PUBLIC_NEWS_DIR, outName), Buffer.from(match[2], "base64"));
    return sendJson(res, 200, { path: `/public/news/${outName}` });
  }

  if (req.method === "GET" && pathname === "/api/admin/site") {
    return sendJson(res, 200, { site: readSiteConfig() });
  }

  if (req.method === "POST" && pathname === "/api/admin/site") {
    const payload = await readJsonBody(req);
    const current = readSiteConfig();
    const updated = {
      ...current,
      name: String(payload.name ?? current.name).trim(),
      nameHindi: String(payload.nameHindi ?? current.nameHindi).trim(),
      handle: String(payload.handle ?? current.handle).trim(),
      editor: String(payload.editor ?? current.editor).trim(),
      tagline: String(payload.tagline ?? current.tagline).trim(),
      description: String(payload.description ?? current.description).trim(),
      followers: String(payload.followers ?? current.followers).trim(),
      posts: String(payload.posts ?? current.posts).trim(),
      instagram: String(payload.instagram ?? current.instagram).trim(),
      promotions: String(payload.promotions ?? current.promotions).trim()
    };
    fs.writeFileSync(SITE_FILE, JSON.stringify(updated, null, 2), "utf8");
    return sendJson(res, 200, { site: updated });
  }

  return sendJson(res, 404, { error: "API route not found." });
}

function serveStatic(req, res, pathname) {
  let relPath = pathname;
  if (relPath === "/" || relPath === "") relPath = "/index.html";
  else if (relPath === "/admin" || relPath === "/admin/") relPath = "/admin.html";
  else if (relPath === "/about" || relPath === "/about/") relPath = "/about.html";
  else if (relPath === "/article" || relPath === "/article/") relPath = "/article.html";

  // Block direct access to .env, scripts, server.js
  if (/^\/(\.env|server\.js|package\.json|scripts\/)/i.test(relPath)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  const safePath = path.normalize(path.join(ROOT_DIR, relPath));
  if (!safePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(safePath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  const headers = { "Content-Type": mime };
  if (ext === ".json") {
    headers["Cache-Control"] = "no-store";
  }
  res.writeHead(200, headers);
  fs.createReadStream(safePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url.pathname);
    } else {
      serveStatic(req, res, url.pathname);
    }
  } catch (err) {
    console.error("Request error:", err);
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Nimad Tak News server running at http://localhost:${PORT}`);
  console.log(`Admin desk available at http://localhost:${PORT}/admin`);
});
