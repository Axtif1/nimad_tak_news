"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/SiteProvider";
import { EDITIONS, NAV_CATEGORIES, UI_STRINGS, formatRelativeTime } from "@/lib/format";
import { BTN_RECT_SM, BTN_RECT_SM_SOLID, BTN_RECT_SOLID, CONTAINER } from "@/lib/tw";

export function SiteHeader({ breakingNews = [], onSectionSelect, onSearchSubmit, showTicker = true }) {
  const { site, lang, setLang, theme, toggleTheme, edition, setEdition, activeSection } = useSite();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const searchInputRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const hoverPausedRef = useRef(false);

  const isHome = pathname === "/";
  const strings = UI_STRINGS[lang] || UI_STRINGS.hi;
  const currentWeather = (EDITIONS[edition] || EDITIONS.Khargone).weather;

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    );
  }, [lang]);

  useEffect(() => {
    if (!showTicker) return;
    let rafId = 0;
    let lastTs = 0;

    const step = (ts) => {
      const track = trackRef.current;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (track && !hoverPausedRef.current && !reduced) {
        if (lastTs) {
          const dt = Math.min(0.05, (ts - lastTs) / 1000);
          const halfWidth = track.scrollWidth / 2;
          if (halfWidth > 0) {
            offsetRef.current = (offsetRef.current + dt * 52) % halfWidth;
            track.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
          }
        }
        lastTs = ts;
      } else {
        lastTs = ts;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [showTicker, breakingNews, lang]);

  const handleNavClick = (e, cat) => {
    if (cat.href) {
      setMobileOpen(false);
      return;
    }
    if (isHome && onSectionSelect) {
      e.preventDefault();
      onSectionSelect(cat.id);
      setMobileOpen(false);
    } else {
      setMobileOpen(false);
    }
  };

  const handleSearchToggle = () => {
    const next = !searchOpen;
    setSearchOpen(next);
    if (next) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else if (searchText.trim() && isHome && onSearchSubmit) {
      setSearchText("");
      onSearchSubmit("");
    }
  };

  const handleSearchForm = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    if (isHome && onSearchSubmit) {
      onSearchSubmit(q);
    } else if (q) {
      router.push(`/?q=${encodeURIComponent(q)}`);
    }
  };

  const tickerEntries = breakingNews.length
    ? breakingNews.slice(0, 8).map((item) => ({
        id: item.id,
        time: formatRelativeTime(item.publishedAt) || "LATEST",
        title: item.title,
        href: `/article?id=${encodeURIComponent(item.id)}`
      }))
    : [
        {
          id: "empty",
          time: site.handle,
          title: `${site.description} — Import posts via /scripts/import-instagram.js or publish from /admin.`,
          href: "/admin"
        }
      ];

  const langBtnClass = (active) =>
    `border-0 text-[11px] font-semibold px-2 py-[3px] tracking-[0.05em] cursor-pointer rounded-none ${
      active ? "bg-[var(--ink-primary)] text-[var(--bg-paper)]" : "bg-transparent text-[var(--ink-muted)]"
    }`;

  return (
    <>
      {/* 1. Top Utility Bar (Desktop >= 820px) */}
      <div className="hidden min-[821px]:block border-t-[3px] border-t-[var(--accent)] border-b border-b-[var(--rule-hairline)] bg-[var(--bg-paper)] text-xs text-[var(--ink-muted)] tracking-[0.02em] no-print">
        <div className={`${CONTAINER} flex items-center justify-between min-h-9 gap-4 flex-wrap py-1.5`}>
          <div className="flex items-center gap-3.5 flex-wrap">
            <time id="utility-date">{dateLabel}</time>
            <span className="text-[var(--rule-medium)] select-none" aria-hidden="true">|</span>
            <label className="sr-only" htmlFor="edition-select">Edition City</label>
            <select
              id="edition-select"
              className="appearance-none bg-transparent border border-[var(--rule-hairline)] text-[var(--ink-primary)] text-[11px] font-semibold uppercase tracking-[0.05em] px-2 py-[3px] cursor-pointer rounded-none"
              aria-label="Select city edition"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
            >
              {Object.keys(EDITIONS).map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
            <span className="text-[var(--rule-medium)] select-none" aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1.5 font-[var(--font-mono)] text-[11.5px]">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" aria-hidden="true">
                <rect x="7" y="7" width="10" height="10" />
                <line x1="12" y1="1" x2="12" y2="4" />
                <line x1="12" y1="20" x2="12" y2="23" />
                <line x1="1" y1="12" x2="4" y2="12" />
                <line x1="20" y1="12" x2="23" y2="12" />
              </svg>
              <span>{currentWeather}</span>
            </span>
            <span className="text-[var(--rule-medium)] select-none" aria-hidden="true">|</span>
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
              {site.handle} ({site.followers})
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex border border-[var(--rule-hairline)]" role="group" aria-label="Language toggle">
              <button type="button" className={langBtnClass(lang === "en")} onClick={() => setLang("en")}>
                EN
              </button>
              <button type="button" className={langBtnClass(lang === "hi")} onClick={() => setLang("hi")}>
                हिन्दी
              </button>
            </div>
            <button
              type="button"
              className={BTN_RECT_SM}
              aria-label="Toggle dark mode"
              aria-pressed={theme === "dark"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? "PAPER" : "DARK"}
            </button>
            <Link href="/admin" className={BTN_RECT_SM_SOLID}>
              ADMIN
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Masthead (Desktop >= 820px) */}
      <header className="hidden min-[821px]:block pt-2.5 pb-2 border-b-[3px] border-b-[var(--rule-strong)] relative after:content-[''] after:block after:absolute after:left-0 after:right-0 after:-bottom-1.5 after:h-px after:bg-[var(--rule-strong)] no-print">
        <div className={`${CONTAINER} flex flex-col items-center justify-center`}>
          <div className="text-center">
            <Link href="/" className="inline-flex items-center justify-center flex-wrap gap-3.5" aria-label={`${site.name} — Home`}>
              <img
                src="/logo.png"
                alt={`${site.name} (${site.nameHindi})`}
                className="h-[54px] w-auto max-w-[190px] object-contain border-0 bg-transparent shrink-0"
              />
              <h1 className="sr-only">{lang === "hi" ? site.nameHindi : site.name}</h1>
            </Link>
            <p className="mt-1 font-[var(--font-sans)] text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              {site.tagline} · {site.description}
            </p>
          </div>
        </div>
      </header>

      {/* 3. Primary Navigation */}
      <nav className="mt-0 min-[821px]:mt-[5px] border-t-[3px] border-t-[var(--accent)] min-[821px]:border-t-0 border-b border-b-[var(--rule-strong)] bg-[var(--bg-paper)] sticky top-0 z-40 no-print" aria-label="Primary sections">
        <div className={`${CONTAINER} flex items-center justify-between gap-2.5 min-[821px]:gap-4 min-h-[50px] min-[821px]:min-h-[44px]`}>
          <button
            type="button"
            className="inline-flex min-[821px]:hidden items-center justify-center w-[34px] h-[34px] border border-[var(--rule-strong)] bg-transparent text-[var(--ink-primary)] p-0 shrink-0 cursor-pointer rounded-none"
            aria-expanded={mobileOpen}
            aria-label="Open section menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <Link
            href="/"
            className={`${searchOpen ? "hidden min-[521px]:inline-flex" : "inline-flex"} min-[821px]:hidden items-center justify-center mx-auto shrink min-w-0`}
            aria-label={`${site.name} — Home`}
          >
            <img src="/logo.png" alt={`${site.name} (${site.nameHindi})`} className="h-9 w-auto max-w-[145px] object-contain block" />
          </Link>

          <ul className="hidden min-[821px]:flex items-center gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV_CATEGORIES.map((cat) => {
              const label = lang === "hi" ? cat.labelHi : cat.labelEn;
              const isActive = cat.href ? pathname === cat.href : isHome && activeSection === cat.id;
              const href = cat.href || (cat.id === "home" ? "/" : `/#${encodeURIComponent(cat.id)}`);
              return (
                <li key={cat.id}>
                  <Link
                    href={href}
                    className={`inline-block py-3 text-xs font-semibold uppercase tracking-[0.09em] whitespace-nowrap border-b-2 transition-colors duration-150 ${
                      isActive
                        ? "text-[var(--ink-primary)] border-b-[var(--accent)]"
                        : "text-[var(--ink-secondary)] border-b-transparent hover:text-[var(--ink-primary)]"
                    }`}
                    onClick={(e) => handleNavClick(e, cat)}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center relative">
              <form className="flex items-center" role="search" onSubmit={handleSearchForm}>
                <label htmlFor="search-input" className="sr-only">Search articles</label>
                <input
                  ref={searchInputRef}
                  type="search"
                  id="search-input"
                  className={`h-[34px] bg-[var(--bg-paper)] text-[var(--ink-primary)] text-[13px] transition-all duration-150 rounded-none ${
                    searchOpen
                      ? "w-[min(210px,calc(100vw-116px))] sm:w-[220px] opacity-100 px-2.5 border border-[var(--rule-strong)] border-r-0 pointer-events-auto"
                      : "w-0 opacity-0 p-0 border-0 pointer-events-none"
                  }`}
                  placeholder={strings.searchPlaceholder}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setSearchOpen(false);
                      setSearchText("");
                      if (isHome && onSearchSubmit) onSearchSubmit("");
                    }
                  }}
                  autoComplete="off"
                />
              </form>
              <button
                type="button"
                className="inline-flex items-center justify-center w-[34px] h-[34px] border border-[var(--rule-hairline)] bg-transparent text-[var(--ink-primary)] hover:border-[var(--rule-strong)] hover:bg-[var(--bg-paper-alt)] transition-colors duration-150 cursor-pointer rounded-none"
                aria-label="Open search"
                aria-expanded={searchOpen}
                onClick={handleSearchToggle}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
                  <rect x="3" y="3" width="13" height="13" />
                  <line x1="16" y1="16" x2="21" y2="21" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Hamburger Drawer */}
        {mobileOpen ? (
          <div className="border-t border-t-[var(--rule-hairline)] border-b border-b-[var(--rule-strong)] bg-[var(--bg-paper-alt)] py-3">
            <div className={CONTAINER}>
              <ul className="grid grid-cols-1 min-[421px]:grid-cols-2 gap-0.5">
                {NAV_CATEGORIES.map((cat) => {
                  const label = lang === "hi" ? cat.labelHi : cat.labelEn;
                  const isActive = cat.href ? pathname === cat.href : isHome && activeSection === cat.id;
                  const href = cat.href || (cat.id === "home" ? "/" : `/#${encodeURIComponent(cat.id)}`);
                  return (
                    <li key={cat.id}>
                      <Link
                        href={href}
                        className={`block py-2.5 px-2 text-xs font-semibold uppercase tracking-[0.08em] border-b border-b-[var(--rule-hairline)] ${
                          isActive ? "text-[var(--accent)]" : "text-[var(--ink-primary)]"
                        }`}
                        onClick={(e) => handleNavClick(e, cat)}
                      >
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 pt-3 border-t border-t-[var(--rule-strong)] flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2.5 flex-wrap text-[11.5px] text-[var(--ink-muted)]">
                  <time>{dateLabel}</time>
                  <span className="font-[var(--font-mono)]">{currentWeather}</span>
                </div>
                <div className="flex items-center justify-between gap-2.5 flex-wrap text-[11.5px] text-[var(--ink-muted)]">
                  <select
                    className="appearance-none bg-transparent border border-[var(--rule-hairline)] text-[var(--ink-primary)] text-[11px] font-semibold uppercase tracking-[0.05em] px-2 py-[3px] cursor-pointer rounded-none"
                    aria-label="Select city edition"
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                  >
                    {Object.keys(EDITIONS).map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                  <a
                    href={site.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--ink-primary)] hover:underline"
                  >
                    {site.handle} ({site.followers})
                  </a>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex border border-[var(--rule-hairline)]" role="group" aria-label="Language toggle">
                    <button type="button" className={langBtnClass(lang === "en")} onClick={() => setLang("en")}>
                      EN
                    </button>
                    <button type="button" className={langBtnClass(lang === "hi")} onClick={() => setLang("hi")}>
                      हिन्दी
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={BTN_RECT_SM} onClick={toggleTheme}>
                      {theme === "dark" ? "PAPER" : "DARK"}
                    </button>
                    <Link href="/admin" className={BTN_RECT_SM_SOLID} onClick={() => setMobileOpen(false)}>
                      ADMIN
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </nav>

      {/* 4. Movable Breaking News Strip */}
      {showTicker ? (
        <div
          className="border-b border-b-[var(--rule-hairline)] bg-[var(--bg-paper-alt)] no-print"
          role="region"
          aria-label="Breaking news"
          onMouseEnter={() => { hoverPausedRef.current = true; }}
          onMouseLeave={() => { hoverPausedRef.current = false; }}
          onFocus={() => { hoverPausedRef.current = true; }}
          onBlur={() => { hoverPausedRef.current = false; }}
        >
          <div className={`${CONTAINER} flex items-stretch min-h-9`}>
            <span className="inline-flex items-center px-2 sm:px-3 bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] shrink-0">
              {strings.breakingLabel}
            </span>
            <div className="flex-1 flex items-center px-3 min-w-0 overflow-hidden text-[13px] leading-[1.35]">
              <div className="inline-flex items-center whitespace-nowrap will-change-transform" ref={trackRef}>
                {tickerEntries.map((entry) => (
                  <span key={`a-${entry.id}`} className="inline-flex items-center">
                    <Link href={entry.href} className="inline-flex items-center py-2 text-[var(--ink-primary)] shrink-0 group">
                      <span className="font-[var(--font-mono)] text-[11.5px] text-[var(--accent)] font-semibold mr-2 shrink-0">
                        {entry.time}
                      </span>
                      <span className="font-medium text-[var(--ink-primary)] whitespace-nowrap group-hover:underline">
                        {entry.title}
                      </span>
                    </Link>
                    <span className="inline-block mx-[18px] text-[var(--accent)] text-[8px] shrink-0" aria-hidden="true">■</span>
                  </span>
                ))}
                {tickerEntries.map((entry) => (
                  <span key={`b-${entry.id}`} className="inline-flex items-center" aria-hidden="true">
                    <Link href={entry.href} className="inline-flex items-center py-2 text-[var(--ink-primary)] shrink-0 group" tabIndex={-1}>
                      <span className="font-[var(--font-mono)] text-[11.5px] text-[var(--accent)] font-semibold mr-2 shrink-0">
                        {entry.time}
                      </span>
                      <span className="font-medium text-[var(--ink-primary)] whitespace-nowrap group-hover:underline">
                        {entry.title}
                      </span>
                    </Link>
                    <span className="inline-block mx-[18px] text-[var(--accent)] text-[8px] shrink-0" aria-hidden="true">■</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function SiteFooter() {
  const { site } = useSite();
  const linkClass = "text-[12.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:underline";

  return (
    <footer className="border-t-2 border-t-[var(--rule-strong)] bg-[var(--bg-paper-alt)] pt-8 pb-7 text-[13px] no-print">
      <div className={CONTAINER}>
        <div className="flex items-end justify-between gap-6 pb-[22px] border-b border-b-[var(--rule-hairline)] flex-wrap">
          <div>
            <div className="font-[var(--font-display)] text-[1.6rem] font-black tracking-[-0.01em] uppercase">
              {site.name} · {site.nameHindi}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {site.tagline} | {site.description} | Editor: {site.editor} | {site.followers} Followers · {site.posts} Posts
            </p>
          </div>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={`${BTN_RECT_SOLID} max-[640px]:w-full`}>
            Instagram ({site.handle})
          </a>
        </div>

        <div className="grid grid-cols-1 min-[421px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 py-6 border-b border-b-[var(--rule-hairline)]">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-primary)] mb-2.5">SECTIONS</h3>
            <ul className="space-y-1.5">
              <li><Link href="/#%E0%A4%A8%E0%A4%BF%E0%A4%AE%E0%A4%BE%E0%A4%A1%E0%A4%BC" className={linkClass}>निमाड़ (Local)</Link></li>
              <li><Link href="/#%E0%A4%95%E0%A5%8D%E0%A4%B0%E0%A4%BE%E0%A4%87%E0%A4%AE" className={linkClass}>क्राइम (Crime)</Link></li>
              <li><Link href="/#%E0%A4%B0%E0%A4%BE%E0%A4%9C%E0%A4%A8%E0%A5%80%E0%A4%A4%E0%A4%BF" className={linkClass}>राजनीति (Politics)</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-primary)] mb-2.5">MORE DESKS</h3>
            <ul className="space-y-1.5">
              <li><Link href="/#%E0%A4%96%E0%A5%87%E0%A4%B2" className={linkClass}>खेल (Sports)</Link></li>
              <li><Link href="/#%E0%A4%B5%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%AA%E0%A4%BE%E0%A4%B0" className={linkClass}>व्यापार (Business)</Link></li>
              <li><Link href="/#reels" className={linkClass}>Reels &amp; Video</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-primary)] mb-2.5">COVERAGE</h3>
            <ul className="space-y-1.5">
              <li><Link href="/" className={linkClass}>Khargone &amp; Sendhwa</Link></li>
              <li><Link href="/" className={linkClass}>Barwani &amp; Khandwa</Link></li>
              <li><Link href="/" className={linkClass}>Burhanpur Desk</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-primary)] mb-2.5">CONNECT</h3>
            <ul className="space-y-1.5">
              <li><a href={site.instagram} target="_blank" rel="noopener noreferrer" className={linkClass}>Instagram ({site.handle})</a></li>
              <li><a href={site.instagram} target="_blank" rel="noopener noreferrer" className={linkClass}>Promotions: {site.promotions}</a></li>
              <li><Link href="/about" className={linkClass}>About {site.name}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-primary)] mb-2.5">NEWSROOM</h3>
            <ul className="space-y-1.5">
              <li><Link href="/admin" className={linkClass}>Admin &amp; Import Desk</Link></li>
              <li><Link href="/about" className={linkClass}>Editorial Desk Info</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 text-[11.5px] text-[var(--ink-subtle)] flex-wrap">
          <span>© {new Date().getFullYear()} {site.name} ({site.nameHindi}). Editor: {site.editor}.</span>
          <div className="flex gap-4 flex-wrap">
            <Link href="/about" className="hover:text-[var(--ink-primary)] hover:underline">About</Link>
            <Link href="/admin" className="hover:text-[var(--ink-primary)] hover:underline">Admin</Link>
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--ink-primary)] hover:underline">Instagram</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
