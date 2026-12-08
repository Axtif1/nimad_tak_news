"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useSite } from "@/components/SiteProvider";
import { ADMIN_CATEGORIES, formatPublishedDate } from "@/lib/format";
import {
  BTN_RECT,
  BTN_RECT_SM,
  BTN_RECT_SM_ACCENT,
  BTN_RECT_SOLID,
  BTN_RECT_ACCENT,
  CONTAINER,
  INPUT_RECT,
  KICKER,
  SELECT_RECT,
  TEXTAREA_RECT
} from "@/lib/tw";

function toLocalInputValue(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const LABEL_CLASS =
  "block text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-secondary)] mb-1.5";

export function AdminClient() {
  const { site, setSite, showNotice } = useSite();
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [storageMode, setStorageMode] = useState("local");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [items, setItems] = useState([]);
  const [activeTab, setActiveTab] = useState("publish");
  const [filterQuery, setFilterQuery] = useState("");
  const [filterCat, setFilterCat] = useState("all");

  const [editingId, setEditingId] = useState("");
  const [igUrl, setIgUrl] = useState(site.instagram);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("निमाड़");
  const [publishedAt, setPublishedAt] = useState(() => toLocalInputValue());
  const [author, setAuthor] = useState(`${site.editor} | Nimad Tak Desk`);
  const [image, setImage] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  const [bulkText, setBulkText] = useState("");
  const [siteForm, setSiteForm] = useState(site);

  const loadDashboard = async () => {
    const res = await api("/api/admin/news");
    setItems(res.items || []);
  };

  useEffect(() => {
    (async () => {
      try {
        const session = await api("/api/admin/me");
        setStorageMode(session.storageMode || "local");
        setAuthenticated(Boolean(session.authenticated));
        if (session.authenticated) {
          await loadDashboard();
        }
      } catch {
        setLoginError("Unable to reach /api/admin/me.");
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  const resetForm = () => {
    setEditingId("");
    setIgUrl(site.instagram);
    setTitle("");
    setSummary("");
    setBody("");
    setCategory("निमाड़");
    setPublishedAt(toLocalInputValue());
    setAuthor(`${site.editor} | Nimad Tak Desk`);
    setImage("");
    setVideoUrl("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password })
      });
      setPassword("");
      setAuthenticated(true);
      await loadDashboard();
    } catch (err) {
      setLoginError(err.message);
    }
  };

  const handleLogout = async () => {
    await api("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setItems([]);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        showNotice("Uploading image to /public/news/...");
        const res = await api("/api/admin/upload", {
          method: "POST",
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
        });
        setImage(res.path);
        showNotice(`Uploaded: ${res.path}`);
      } catch (err) {
        showNotice(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveArticle = async (e) => {
    e.preventDefault();
    try {
      await api("/api/admin/news", {
        method: "POST",
        body: JSON.stringify({
          id: editingId.trim(),
          instagramUrl: igUrl.trim(),
          title: title.trim(),
          summary: summary.trim(),
          body: body.trim(),
          category,
          publishedAt: publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString(),
          author: author.trim(),
          image: image.trim(),
          videoUrl: videoUrl.trim() || null
        })
      });
      showNotice("Saved article to /data/news.json.");
      resetForm();
      await loadDashboard();
    } catch (err) {
      showNotice(err.message);
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!bulkText.trim()) return;
    try {
      const res = await api("/api/admin/bulk-import", {
        method: "POST",
        body: JSON.stringify({ text: bulkText.trim() })
      });
      setBulkText("");
      setActiveTab("publish");
      showNotice(`Imported ${res.added} items into /data/news.json.`);
      await loadDashboard();
    } catch (err) {
      showNotice(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/admin/site", {
        method: "POST",
        body: JSON.stringify(siteForm)
      });
      setSite(res.site);
      setSiteForm(res.site);
      showNotice("Updated /config/site.json.");
    } catch (err) {
      showNotice(err.message);
    }
  };

  const handleEditItem = (item) => {
    setActiveTab("publish");
    setEditingId(item.id);
    setIgUrl(item.instagramUrl || "");
    setTitle(item.title || "");
    setSummary(item.summary || "");
    setBody(item.body || "");
    setCategory(ADMIN_CATEGORIES.includes(item.category) ? item.category : "निमाड़");
    setPublishedAt(toLocalInputValue(item.publishedAt));
    setAuthor(item.author || "");
    setImage(item.image || "");
    setVideoUrl(item.videoUrl || "");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteItem = async (id) => {
    try {
      await api(`/api/admin/news/${encodeURIComponent(id)}`, { method: "DELETE" });
      showNotice(`Deleted ${id}.`);
      await loadDashboard();
    } catch (err) {
      showNotice(err.message);
    }
  };

  const filtered = useMemo(() => {
    const q = filterQuery.toLowerCase().trim();
    return items.filter((item) => {
      if (filterCat !== "all" && (item.category || "निमाड़") !== filterCat) return false;
      if (!q) return true;
      return `${item.title} ${item.summary} ${item.category} ${item.author}`.toLowerCase().includes(q);
    });
  }, [items, filterQuery, filterCat]);

  const reelsCount = items.filter((i) => Boolean(i.videoUrl)).length;
  const uniqueCats = new Set(items.map((i) => i.category || "निमाड़")).size;
  const modeLabel =
    storageMode === "github"
      ? "STORAGE: VERCEL + GITHUB SYNC"
      : storageMode === "vercel-readonly"
      ? "STORAGE: VERCEL READ-ONLY (ADD GITHUB_TOKEN TO SAVE)"
      : "STORAGE: LOCAL JSON FILE";

  const tabClass = (tab) =>
    `px-4 py-2.5 border border-b-0 text-[11.5px] font-bold uppercase tracking-[0.09em] cursor-pointer rounded-none ${
      activeTab === tab
        ? "bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]"
        : "bg-[var(--bg-paper-alt)] text-[var(--ink-secondary)] border-[var(--rule-hairline)]"
    }`;

  return (
    <>
      <SiteHeader breakingNews={items} showTicker={false} />
      <main id="main-content" className={`${CONTAINER} pt-6 pb-16`}>
        {!authChecked ? (
          <div className="max-w-[420px] mx-auto my-10 border-2 border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-6">
            <p className="text-[13.5px] text-[var(--ink-muted)]">Checking editorial session...</p>
          </div>
        ) : !authenticated ? (
          <div className="max-w-[420px] mx-auto my-10 border-2 border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-6">
            <span className={KICKER}>PROTECTED NEWSROOM</span>
            <h2 className="font-[var(--font-display)] text-[1.65rem] font-extrabold mb-1.5">
              Nimad Tak Admin Panel
            </h2>
            <p className="text-[13px] text-[var(--ink-muted)] mb-[18px]">
              Enter your <code>ADMIN_PASSWORD</code> configured in <code>.env</code> (or Vercel Environment Variables) to manage news &amp; brand settings.
            </p>
            <form onSubmit={handleLogin}>
              <div className="mb-3.5">
                <label className={LABEL_CLASS} htmlFor="admin-password">Admin Password</label>
                <input
                  type="password"
                  id="admin-password"
                  className={INPUT_RECT}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <button type="submit" className={`${BTN_RECT_SOLID} w-full h-[38px]`}>
                UNLOCK ADMIN PANEL
              </button>
              {loginError ? (
                <div className="mt-3 px-3 py-2.5 border border-[var(--rule-strong)] bg-[var(--bg-paper)] text-[13px]">
                  {loginError}
                </div>
              ) : null}
            </form>
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between gap-4 flex-wrap pb-3.5 border-b-2 border-b-[var(--rule-strong)] mb-5">
              <div>
                <span className={KICKER}>{site.name} • {site.handle}</span>
                <h2 className="font-[var(--font-display)] text-[clamp(1.5rem,3vw,2rem)] font-extrabold leading-[1.1]">
                  Editorial Admin Panel
                </h2>
                <p className="text-[13.5px] text-[var(--ink-muted)] mt-1">
                  Manage dispatches, media uploads, bulk Instagram captions, and brand config.
                </p>
                <span className="inline-block font-[var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.08em] px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] mt-2">
                  {modeLabel}
                </span>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link href="/" className={BTN_RECT}>VIEW FRONT PAGE</Link>
                <button type="button" className={BTN_RECT_ACCENT} onClick={handleLogout}>
                  SIGN OUT
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 min-[961px]:grid-cols-4 gap-3.5 mb-[22px]">
              <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] px-4 py-3.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-muted)]">Published Articles</div>
                <div className="font-[var(--font-display)] text-[1.75rem] font-extrabold leading-[1.1] mt-1">{items.length}</div>
              </div>
              <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] px-4 py-3.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-muted)]">Video Reels</div>
                <div className="font-[var(--font-display)] text-[1.75rem] font-extrabold leading-[1.1] mt-1">{reelsCount}</div>
              </div>
              <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] px-4 py-3.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-muted)]">Active Categories</div>
                <div className="font-[var(--font-display)] text-[1.75rem] font-extrabold leading-[1.1] mt-1">{uniqueCats}</div>
              </div>
              <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] px-4 py-3.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-muted)]">Instagram Reach</div>
                <div className="font-[var(--font-display)] text-[1.75rem] font-extrabold leading-[1.1] mt-1">{site.followers}</div>
              </div>
            </div>

            <div className="flex flex-wrap border-b-2 border-b-[var(--rule-strong)] mb-5 gap-1" role="tablist">
              <button type="button" className={tabClass("publish")} onClick={() => setActiveTab("publish")}>
                Publish / Edit
              </button>
              <button type="button" className={tabClass("bulk")} onClick={() => setActiveTab("bulk")}>
                Bulk Import
              </button>
              <button type="button" className={tabClass("settings")} onClick={() => setActiveTab("settings")}>
                Site Settings
              </button>
            </div>

            <div className="grid grid-cols-1 min-[961px]:grid-cols-12 gap-6 items-start">
              <div className="min-[961px]:col-span-5">
                {activeTab === "publish" ? (
                  <section className="border border-[var(--rule-strong)] bg-[var(--bg-paper)] p-5">
                    <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] pb-2.5 border-b border-b-[var(--rule-hairline)] mb-4 flex items-center justify-between gap-2.5 flex-wrap">
                      <span>{editingId ? `EDITING: ${editingId}` : "PUBLISH / EDIT ARTICLE"}</span>
                      <button type="button" className={BTN_RECT_SM} onClick={resetForm}>NEW</button>
                    </h3>
                    <form onSubmit={handleSaveArticle} className="space-y-3.5">
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-ig-url">Instagram Post URL</label>
                        <input type="url" id="f-ig-url" className={INPUT_RECT} value={igUrl} onChange={(e) => setIgUrl(e.target.value)} placeholder="https://www.instagram.com/p/..." />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-title">Headline (Hindi / English)</label>
                        <input type="text" id="f-title" className={INPUT_RECT} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="बड़वानी व सेंधवा की ताज़ा ख़बर..." required />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-summary">Summary (1–2 lines)</label>
                        <textarea id="f-summary" className={`${TEXTAREA_RECT} min-h-[70px]`} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="संक्षिप्त सारांश लिखें..." />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-body">Full Caption / Body Text</label>
                        <textarea id="f-body" className={TEXTAREA_RECT} value={body} onChange={(e) => setBody(e.target.value)} placeholder="पूरी खबर या इंस्टाग्राम कैप्शन यहाँ पेस्ट करें..." />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS} htmlFor="f-category">Category</label>
                          <select id="f-category" className={SELECT_RECT} value={category} onChange={(e) => setCategory(e.target.value)}>
                            {ADMIN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={LABEL_CLASS} htmlFor="f-date">Published Date</label>
                          <input type="datetime-local" id="f-date" className={INPUT_RECT} value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-author">Author</label>
                        <input type="text" id="f-author" className={INPUT_RECT} value={author} onChange={(e) => setAuthor(e.target.value)} />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-image">Image Path / URL (or upload below)</label>
                        <input type="text" id="f-image" className={INPUT_RECT} value={image} onChange={(e) => setImage(e.target.value)} placeholder="/news/photo.jpg" />
                        {image ? (
                          <img src={image} alt="Selected article preview" className="mt-2 border border-[var(--rule-hairline)] max-h-[180px] w-full object-cover block" />
                        ) : null}
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-image-file">Upload Image to /public/news/</label>
                        <input type="file" id="f-image-file" accept="image/*" className="text-[12.5px] w-full" onChange={handleImageUpload} />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="f-video">Video / Reel URL (optional)</label>
                        <input type="text" id="f-video" className={INPUT_RECT} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="/news/reel.mp4 or https://..." />
                      </div>
                      <button type="submit" className={`${BTN_RECT_SOLID} w-full h-[38px]`}>
                        SAVE ARTICLE
                      </button>
                    </form>
                  </section>
                ) : activeTab === "bulk" ? (
                  <section className="border border-[var(--rule-strong)] bg-[var(--bg-paper)] p-5">
                    <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] pb-2.5 border-b border-b-[var(--rule-hairline)] mb-4">
                      BULK IMPORT CAPTIONS (SEPARATED BY ---)
                    </h3>
                    <form onSubmit={handleBulkSubmit} className="space-y-3.5">
                      <div>
                        <label className={LABEL_CLASS} htmlFor="bulk-textarea">
                          Paste multiple Instagram captions separated by <code>---</code>
                        </label>
                        <textarea
                          id="bulk-textarea"
                          className={`${TEXTAREA_RECT} min-h-[260px]`}
                          value={bulkText}
                          onChange={(e) => setBulkText(e.target.value)}
                          placeholder={"निमाड़ में बारिश से फसलों को राहत\nपूरी खबर का विवरण यहाँ...\n---\nURL: https://www.instagram.com/p/EXAMPLE/\nबड़वानी पुलिस की बड़ी कार्रवाई..."}
                        />
                      </div>
                      <button type="submit" className={`${BTN_RECT_SOLID} w-full h-[38px]`}>
                        IMPORT ALL BLOCKS
                      </button>
                    </form>
                  </section>
                ) : (
                  <section className="border border-[var(--rule-strong)] bg-[var(--bg-paper)] p-5">
                    <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] pb-2.5 border-b border-b-[var(--rule-hairline)] mb-4">
                      SITE &amp; BRAND SETTINGS (/CONFIG/SITE.JSON)
                    </h3>
                    <form onSubmit={handleSaveSettings} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-name">Site Name (English)</label>
                          <input type="text" id="s-name" className={INPUT_RECT} value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} required />
                        </div>
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-name-hi">Site Name (Hindi)</label>
                          <input type="text" id="s-name-hi" className={INPUT_RECT} value={siteForm.nameHindi} onChange={(e) => setSiteForm({ ...siteForm, nameHindi: e.target.value })} required />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-editor">Editor</label>
                          <input type="text" id="s-editor" className={INPUT_RECT} value={siteForm.editor} onChange={(e) => setSiteForm({ ...siteForm, editor: e.target.value })} required />
                        </div>
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-handle">Instagram Handle</label>
                          <input type="text" id="s-handle" className={INPUT_RECT} value={siteForm.handle} onChange={(e) => setSiteForm({ ...siteForm, handle: e.target.value })} required />
                        </div>
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="s-tagline">Tagline</label>
                        <input type="text" id="s-tagline" className={INPUT_RECT} value={siteForm.tagline} onChange={(e) => setSiteForm({ ...siteForm, tagline: e.target.value })} />
                      </div>
                      <div>
                        <label className={LABEL_CLASS} htmlFor="s-description">Description</label>
                        <input type="text" id="s-description" className={INPUT_RECT} value={siteForm.description} onChange={(e) => setSiteForm({ ...siteForm, description: e.target.value })} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-followers">Followers Count</label>
                          <input type="text" id="s-followers" className={INPUT_RECT} value={siteForm.followers} onChange={(e) => setSiteForm({ ...siteForm, followers: e.target.value })} />
                        </div>
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-posts">Posts Count</label>
                          <input type="text" id="s-posts" className={INPUT_RECT} value={siteForm.posts} onChange={(e) => setSiteForm({ ...siteForm, posts: e.target.value })} />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-instagram">Instagram URL</label>
                          <input type="url" id="s-instagram" className={INPUT_RECT} value={siteForm.instagram} onChange={(e) => setSiteForm({ ...siteForm, instagram: e.target.value })} />
                        </div>
                        <div>
                          <label className={LABEL_CLASS} htmlFor="s-promotions">Promotions Contact</label>
                          <input type="text" id="s-promotions" className={INPUT_RECT} value={siteForm.promotions} onChange={(e) => setSiteForm({ ...siteForm, promotions: e.target.value })} />
                        </div>
                      </div>
                      <button type="submit" className={`${BTN_RECT_SOLID} w-full h-[38px]`}>
                        SAVE SITE SETTINGS
                      </button>
                    </form>
                  </section>
                )}
              </div>

              <section className="min-[961px]:col-span-7 border border-[var(--rule-strong)] bg-[var(--bg-paper)] p-5">
                <h3 className="text-[12.5px] font-bold uppercase tracking-[0.12em] pb-2.5 border-b border-b-[var(--rule-hairline)] mb-4">
                  <span>PUBLISHED ARTICLES ({filtered.length} / {items.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px] gap-2.5 mb-3.5">
                  <input
                    type="search"
                    className={INPUT_RECT}
                    placeholder="Filter by headline, summary, author..."
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                  />
                  <select className={SELECT_RECT} value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
                    <option value="all">All Categories</option>
                    {ADMIN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  {filtered.length ? (
                    filtered.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`grid gap-3 items-start ${
                          item.image
                            ? "grid-cols-1 sm:grid-cols-[64px_1fr_auto]"
                            : "grid-cols-1 sm:grid-cols-[1fr_auto]"
                        } ${idx === 0 ? "pt-0 border-t-0 pb-3.5" : "py-3.5 border-t border-t-[var(--rule-hairline)]"}`}
                      >
                        {item.image ? (
                          <img
                            className="w-full h-[140px] sm:w-16 sm:h-12 object-cover border border-[var(--rule-hairline)] block"
                            src={item.image}
                            alt=""
                            loading="lazy"
                          />
                        ) : null}
                        <div>
                          <span className={KICKER}>{item.category || "निमाड़"}</span>
                          <div className="font-[var(--font-serif)] text-base font-bold leading-[1.3] mb-1">
                            {item.title}
                          </div>
                          <div className="font-[var(--font-mono)] text-[11px] text-[var(--ink-muted)]">
                            {item.author} • {formatPublishedDate(item.publishedAt)}
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <Link href={`/article?id=${encodeURIComponent(item.id)}`} target="_blank" className={BTN_RECT_SM}>VIEW</Link>
                          <button type="button" className={BTN_RECT_SM} onClick={() => handleEditItem(item)}>EDIT</button>
                          <button type="button" className={BTN_RECT_SM_ACCENT} onClick={() => handleDeleteItem(item.id)}>DEL</button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-5">
                      <h4 className="font-[var(--font-display)] text-[1.05rem] font-bold mb-1.5">No matching articles</h4>
                      <p className="text-sm text-[var(--ink-muted)]">
                        Publish a new story, clear the filter, or use Bulk Import.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
