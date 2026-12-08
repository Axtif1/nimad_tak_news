"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useSite } from "@/components/SiteProvider";
import { UI_STRINGS, formatRelativeTime } from "@/lib/format";
import { BTN_RECT, BTN_RECT_SM, BTN_RECT_SOLID, CONTAINER, KICKER } from "@/lib/tw";

const HOME_BANDS = ["निमाड़", "क्राइम", "राजनीति", "खेल", "व्यापार"];

function articleHref(id) {
  return `/article?id=${encodeURIComponent(id)}`;
}

function EmptyBox({ title, desc, instagram, handle }) {
  return (
    <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-4 sm:py-7 sm:px-6 text-left">
      <h2 className="font-[var(--font-display)] text-[1.35rem] font-bold mb-2">{title}</h2>
      <p className="text-sm text-[var(--ink-muted)] max-w-[60ch] mb-4">{desc}</p>
      <div className="flex flex-wrap gap-2.5">
        <Link href="/admin" className={BTN_RECT_SOLID}>OPEN ADMIN PANEL</Link>
        <a href={instagram} target="_blank" rel="noopener noreferrer" className={BTN_RECT}>
          VIEW {handle} ON INSTAGRAM
        </a>
      </div>
    </div>
  );
}

function StoryMedia({ item, className }) {
  if (item.image) {
    return <img className={className} src={item.image} alt={item.title} loading="lazy" />;
  }
  if (item.videoUrl) {
    return <video className={className} src={item.videoUrl} muted playsInline preload="metadata" />;
  }
  return null;
}

