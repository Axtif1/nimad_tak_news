"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useSite } from "@/components/SiteProvider";
import { UI_STRINGS, formatPublishedDate, formatRelativeTime } from "@/lib/format";
import { BTN_RECT, BTN_RECT_SM, BTN_RECT_SOLID, CONTAINER, KICKER } from "@/lib/tw";

export function ArticleClient({ article, relatedStories, breakingNews, missingId }) {
  const { site, lang, setActiveSection, showNotice } = useSite();
  const [fontScale, setFontScale] = useState("normal");
  const strings = UI_STRINGS[lang] || UI_STRINGS.hi;

  useEffect(() => {
    const saved = localStorage.getItem("nimad_font_scale");
    if (saved === "large" || saved === "small") setFontScale(saved);
    if (article?.category) setActiveSection(article.category);
  }, [article, setActiveSection]);

  const changeScale = (scale) => {
    setFontScale(scale);
    localStorage.setItem("nimad_font_scale", scale);
    showNotice(scale === "large" ? "Reader text size increased." : "Reader text size decreased.");
  };

  if (!article) {
    return (
      <>
        <SiteHeader breakingNews={breakingNews} />
        <main id="main-content" className={`${CONTAINER} pt-[18px] md:pt-7 pb-10 md:pb-16`}>
          <div className="w-full max-w-[680px] mx-auto">
            <div className="border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] p-6">
              <h1 className="font-[var(--font-display)] text-[1.35rem] font-bold mb-2">Article not found</h1>
              <p className="text-sm text-[var(--ink-muted)] mb-4">
                No dispatch with ID &quot;{missingId}&quot; exists in /data/news.json.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/" className={BTN_RECT_SOLID}>RETURN TO FRONT PAGE</Link>
                <Link href="/admin" className={BTN_RECT}>OPEN ADMIN PANEL</Link>
              </div>
            </div>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const sourceUrl = article.instagramUrl || site.instagram;
  const paragraphs = String(article.body || "")
    .split(/\n{2,}|\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const proseSizeClass =
    fontScale === "large"
      ? "text-[1.12rem] md:text-[1.24rem]"
      : fontScale === "small"
      ? "text-[0.95rem] md:text-[1.02rem]"
      : "text-[1.02rem] md:text-[1.125rem]";

  return (
    <>
      <SiteHeader breakingNews={breakingNews} />
      <main id="main-content" className={`${CONTAINER} pt-[18px] md:pt-7 pb-10 md:pb-16`}>
        <div className="w-full max-w-[680px] mx-auto">
          <nav className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-3.5" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-[var(--ink-primary)] hover:underline">FRONT PAGE</Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/#${encodeURIComponent(article.category || "निमाड़")}`}
              className="text-[var(--accent)] hover:underline"
            >
              {article.category || "निमाड़"}
            </Link>
          </nav>

          <header className="pb-[18px] border-b border-b-[var(--rule-hairline)] mb-5">
            <h1 className="font-[var(--font-display)] text-[clamp(1.55rem,6vw,2.2rem)] md:text-[clamp(2rem,4vw,2.95rem)] font-extrabold leading-[1.18] md:leading-[1.09] tracking-[-0.015em] text-[var(--ink-primary)] mb-3.5">
              {article.title}
            </h1>
            <p className="font-[var(--font-serif)] text-[17px] md:text-[19px] leading-[1.48] text-[var(--ink-secondary)]">
              {article.summary}
            </p>

            <div className="flex items-start justify-between gap-4 flex-wrap mt-[18px] pt-3.5 border-t border-t-[var(--rule-hairline)]">
              <div className="flex items-center gap-3">
                <div
                  className="w-[42px] h-[42px] border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)] flex items-center justify-center font-[var(--font-display)] font-extrabold text-[15px] text-[var(--ink-primary)] shrink-0"
                  aria-hidden="true"
                >
                  RS
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--ink-primary)]">
                    {article.author || `${site.editor} | Nimad Tak Desk`}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {site.name} ({site.handle})
                  </div>
                  <div className="mt-0.5 font-[var(--font-mono)] text-[11.5px] text-[var(--ink-subtle)]">
                    {strings.publishedLabel}: {formatPublishedDate(article.publishedAt)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap no-print" aria-label="Article reading controls">
                <button type="button" className={BTN_RECT_SM} onClick={() => changeScale("small")} title="Decrease text size">A-</button>
                <button type="button" className={BTN_RECT_SM} onClick={() => changeScale("large")} title="Increase text size">A+</button>
                <button
                  type="button"
                  className={BTN_RECT_SM}
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(window.location.href).catch(() => {});
                    }
                    showNotice("Article link copied to clipboard.");
                  }}
                >
                  SHARE
                </button>
                <button type="button" className={BTN_RECT_SM} onClick={() => window.print()}>
                  PRINT
                </button>
              </div>
            </div>

            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] hover:underline"
            >
              Source: Instagram {site.handle} ↗
            </a>
          </header>

          {article.videoUrl ? (
            <figure className="mb-[26px]">
              <video
                src={article.videoUrl}
                poster={article.image || ""}
                controls
                className="w-full border border-[var(--rule-hairline)] block"
              />
              <figcaption className="mt-2 pb-2.5 border-b border-b-[var(--rule-hairline)] text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                {article.summary}
                <span className="text-[var(--ink-subtle)] uppercase text-[10.5px] tracking-[0.06em] ml-1.5">
                  VIDEO: {site.handle}
                </span>
              </figcaption>
            </figure>
          ) : article.image ? (
            <figure className="mb-[26px]">
              <img
                src={article.image}
                alt={article.title}
                className="w-full aspect-video object-cover border border-[var(--rule-hairline)] block"
              />
              <figcaption className="mt-2 pb-2.5 border-b border-b-[var(--rule-hairline)] text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                {article.summary}
                <span className="text-[var(--ink-subtle)] uppercase text-[10.5px] tracking-[0.06em] ml-1.5">
                  SOURCE: {site.handle}
                </span>
              </figcaption>
            </figure>
          ) : null}

          <div className={`font-[var(--font-serif)] ${proseSizeClass} leading-[1.66] md:leading-[1.72] text-[var(--ink-primary)] space-y-5`}>
            {paragraphs.length ? (
              paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? "first-letter:float-left first-letter:font-[var(--font-display)] first-letter:text-[3.1rem] md:first-letter:text-[4.15rem] first-letter:font-black first-letter:leading-[0.82] first-letter:pt-1 first-letter:pr-2.5 first-letter:pb-0.5 first-letter:text-[var(--ink-primary)]"
                      : ""
                  }
                >
                  {p}
                </p>
              ))
            ) : (
              <p>No additional text body provided for this post.</p>
            )}
          </div>

          <footer className="mt-8 pt-4 border-t-2 border-t-[var(--rule-strong)]">
            <div className="text-[12.5px] text-[var(--ink-muted)] px-3.5 py-3 bg-[var(--bg-paper-alt)] border-l-2 border-l-[var(--rule-medium)]">
              <strong>Source:</strong>{" "}
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] underline"
              >
                Instagram {site.handle}
              </a>{" "}
              — Published by {site.name} ({site.tagline}).
            </div>
          </footer>
        </div>

        <section className="mt-11 pt-4 border-t-2 border-t-[var(--rule-strong)] no-print" aria-label={strings.relatedStories}>
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] mb-[18px]">
            {strings.relatedStories}
          </h2>
          {relatedStories.length ? (
            <div className="grid grid-cols-1 min-[761px]:grid-cols-3 gap-0">
              {relatedStories.map((rel, idx) => (
                <article
                  key={rel.id}
                  className={`min-[761px]:px-[18px] ${
                    idx === 0
                      ? "min-[761px]:pl-0 min-[761px]:border-l-0"
                      : "min-[761px]:border-l min-[761px]:border-l-[var(--rule-hairline)]"
                  } ${idx === relatedStories.length - 1 ? "min-[761px]:pr-0 max-[760px]:pb-0 max-[760px]:mb-0 max-[760px]:border-b-0" : "max-[760px]:pb-[18px] max-[760px]:mb-[18px] max-[760px]:border-b max-[760px]:border-b-[var(--rule-hairline)]"}`}
                >
                  {rel.image ? (
                    <Link href={`/article?id=${encodeURIComponent(rel.id)}`}>
                      <img
                        className="w-full aspect-[16/10] object-cover border border-[var(--rule-hairline)] mb-2.5 block"
                        src={rel.image}
                        alt={rel.title}
                        loading="lazy"
                      />
                    </Link>
                  ) : null}
                  <span className={KICKER}>{rel.category || "निमाड़"}</span>
                  <Link href={`/article?id=${encodeURIComponent(rel.id)}`} className="block group">
                    <h3 className="font-[var(--font-display)] text-[17px] font-bold leading-[1.24] mb-1.5 group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-[3px]">
                      {rel.title}
                    </h3>
                  </Link>
                  <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-2">
                    <span className="font-semibold text-[var(--ink-secondary)]">{rel.author}</span>
                    <span className="font-[var(--font-mono)] text-[11px] text-[var(--ink-subtle)]">
                      {formatRelativeTime(rel.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-[13.5px] text-[var(--ink-muted)]">No additional stories available yet.</p>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
