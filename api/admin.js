/**
 * Vercel Serverless Handler for /api/admin/*
 * Supports password authentication via ADMIN_PASSWORD env var.
 * If GITHUB_TOKEN is configured in Vercel Environment Variables,
 * edits to /data/news.json and uploads to /public/news/ are committed
 * directly to GitHub (triggering an automatic Vercel redeploy).
 */

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const COOKIE_NAME = "nimad_admin_session";
const DEFAULT_REPO = process.env.GITHUB_REPO || "Axtif1/News";
const DEFAULT_BRANCH = process.env.GITHUB_BRANCH || "main";

function getSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "fallback-ephemeral-secret";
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
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [ts, nonce, sig] = parts;
  const payload = `${ts}.${nonce}`;
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  return Date.now() - Number(ts) < 24 * 60 * 60 * 1000;
}

function isAuthenticated(req) {
  return verifySessionToken(parseCookies(req)[COOKIE_NAME]);
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

function readLocalJson(relPath, fallback) {
  try {
    const full = path.join(process.cwd(), relPath);
    return JSON.parse(fs.readFileSync(full, "utf8"));
  } catch {
    return fallback;
  }
}

function sortNews(items) {
  return [...items].sort(
    (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
  );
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

function parseBulkBlocks(rawText, site) {
  const defaultAuthor = `${site.editor || "Rauf Sheikh"} | Nimad Tak Desk`;
  const blocks = String(rawText || "")
    .split(/^\s*---\s*$/m)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split(/\r?\n/);
    let instagramUrl = site.instagram || "https://www.instagram.com/nimadtaknews";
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

async function githubGetFile(repoPath) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;
  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${repoPath}?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "nimad-tak-news-admin"
    }
  });
  if (res.status === 404) return { sha: null, content: null };
  if (!res.ok) {
    throw new Error(`GitHub read failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const decoded = data.content ? Buffer.from(data.content, "base64").toString("utf8") : "";
  return { sha: data.sha, content: decoded };
}

async function githubPutFile(repoPath, base64Content, message, sha) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error(
      "Live editing on Vercel requires GITHUB_TOKEN in Vercel Environment Variables, or edit locally via npm start and git push."
    );
  }
  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${repoPath}`;
  const body = {
    message,
    content: base64Content,
    branch: DEFAULT_BRANCH
  };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "nimad-tak-news-admin"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    throw new Error(`GitHub write failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function loadNewsWithSha() {
  if (process.env.GITHUB_TOKEN) {
    const file = await githubGetFile("data/news.json");
    if (file && file.content) {
      return { sha: file.sha, items: sortNews(JSON.parse(file.content)) };
    }
  }
  return { sha: null, items: sortNews(readLocalJson("data/news.json", [])) };
}

module.exports = async function handler(req, res) {
  try {
    const urlObj = new URL(req.url, `https://${req.headers.host || "localhost"}`);
    const route = (urlObj.searchParams.get("route") || "").replace(/^\/+|\/+$/g, "");
    const body = typeof req.body === "object" && req.body !== null ? req.body : {};

    if (req.method === "GET" && route === "me") {
      return sendJson(res, 200, {
        authenticated: isAuthenticated(req),
        storageMode: process.env.GITHUB_TOKEN ? "github" : "vercel-readonly"
      });
    }

    if (req.method === "POST" && route === "login") {
      const configuredPw = process.env.ADMIN_PASSWORD;
      if (!configuredPw) {
        return sendJson(res, 500, {
          error: "ADMIN_PASSWORD is not configured in Vercel Environment Variables."
        });
      }
      const pwBuf = Buffer.from(String(body.password || ""));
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
          "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`
        }
      );
    }

    if (req.method === "POST" && route === "logout") {
      return sendJson(
        res,
        200,
        { authenticated: false },
        {
          "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`
        }
      );
    }

    if (!isAuthenticated(req)) {
      return sendJson(res, 401, { error: "Authentication required." });
    }

    if (req.method === "GET" && route === "news") {
      const { items } = await loadNewsWithSha();
      return sendJson(res, 200, { items });
    }

    if (req.method === "POST" && route === "news") {
      const site = readLocalJson("config/site.json", {});
      const { sha, items } = await loadNewsWithSha();
      const title = String(body.title || "").trim();
      const textBody = String(body.body || body.summary || "").trim();
      if (!title) {
        return sendJson(res, 400, { error: "Headline (title) is required." });
      }

      const flatSummary = String(body.summary || textBody).replace(/\s+/g, " ").trim();
      const summary = flatSummary.length > 180 ? `${flatSummary.slice(0, 177)}...` : flatSummary;
      const id = String(body.id || "").trim() || `nt-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
      const publishedAt =
        body.publishedAt && !Number.isNaN(new Date(body.publishedAt).getTime())
          ? new Date(body.publishedAt).toISOString()
          : new Date().toISOString();

      const record = {
        id,
        title,
        summary,
        body: textBody || summary,
        category: String(body.category || "").trim() || guessCategory(`${title} ${textBody}`),
        image: String(body.image || "").trim(),
        videoUrl: body.videoUrl ? String(body.videoUrl).trim() : null,
        instagramUrl: String(body.instagramUrl || site.instagram || "https://www.instagram.com/nimadtaknews").trim(),
        publishedAt,
        author: String(body.author || `${site.editor || "Rauf Sheikh"} | Nimad Tak Desk`).trim()
      };

      const idx = items.findIndex((i) => String(i.id) === id);
      if (idx !== -1) items[idx] = record;
      else items.push(record);

      const sorted = sortNews(items);
      await githubPutFile(
        "data/news.json",
        Buffer.from(JSON.stringify(sorted, null, 2), "utf8").toString("base64"),
        `Admin update: ${id}`,
        sha
      );
      return sendJson(res, 200, { item: record, total: sorted.length });
    }

    if (req.method === "DELETE" && route.startsWith("news/")) {
      const id = decodeURIComponent(route.slice("news/".length));
      const { sha, items } = await loadNewsWithSha();
      const filtered = items.filter((i) => String(i.id) !== id);
      if (filtered.length === items.length) {
        return sendJson(res, 404, { error: "Item not found." });
      }
      const sorted = sortNews(filtered);
      await githubPutFile(
        "data/news.json",
        Buffer.from(JSON.stringify(sorted, null, 2), "utf8").toString("base64"),
        `Admin delete: ${id}`,
        sha
      );
      return sendJson(res, 200, { deleted: id, total: sorted.length });
    }

    if (req.method === "POST" && route === "bulk-import") {
      const site = readLocalJson("config/site.json", {});
      const parsed = parseBulkBlocks(body.text, site);
      if (!parsed.length) {
        return sendJson(res, 400, { error: "No captions found. Separate items with ---." });
      }
      const { sha, items } = await loadNewsWithSha();
      const sorted = sortNews([...parsed, ...items]);
      await githubPutFile(
        "data/news.json",
        Buffer.from(JSON.stringify(sorted, null, 2), "utf8").toString("base64"),
        `Admin bulk import (${parsed.length} items)`,
        sha
      );
      return sendJson(res, 200, { added: parsed.length, total: sorted.length });
    }

    if (req.method === "POST" && route === "upload") {
      const match = String(body.dataUrl || "").match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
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
      const safeBase =
        path
          .basename(String(body.filename || "upload"), path.extname(String(body.filename || "")))
          .replace(/[^a-zA-Z0-9_-]/g, "-")
          .slice(0, 40) || "news";
      const outName = `${safeBase}-${Date.now().toString(36)}${ext}`;
      const repoPath = `public/news/${outName}`;

      await githubPutFile(repoPath, match[2], `Admin image upload: ${outName}`, null);
      return sendJson(res, 200, { path: `/${repoPath}` });
    }

    if (req.method === "GET" && route === "site") {
      if (process.env.GITHUB_TOKEN) {
        const file = await githubGetFile("config/site.json");
        if (file && file.content) {
          return sendJson(res, 200, { site: JSON.parse(file.content) });
        }
      }
      return sendJson(res, 200, { site: readLocalJson("config/site.json", {}) });
    }

    if (req.method === "POST" && route === "site") {
      let current = readLocalJson("config/site.json", {});
      let sha = null;
      if (process.env.GITHUB_TOKEN) {
        const file = await githubGetFile("config/site.json");
        if (file && file.content) {
          current = JSON.parse(file.content);
          sha = file.sha;
        }
      }
      const updated = {
        ...current,
        name: String(body.name ?? current.name).trim(),
        nameHindi: String(body.nameHindi ?? current.nameHindi).trim(),
        handle: String(body.handle ?? current.handle).trim(),
        editor: String(body.editor ?? current.editor).trim(),
        tagline: String(body.tagline ?? current.tagline).trim(),
        description: String(body.description ?? current.description).trim(),
        followers: String(body.followers ?? current.followers).trim(),
        posts: String(body.posts ?? current.posts).trim(),
        instagram: String(body.instagram ?? current.instagram).trim(),
        promotions: String(body.promotions ?? current.promotions).trim()
      };
      await githubPutFile(
        "config/site.json",
        Buffer.from(JSON.stringify(updated, null, 2), "utf8").toString("base64"),
        "Admin update: config/site.json",
        sha
      );
      return sendJson(res, 200, { site: updated });
    }

    return sendJson(res, 404, { error: "API route not found." });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Internal server error" });
  }
};