export function HomeClient({ news, initialQuery = "" }) {
  const { site, lang, activeSection, setActiveSection } = useSite();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const strings = UI_STRINGS[lang] || UI_STRINGS.hi;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = decodeURIComponent(window.location.hash.replace("#", "").trim());
    setActiveSection(hash || "home");

    const onHashChange = () => {
      const h = decodeURIComponent(window.location.hash.replace("#", "").trim());
      setActiveSection(h || "home");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [setActiveSection]);

  const selectSection = (sectionId) => {
    const target = sectionId || "home";
    setSearchQuery("");
    setActiveSection(target);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", target === "home" ? "/" : `/#${encodeURIComponent(target)}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSearchSubmit = (q) => {
    setSearchQuery(q);
    if (!q) selectSection("home");
  };

  const renderLead = (article) => {
    const related = news.filter((n) => n.id !== article.id).slice(0, 2);
    return (
      <article>
        {article.image || article.videoUrl ? (
          <figure className="mb-3">
            <Link href={articleHref(article.id)}>
              <StoryMedia
                item={article}
                className="w-full aspect-[16/10] object-cover border border-[var(--rule-hairline)] block"
              />
            </Link>
            <figcaption className="mt-1.5 text-[11.5px] leading-[1.4] text-[var(--ink-muted)]">
              {article.summary}
              <span className="text-[var(--ink-subtle)] uppercase text-[10.5px] tracking-[0.06em] ml-1.5">
                SOURCE: {site.handle}
              </span>
            </figcaption>
          </figure>
        ) : null}
        <span className={KICKER}>{article.category || "निमाड़"}</span>
        <Link href={articleHref(article.id)} className="block group">
          <h2 className="font-[var(--font-display)] text-[clamp(1.5rem,6.2vw,2.2rem)] sm:text-[clamp(1.95rem,3.2vw,3rem)] font-extrabold leading-[1.15] sm:leading-[1.08] tracking-[-0.015em] text-[var(--ink-primary)] mb-3 group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
            {article.title}
          </h2>
        </Link>
        <p className="font-[var(--font-serif)] text-[17px] leading-[1.5] text-[var(--ink-secondary)]">
          {article.summary}
        </p>
        <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
          <span className="font-semibold text-[var(--ink-secondary)]">{article.author}</span>
          <span>•</span>
          <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
            {formatRelativeTime(article.publishedAt)}
          </span>
        </div>
        {article.instagramUrl ? (
          <a
            href={article.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] hover:underline"
          >
            Source: Instagram {site.handle} ↗
          </a>
        ) : null}
        {related.length ? (
          <div className="mt-4 pt-3 border-t border-t-[var(--rule-hairline)]">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-2">
              MORE FROM {site.name.toUpperCase()}
            </div>
            <ul className="space-y-1.5">
              {related.map((r) => (
                <li
                  key={r.id}
                  className="relative pl-3 font-[var(--font-serif)] text-[14.5px] font-semibold leading-[1.35] before:content-[''] before:absolute before:left-0 before:top-[7px] before:w-[5px] before:h-[5px] before:bg-[var(--accent)]"
                >
                  <Link href={articleHref(r.id)} className="hover:underline">{r.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </article>
    );
  };

  const renderSidebar = ({ inRail = false } = {}) => {
    const mostRead = news.slice(0, 5);
    const latest = news.slice(0, 5);
    const asideClass = inRail
      ? ""
      : "min-[1081px]:col-span-3 min-[1081px]:pl-[22px] min-[1081px]:border-l min-[1081px]:border-l-[var(--rule-hairline)] min-[821px]:max-[1080px]:col-span-12 min-[821px]:max-[1080px]:border-t min-[821px]:max-[1080px]:border-t-[var(--rule-strong)] min-[821px]:max-[1080px]:mt-6 min-[821px]:max-[1080px]:pt-6 min-[821px]:max-[1080px]:grid min-[821px]:max-[1080px]:grid-cols-3 min-[821px]:max-[1080px]:gap-6 max-[820px]:pt-[22px]";

    return (
      <aside className={asideClass} aria-label="Highlights and Desk Info">
        <section>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)] mb-3.5">
            {strings.mostRead}
          </h3>
          {mostRead.length ? (
            <ol>
              {mostRead.map((item, i) => (
                <li
                  key={item.id}
                  className={`grid grid-cols-[28px_1fr] gap-2.5 py-2.5 ${
                    i === 0 ? "pt-0 border-t-0" : "border-t border-t-[var(--rule-hairline)]"
                  }`}
                >
                  <span className="font-[var(--font-display)] text-[1.35rem] font-extrabold leading-none text-[var(--accent)] tabular-nums">
                    {i + 1}
                  </span>
                  <div>
                    <Link href={articleHref(item.id)} className="block group">
                      <div className="font-[var(--font-serif)] text-[14.75px] font-semibold leading-[1.32] group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                        {item.title}
                      </div>
                    </Link>
                    <div className="mt-1 text-[11px] uppercase tracking-[0.07em] text-[var(--ink-subtle)]">
                      {item.category || "निमाड़"} • {formatRelativeTime(item.publishedAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[13px] text-[var(--ink-muted)]">No published items in this feed yet.</p>
          )}
        </section>

        <section className="mt-6 pt-5 border-t-2 border-t-[var(--rule-strong)] min-[821px]:max-[1080px]:mt-0 min-[821px]:max-[1080px]:pt-0 min-[821px]:max-[1080px]:border-t-0">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)] mb-3.5">
            {strings.latestUpdates}
          </h3>
          {latest.length ? (
            <div className="border-l border-l-[var(--rule-medium)] ml-1 pl-3.5">
              {latest.map((u, idx) => (
                <div
                  key={u.id}
                  className={`relative ${
                    idx === latest.length - 1 ? "pb-0" : "pb-3.5"
                  } before:content-[''] before:absolute before:-left-[18px] before:top-[5px] before:w-[7px] before:h-[7px] before:bg-[var(--bg-paper)] before:border-[1.5px] before:border-[var(--accent)]`}
                >
                  <span className="block font-[var(--font-mono)] text-[11px] text-[var(--accent)] font-semibold mb-0.5">
                    {formatRelativeTime(u.publishedAt)}
                  </span>
                  <Link href={articleHref(u.id)} className="text-[13px] leading-[1.4] text-[var(--ink-secondary)] hover:underline">
                    {u.title}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-[var(--ink-muted)]">Latest breaking dispatches will appear here once imported.</p>
          )}
        </section>

        <section className="mt-6 pt-5 border-t-2 border-t-[var(--rule-strong)] min-[821px]:max-[1080px]:mt-0 min-[821px]:max-[1080px]:pt-0 min-[821px]:max-[1080px]:border-t-0">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)] mb-3.5">
            {strings.deskInfoHeading}
          </h3>
          <div className="bg-[var(--bg-paper-alt)] border border-[var(--rule-hairline)] p-3.5">
            <div className="grid grid-cols-[44px_1fr] gap-3">
              <div
                className="w-11 h-11 border border-[var(--rule-strong)] bg-[var(--bg-paper-inset)] flex items-center justify-center font-[var(--font-display)] font-extrabold text-[15px] text-[var(--ink-primary)] tracking-[0.04em]"
                aria-hidden="true"
              >
                RS
              </div>
              <div>
                <div className="font-[var(--font-serif)] italic text-[15px] font-semibold leading-[1.32]">
                  {site.nameHindi}
                </div>
                <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                  Editor: {site.editor}
                </div>
              </div>
            </div>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-2.5">
              {site.tagline} · {site.description}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1.5">
              {site.followers} Followers · {site.posts} Posts · Promotions: {site.promotions}
            </p>
            <div className="mt-3 flex gap-2 flex-wrap">
              <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={BTN_RECT_SM}>
                INSTAGRAM
              </a>
              <Link href="/about" className={BTN_RECT_SM}>ABOUT</Link>
            </div>
          </div>
        </section>
      </aside>
    );
  };

  const renderBody = () => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matches = news.filter((a) =>
        `${a.title} ${a.summary} ${a.body} ${a.category} ${a.author}`.toLowerCase().includes(q)
      );
      return (
        <>
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--bg-paper-alt)] border border-[var(--rule-strong)] mb-6 flex-wrap">
            <span>
              Search archive for <strong>&quot;{searchQuery}&quot;</strong> — {matches.length}{" "}
              {matches.length === 1 ? "item" : "items"} found
            </span>
            <button type="button" className={BTN_RECT_SM} onClick={() => selectSection("home")}>
              CLEAR SEARCH
            </button>
          </div>
          {matches.length ? (
            <div className="grid grid-cols-1 min-[821px]:grid-cols-3 gap-6">
              {matches.map((item) => (
                <article key={item.id} className="border-b border-b-[var(--rule-hairline)] pb-4">
                  {item.image ? (
                    <figure className="mb-3">
                      <Link href={articleHref(item.id)}>
                        <img
                          className="w-full aspect-[16/10] object-cover border border-[var(--rule-hairline)] block"
                          src={item.image}
                          alt={item.title}
                          loading="lazy"
                        />
                      </Link>
                    </figure>
                  ) : null}
                  <span className={KICKER}>{item.category || "निमाड़"}</span>
                  <Link href={articleHref(item.id)} className="block group">
                    <h3 className="font-[var(--font-serif)] text-[17px] font-bold leading-[1.3] mb-1 group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                      {item.title}
                    </h3>
                  </Link>
                  <p className="text-[13.5px] leading-[1.48] text-[var(--ink-secondary)]">{item.summary}</p>
                  <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                    <span className="font-semibold text-[var(--ink-secondary)]">{item.author}</span>
                    <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                      {formatRelativeTime(item.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyBox
              title="No matching news items"
              desc={`No stories in /data/news.json matched "${searchQuery}".`}
              instagram={site.instagram}
              handle={site.handle}
            />
          )}
        </>
      );
    }

    if (activeSection !== "home") {
      const items =
        activeSection === "reels"
          ? news.filter((a) => Boolean(a.videoUrl))
          : news.filter((a) => (a.category || "").toLowerCase() === activeSection.toLowerCase());

      if (!items.length) {
        return (
          <>
            <div className="flex items-baseline justify-between border-t-2 border-t-[var(--rule-strong)] pt-2.5 mb-[22px]">
              <h2 className="text-[17px] font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
                {activeSection.toUpperCase()}
              </h2>
              <button type="button" className={BTN_RECT_SM} onClick={() => selectSection("home")}>
                ← FRONT PAGE
              </button>
            </div>
            <EmptyBox
              title={`No items in ${activeSection}`}
              desc={`There are currently no published items in "${activeSection}" inside /data/news.json.`}
              instagram={site.instagram}
              handle={site.handle}
            />
          </>
        );
      }

      const [lead, ...rest] = items;
      return (
        <>
          <div className="flex items-baseline justify-between border-t-2 border-t-[var(--rule-strong)] pt-2.5 mb-[22px]">
            <h2 className="text-[17px] font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
              {activeSection.toUpperCase()} DESK
            </h2>
            <button type="button" className={BTN_RECT_SM} onClick={() => selectSection("home")}>
              ← FRONT PAGE
            </button>
          </div>
          <div className="grid grid-cols-1 min-[821px]:grid-cols-12 gap-0">
            <div className="min-[821px]:col-span-8 min-[821px]:pr-[26px]">
              {renderLead(lead)}
              {rest.length ? (
                <div className="grid grid-cols-1 min-[821px]:grid-cols-2 gap-6 mt-6 pt-[22px] border-t border-t-[var(--rule-hairline)]">
                  {rest.map((item) => (
                    <article key={item.id}>
                      {item.image ? (
                        <figure className="mb-3">
                          <Link href={articleHref(item.id)}>
                            <img
                              className="w-full aspect-[16/10] object-cover border border-[var(--rule-hairline)] block"
                              src={item.image}
                              alt={item.title}
                              loading="lazy"
                            />
                          </Link>
                        </figure>
                      ) : null}
                      <span className={KICKER}>{item.category || activeSection}</span>
                      <Link href={articleHref(item.id)} className="block group">
                        <h3 className="font-[var(--font-serif)] text-[17px] font-bold leading-[1.3] mb-1 group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="text-[13.5px] leading-[1.48] text-[var(--ink-secondary)]">{item.summary}</p>
                      <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                        <span className="font-semibold text-[var(--ink-secondary)]">{item.author}</span>
                        <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                          {formatRelativeTime(item.publishedAt)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="min-[821px]:col-span-4 min-[821px]:pl-6 min-[821px]:border-l min-[821px]:border-l-[var(--rule-hairline)] max-[820px]:mt-6 max-[820px]:pt-[22px] max-[820px]:border-t max-[820px]:border-t-[var(--rule-strong)]">
              {renderSidebar({ inRail: true })}
            </div>
          </div>
        </>
      );
    }

    const reels = news.filter((item) => Boolean(item.videoUrl)).slice(0, 4);

    if (!news.length) {
      return (
        <section className="grid grid-cols-1 min-[821px]:grid-cols-12 pb-7 border-b-2 border-b-[var(--rule-strong)]" aria-label="Top Stories">
          <div className="min-[821px]:col-span-8 min-[1081px]:col-span-6 min-[821px]:pr-6 max-[820px]:pb-[22px] max-[820px]:border-b max-[820px]:border-b-[var(--rule-hairline)]">
            <EmptyBox
              title={`${site.nameHindi} — Ready for Real News`}
              desc="No articles are currently stored in /data/news.json. Import your Instagram posts using /scripts/import-instagram.js or publish directly from /admin."
              instagram={site.instagram}
              handle={site.handle}
            />
          </div>
          <div className="min-[821px]:col-span-4 min-[1081px]:col-span-3 min-[821px]:px-[22px] min-[821px]:border-l min-[821px]:border-l-[var(--rule-hairline)] max-[820px]:py-5 max-[820px]:border-b max-[820px]:border-b-[var(--rule-hairline)]">
            <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-4">
              <h3 className="font-[var(--font-display)] text-[17px] font-bold mb-2">Secondary Dispatches</h3>
              <p className="text-sm text-[var(--ink-muted)]">
                The next four most recent stories from /data/news.json will appear here automatically sorted by publishedAt.
              </p>
            </div>
          </div>
          {renderSidebar()}
        </section>
      );
    }

    const lead = news[0];
    const secondary = news.slice(1, 5);

    return (
      <>
        <section className="grid grid-cols-1 min-[821px]:grid-cols-12 pb-7 border-b-2 border-b-[var(--rule-strong)]" aria-label="Top Stories">
          <div className="min-[821px]:col-span-8 min-[1081px]:col-span-6 min-[821px]:pr-6 max-[820px]:pb-[22px] max-[820px]:border-b max-[820px]:border-b-[var(--rule-hairline)]">
            {renderLead(lead)}
          </div>
          <div className="min-[821px]:col-span-4 min-[1081px]:col-span-3 min-[821px]:px-[22px] min-[821px]:max-[1080px]:pr-0 min-[821px]:border-l min-[821px]:border-l-[var(--rule-hairline)] max-[820px]:py-5 max-[820px]:border-b max-[820px]:border-b-[var(--rule-hairline)]">
            {secondary.length ? (
              secondary.map((item, idx) => {
                const hasThumb = idx < 3 && (item.image || item.videoUrl);
                return (
                  <article
                    key={item.id}
                    className={
                      idx === secondary.length - 1
                        ? "pb-0 mb-0 border-b-0"
                        : "pb-4 mb-4 border-b border-b-[var(--rule-hairline)]"
                    }
                  >
                    <span className={KICKER}>{item.category || "निमाड़"}</span>
                    <div
                      className={
                        hasThumb
                          ? "grid grid-cols-[minmax(0,1fr)_76px] sm:grid-cols-[1fr_84px] gap-2.5 sm:gap-3 items-start"
                          : ""
                      }
                    >
                      <div>
                        <Link href={articleHref(item.id)} className="block group">
                          <h3 className="font-[var(--font-display)] text-[18px] font-bold leading-[1.22] text-[var(--ink-primary)] group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                            {item.title}
                          </h3>
                        </Link>
                        <p className="mt-1.5 text-[13px] leading-[1.45] text-[var(--ink-muted)]">{item.summary}</p>
                        <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                          <span className="font-semibold text-[var(--ink-secondary)]">{item.author}</span>
                          <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                            {formatRelativeTime(item.publishedAt)}
                          </span>
                        </div>
                      </div>
                      {hasThumb ? (
                        <Link href={articleHref(item.id)}>
                          <StoryMedia
                            item={item}
                            className="w-[76px] h-[58px] sm:w-[84px] sm:h-[64px] object-cover border border-[var(--rule-hairline)] block"
                          />
                        </Link>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-4">
                <h3 className="font-[var(--font-display)] text-[17px] font-bold mb-2">Secondary Column</h3>
                <p className="text-sm text-[var(--ink-muted)]">Add more dispatches in /admin to populate this column.</p>
              </div>
            )}
          </div>
          {renderSidebar()}
        </section>

        {/* Reels Section */}
        <section className="pt-6 pb-7 border-b border-b-[var(--rule-hairline)]" id="reels-section">
          <div className="flex items-baseline justify-between border-t-2 border-t-[var(--rule-strong)] pt-2.5 mb-[18px]">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
              {strings.reelsHeading}
            </h2>
            <button
              type="button"
              className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
              onClick={() => selectSection("reels")}
            >
              {strings.viewAll} →
            </button>
          </div>
          {reels.length ? (
            <div className="grid grid-cols-1 min-[521px]:grid-cols-2 min-[961px]:grid-cols-4 gap-5 min-[961px]:gap-0">
              {reels.map((r, idx) => (
                <article
                  key={r.id}
                  className={`min-[961px]:px-4 ${
                    idx === 0
                      ? "min-[961px]:pl-0 min-[961px]:border-l-0"
                      : "min-[961px]:border-l min-[961px]:border-l-[var(--rule-hairline)]"
                  } ${idx === reels.length - 1 ? "min-[961px]:pr-0" : ""}`}
                >
                  <div className="relative border border-[var(--rule-hairline)] bg-[var(--bg-paper-inset)] mb-2.5 aspect-[9/14] overflow-hidden">
                    <span className="absolute top-2 left-2 bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-bold tracking-[0.1em] uppercase px-1.5 py-0.5 z-10">
                      REEL
                    </span>
                    <video className="w-full h-full object-cover block" src={r.videoUrl} poster={r.image || ""} controls preload="metadata" />
                  </div>
                  <span className={KICKER}>{r.category || "निमाड़"}</span>
                  <Link href={articleHref(r.id)} className="block group">
                    <h3 className="font-[var(--font-serif)] text-[15px] font-semibold leading-[1.35] group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                      {r.title}
                    </h3>
                  </Link>
                  <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                    <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                      {formatRelativeTime(r.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyBox
              title="No video reels imported yet"
              desc="Import Instagram reels via /scripts/import-instagram.js or add a post with a videoUrl from /admin."
              instagram={site.instagram}
              handle={site.handle}
            />
          )}
        </section>

        {/* Category Sections */}
        {HOME_BANDS.map((cat, bandIdx) => {
          const items = news.filter((n) => (n.category || "निमाड़") === cat);
          const slice = items.slice(0, 3);
          return (
            <section
              key={cat}
              className={`pt-6 pb-7 ${
                bandIdx === HOME_BANDS.length - 1 ? "border-b-0" : "border-b border-b-[var(--rule-hairline)]"
              }`}
            >
              <div className="flex items-baseline justify-between border-t-2 border-t-[var(--rule-strong)] pt-2.5 mb-[18px]">
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">{cat}</h2>
                <button
                  type="button"
                  className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  onClick={() => selectSection(cat)}
                >
                  {strings.viewAll} →
                </button>
              </div>
              {slice.length ? (
                <div className="grid grid-cols-1 min-[821px]:grid-cols-3 gap-0">
                  {slice.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`min-[821px]:px-5 ${
                        idx === 0
                          ? "min-[821px]:pl-0 min-[821px]:border-l-0"
                          : "min-[821px]:border-l min-[821px]:border-l-[var(--rule-hairline)] max-[820px]:mt-5 max-[820px]:pt-5 max-[820px]:border-t max-[820px]:border-t-[var(--rule-hairline)]"
                      } ${idx === slice.length - 1 ? "min-[821px]:pr-0" : ""}`}
                    >
                      {item.image ? (
                        <figure className="mb-3">
                          <Link href={articleHref(item.id)}>
                            <img
                              className="w-full aspect-[16/10] object-cover border border-[var(--rule-hairline)] block"
                              src={item.image}
                              alt={item.title}
                              loading="lazy"
                            />
                          </Link>
                        </figure>
                      ) : null}
                      <span className={KICKER}>{item.category || cat}</span>
                      <Link href={articleHref(item.id)} className="block group">
                        <h3 className="font-[var(--font-serif)] text-[17px] font-bold leading-[1.3] mb-1 group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="text-[13.5px] leading-[1.48] text-[var(--ink-secondary)]">{item.summary}</p>
                      <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                        <span className="font-semibold text-[var(--ink-secondary)]">{item.author}</span>
                        <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                          {formatRelativeTime(item.publishedAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyBox
                  title={`No stories in ${cat} yet`}
                  desc={`Stories tagged "${cat}" from /data/news.json will appear in this section automatically.`}
                  instagram={site.instagram}
                  handle={site.handle}
                />
              )}
            </section>
          );
        })}
      </>
    );
  };

  return (
    <>
      <SiteHeader
        breakingNews={news}
        onSectionSelect={selectSection}
        onSearchSubmit={handleSearchSubmit}
      />
      <main id="main-content" className={`${CONTAINER} pt-[18px] sm:pt-6 pb-9 sm:pb-14`}>
        {renderBody()}
      </main>
      <SiteFooter />
    </>
  );
}
