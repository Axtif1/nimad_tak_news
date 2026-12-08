"use client";

import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useSite } from "@/components/SiteProvider";
import { BTN_RECT, BTN_RECT_SOLID, CONTAINER, KICKER } from "@/lib/tw";

export function AboutClient({ breakingNews }) {
  const { site } = useSite();

  const factItems = [
    { label: "Publication:", val: `${site.name} (${site.nameHindi})` },
    { label: "Editor:", val: site.editor },
    { label: "Official Handle:", link: site.instagram, text: site.handle },
    { label: "Community Reach:", val: `${site.followers} Followers · ${site.posts} Posts` },
    { label: "Editorial Charter:", val: `${site.tagline} — ${site.description}` },
    { label: "Promotions & Enquiries:", val: `${site.promotions} — `, link: site.instagram, text: site.instagram }
  ];

  return (
    <>
      <SiteHeader breakingNews={breakingNews} />
      <main id="main-content" className={`${CONTAINER} pt-[18px] md:pt-7 pb-10 md:pb-16`}>
        <div className="w-full max-w-[680px] mx-auto">
          <nav className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-3.5" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-[var(--ink-primary)] hover:underline">FRONT PAGE</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[var(--accent)]">ABOUT</span>
          </nav>

          <header className="pb-[18px] border-b border-b-[var(--rule-hairline)] mb-5">
            <div className="flex items-center gap-4 mb-4 flex-wrap">
              <img
                src="/logo.png"
                alt={`${site.name} logo`}
                className="h-[68px] w-auto max-w-[210px] object-contain bg-transparent"
              />
              <div>
                <span className={KICKER}>{site.tagline}</span>
                <h1 className="font-[var(--font-display)] text-[clamp(1.6rem,4vw,2.6rem)] font-extrabold leading-[1.1] tracking-[-0.015em] text-[var(--ink-primary)] mb-1">
                  About Our Desk
                </h1>
                <p className="text-sm text-[var(--ink-muted)]">
                  Editor: {site.editor} · {site.handle}
                </p>
              </div>
            </div>
            <p className="font-[var(--font-serif)] text-[18px] leading-[1.48] text-[var(--ink-secondary)]">
              {site.description} — Independent regional journalism serving the Nimar belt.
            </p>
          </header>

          <aside className="my-6 p-4 sm:p-5 border border-[var(--rule-strong)] bg-[var(--bg-paper-alt)]" aria-label="Publication Details">
            <h2 className="font-[var(--font-sans)] text-[11.5px] font-bold uppercase tracking-[0.12em] text-[var(--accent)] pb-2 border-b border-b-[var(--rule-hairline)] mb-3">
              PUBLICATION &amp; EDITORIAL PROFILE
            </h2>
            <ul>
              {factItems.map((item, idx) => (
                <li
                  key={item.label}
                  className={`relative pl-3.5 py-1.5 text-sm leading-relaxed text-[var(--ink-secondary)] ${
                    idx === factItems.length - 1 ? "pb-0 border-b-0" : "border-b border-b-[var(--rule-hairline)]"
                  } before:content-[''] before:absolute before:left-0 before:top-[13px] before:w-[5px] before:h-[5px] before:bg-[var(--ink-primary)]`}
                >
                  <strong>{item.label}</strong>{" "}
                  {item.val || ""}
                  {item.link ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] underline">
                      {item.text}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </aside>

          <div className="font-[var(--font-serif)] text-[1.05rem] md:text-[1.125rem] leading-[1.7] text-[var(--ink-primary)] space-y-5">
            <p className="first-letter:float-left first-letter:font-[var(--font-display)] first-letter:text-[3.1rem] md:first-letter:text-[4.15rem] first-letter:font-black first-letter:leading-[0.82] first-letter:pt-1 first-letter:pr-2.5 first-letter:pb-0.5 first-letter:text-[var(--ink-primary)]">
              <span className="font-[var(--font-sans)] text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink-secondary)] mr-1.5">
                NIMAR DESK —
              </span>
              {site.name} ({site.nameHindi}) delivers local ground reporting, civic updates, crime alerts, mandi and business news, politics, and sports coverage across Khargone, Sendhwa, Barwani, Khandwa, and Burhanpur.
            </p>
            <p>
              Edited by {site.editor}, every dispatch on this portal is sourced directly from verified newsroom entries or official Instagram posts published on {site.handle}.
            </p>
          </div>

          <div className="mt-6 flex gap-2.5 flex-wrap">
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={BTN_RECT_SOLID}>
              FOLLOW {site.handle}
            </a>
            <Link href="/" className={BTN_RECT}>READ LATEST NEWS</Link>
            <Link href="/admin" className={BTN_RECT}>EDITORIAL ADMIN</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
