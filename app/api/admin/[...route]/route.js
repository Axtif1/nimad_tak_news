import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  createSessionToken,
  getStorageMode,
  guessCategory,
  normalizeMediaUrl,
  parseBulkBlocks,
  readNews,
  readNewsWithSha,
  readSiteConfig,
  saveUploadedImage,
  verifyAdminPassword,
  verifySessionToken,
  writeNews,
  writeSiteConfig
} from "@/lib/storage";

export const dynamic = "force-dynamic";

function isAuthenticated(req) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function unauthorized() {
  return NextResponse.json({ error: "Authentication required." }, { status: 401 });
}

export async function GET(req, context) {
  try {
    const params = await context.params;
    const segments = params?.route || [];
    const route = segments.join("/");

    if (route === "me") {
      return NextResponse.json({
        authenticated: isAuthenticated(req),
        storageMode: getStorageMode()
      });
    }

    if (!isAuthenticated(req)) return unauthorized();

    if (route === "news") {
      const items = await readNews();
      return NextResponse.json({ items });
    }

    if (route === "site") {
      const site = await readSiteConfig();
      return NextResponse.json({ site });
    }

    return NextResponse.json({ error: "API route not found." }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

export async function POST(req, context) {
  try {
    const params = await context.params;
    const segments = params?.route || [];
    const route = segments.join("/");
    const body = await req.json().catch(() => ({}));

    if (route === "login") {
      let ok = false;
      try {
        ok = verifyAdminPassword(body.password);
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
      }
      if (!ok) {
        return NextResponse.json({ error: "Invalid password." }, { status: 401 });
      }
      const token = createSessionToken();
      const res = NextResponse.json({ authenticated: true });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 86400
      });
      return res;
    }

    if (route === "logout") {
      const res = NextResponse.json({ authenticated: false });
      res.cookies.set(COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0
      });
      return res;
    }

    if (!isAuthenticated(req)) return unauthorized();

    if (route === "news") {
      const site = await readSiteConfig();
      const { sha, items } = await readNewsWithSha();
      const title = String(body.title || "").trim();
      const textBody = String(body.body || body.summary || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Headline (title) is required." }, { status: 400 });
      }

      const flatSummary = String(body.summary || textBody).replace(/\s+/g, " ").trim();
      const summary = flatSummary.length > 180 ? `${flatSummary.slice(0, 177)}...` : flatSummary;
      const id =
        String(body.id || "").trim() ||
        `nt-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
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
        image: normalizeMediaUrl(String(body.image || "").trim()),
        videoUrl: body.videoUrl ? normalizeMediaUrl(String(body.videoUrl).trim()) : null,
        instagramUrl: String(body.instagramUrl || site.instagram).trim(),
        publishedAt,
        author: String(body.author || `${site.editor} | Nimad Tak Desk`).trim()
      };

      const idx = items.findIndex((i) => String(i.id) === id);
      if (idx !== -1) items[idx] = record;
      else items.push(record);

      const sorted = await writeNews(items, `Admin update: ${id}`, sha);
      return NextResponse.json({ item: record, total: sorted.length });
    }

    if (route === "bulk-import") {
      const site = await readSiteConfig();
      const parsed = parseBulkBlocks(body.text, site);
      if (!parsed.length) {
        return NextResponse.json(
          { error: "No captions found. Separate items with --- on its own line." },
          { status: 400 }
        );
      }
      const { sha, items } = await readNewsWithSha();
      const sorted = await writeNews(
        [...parsed, ...items],
        `Admin bulk import (${parsed.length} items)`,
        sha
      );
      return NextResponse.json({ added: parsed.length, total: sorted.length });
    }

    if (route === "upload") {
      const uploadedPath = await saveUploadedImage(body.filename, body.dataUrl);
      return NextResponse.json({ path: uploadedPath });
    }

    if (route === "site") {
      const current = await readSiteConfig();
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
      await writeSiteConfig(updated);
      return NextResponse.json({ site: updated });
    }

    return NextResponse.json({ error: "API route not found." }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

export async function DELETE(req, context) {
  try {
    if (!isAuthenticated(req)) return unauthorized();
    const params = await context.params;
    const segments = params?.route || [];
    if (segments[0] !== "news" || !segments[1]) {
      return NextResponse.json({ error: "API route not found." }, { status: 404 });
    }

    const id = decodeURIComponent(segments.slice(1).join("/"));
    const { sha, items } = await readNewsWithSha();
    const filtered = items.filter((i) => String(i.id) !== id);
    if (filtered.length === items.length) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    const sorted = await writeNews(filtered, `Admin delete: ${id}`, sha);
    return NextResponse.json({ deleted: id, total: sorted.length });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}
