import fs from "fs";
import path from "path";
import crypto from "crypto";

const ROOT_DIR = process.cwd();
const NEWS_FILE = path.join(ROOT_DIR, "data", "news.json");
const SITE_FILE = path.join(ROOT_DIR, "config", "site.json");
const PUBLIC_NEWS_DIR = path.join(ROOT_DIR, "public", "news");

export const COOKIE_NAME = "nimad_admin_session";
const DEFAULT_REPO = process.env.GITHUB_REPO || "Axtif1/News";
const DEFAULT_BRANCH = process.env.GITHUB_BRANCH || "main";

export const DEFAULT_SITE = {
  name: "Nimad Tak News",
  nameHindi: "निमाड़ तक NEWS",
  handle: "@nimadtaknews",
  editor: "Rauf Sheikh",
  tagline: "Fast · Fair · Reliable",
  description: "Local News | Breaking Updates",
  followers: "57.2K",
  posts: "1,058",
  instagram: "https://www.instagram.com/nimadtaknews",
  promotions: "DM on Instagram"
};

export function normalizeMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("/public/")) {
    return url.slice("/public".length);
  }
  return url;
}

export function sortNews(items) {
  return [...items].sort(
    (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
  );
}

export function getStorageMode() {
  if (process.env.VERCEL) {
    return process.env.GITHUB_TOKEN ? "github" : "vercel-readonly";
  }
  return "local";
}

function getSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "local-dev-secret-change-me";
}

export function createSessionToken() {
  const payload = `${Date.now()}.${crypto.randomBytes(12).toString("hex")}`;
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token) return false;
  const parts = String(token).split(".");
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

export function verifyAdminPassword(password) {
  const configuredPw = process.env.ADMIN_PASSWORD;
  if (!configuredPw) {
    throw new Error("ADMIN_PASSWORD is not configured in environment variables.");
  }
  const pwBuf = Buffer.from(String(password || ""));
  const cfgBuf = Buffer.from(configuredPw);
  return pwBuf.length === cfgBuf.length && crypto.timingSafeEqual(pwBuf, cfgBuf);
}

export function guessCategory(text) {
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

export function parseBulkBlocks(rawText, site) {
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
        else if (key === "IMAGE") image = normalizeMediaUrl(val);
        else if (key === "VIDEO") videoUrl = val ? normalizeMediaUrl(val) : null;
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
    },
    cache: "no-store"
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
      "Live editing on Vercel requires GITHUB_TOKEN in Vercel Environment Variables, or edit locally via npm run dev."
    );
  }
  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${repoPath}`;
  const body = { message, content: base64Content, branch: DEFAULT_BRANCH };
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

export async function readSiteConfig() {
  if (process.env.VERCEL && process.env.GITHUB_TOKEN) {
    try {
      const file = await githubGetFile("config/site.json");
      if (file && file.content) {
        return { ...DEFAULT_SITE, ...JSON.parse(file.content) };
      }
    } catch {
      // Fallback to bundled site.json
    }
  }
  try {
    return { ...DEFAULT_SITE, ...JSON.parse(fs.readFileSync(SITE_FILE, "utf8")) };
  } catch {
    return DEFAULT_SITE;
  }
}

export async function writeSiteConfig(updated) {
  const serialized = JSON.stringify(updated, null, 2);
  if (process.env.VERCEL) {
    const file = await githubGetFile("config/site.json");
    await githubPutFile(
      "config/site.json",
      Buffer.from(serialized, "utf8").toString("base64"),
      "Admin update: config/site.json",
      file ? file.sha : null
    );
    return updated;
  }
  fs.mkdirSync(path.dirname(SITE_FILE), { recursive: true });
  fs.writeFileSync(SITE_FILE, serialized, "utf8");
  return updated;
}

export async function readNewsWithSha() {
  if (process.env.VERCEL && process.env.GITHUB_TOKEN) {
    try {
      const file = await githubGetFile("data/news.json");
      if (file && file.content) {
        const items = sortNews(JSON.parse(file.content)).map((n) => ({
          ...n,
          image: normalizeMediaUrl(n.image),
          videoUrl: n.videoUrl ? normalizeMediaUrl(n.videoUrl) : null
        }));
        return { sha: file.sha, items };
      }
    } catch {
      // Fallback to bundled news.json
    }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(NEWS_FILE, "utf8"));
    const items = Array.isArray(raw)
      ? sortNews(raw).map((n) => ({
          ...n,
          image: normalizeMediaUrl(n.image),
          videoUrl: n.videoUrl ? normalizeMediaUrl(n.videoUrl) : null
        }))
      : [];
    return { sha: null, items };
  } catch {
    return { sha: null, items: [] };
  }
}

export async function readNews() {
  const { items } = await readNewsWithSha();
  return items;
}

export async function writeNews(items, commitMessage = "Admin update: data/news.json", sha = null) {
  const sorted = sortNews(items);
  const serialized = JSON.stringify(sorted, null, 2);
  if (process.env.VERCEL) {
    const targetSha = sha ?? (await githubGetFile("data/news.json"))?.sha ?? null;
    await githubPutFile(
      "data/news.json",
      Buffer.from(serialized, "utf8").toString("base64"),
      commitMessage,
      targetSha
    );
    return sorted;
  }
  fs.mkdirSync(path.dirname(NEWS_FILE), { recursive: true });
  fs.writeFileSync(NEWS_FILE, serialized, "utf8");
  return sorted;
}

export async function saveUploadedImage(filename, dataUrl) {
  const match = String(dataUrl || "").match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
  if (!match) {
    throw new Error("Invalid image format. Upload PNG, JPG, WEBP, or GIF.");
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
      .basename(String(filename || "upload"), path.extname(String(filename || "")))
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 40) || "news";
  const outName = `${safeBase}-${Date.now().toString(36)}${ext}`;

  if (process.env.VERCEL) {
    await githubPutFile(`public/news/${outName}`, match[2], `Admin image upload: ${outName}`, null);
    return `/news/${outName}`;
  }

  fs.mkdirSync(PUBLIC_NEWS_DIR, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_NEWS_DIR, outName), Buffer.from(match[2], "base64"));
  return `/news/${outName}`;
}
