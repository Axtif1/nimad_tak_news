/* ==========================================================================
   Shared Editorial Chrome — Nimad Tak News
   Reads brand info strictly from /config/site.json and news from /data/news.json
   ========================================================================== */

(function () {
  const DEFAULT_SITE = {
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

  const EDITIONS = {
    "Khargone": { city: "Khargone", weather: "27°C, Clear" },
    "Sendhwa": { city: "Sendhwa", weather: "26°C, Clear" },
    "Barwani": { city: "Barwani", weather: "28°C, Clear" },
    "Khandwa": { city: "Khandwa", weather: "27°C, Light Breeze" },
    "Burhanpur": { city: "Burhanpur", weather: "28°C, Clear" }
  };

  const NAV_CATEGORIES = [
    { id: "home", labelEn: "Home", labelHi: "मुख्य पृष्ठ" },
    { id: "निमाड़", labelEn: "निमाड़", labelHi: "निमाड़" },
    { id: "क्राइम", labelEn: "क्राइम", labelHi: "क्राइम" },
    { id: "राजनीति", labelEn: "राजनीति", labelHi: "राजनीति" },
    { id: "खेल", labelEn: "खेल", labelHi: "खेल" },
    { id: "व्यापार", labelEn: "व्यापार", labelHi: "व्यापार" },
    { id: "reels", labelEn: "Reels", labelHi: "रील्स" },
    { id: "about", labelEn: "About", labelHi: "हमारे बारे में", href: "/about.html" }
  ];

  const UI_STRINGS = {
    en: {
      breakingLabel: "BREAKING",
      searchPlaceholder: "Search Hindi headlines, news, categories...",
      mostRead: "MOST READ",
      latestUpdates: "LATEST UPDATES",
      deskInfoHeading: "EDITORIAL DESK",
      viewAll: "VIEW SECTION",
      relatedStories: "RELATED REPORTS",
      publishedLabel: "Published",
      reelsHeading: "REELS & VIDEO UPDATES"
    },
    hi: {
      breakingLabel: "ताज़ा ख़बर",
      searchPlaceholder: "ख़बरें, विषय या श्रेणी खोजें...",
      mostRead: "सर्वाधिक पढ़ा गया",
      latestUpdates: "ताज़ा अपडेट्स",
      deskInfoHeading: "संपादकीय डेस्क",
      viewAll: "पूरा अनुभाग देखें",
      relatedStories: "संबंधित ख़बरें",
      publishedLabel: "प्रकाशित",
      reelsHeading: "रील्स और वीडियो अपडेट्स"
    }
  };

  const state = {
    site: DEFAULT_SITE,
    news: [],
    lang: localStorage.getItem("nimad_lang") || "hi",
    theme: localStorage.getItem("nimad_theme") || "light",
    edition: localStorage.getItem("nimad_edition") || "Khargone",
    tickerOffset: 0,
    tickerRaf: null,
    tickerLastTs: 0,
    tickerPaused: false,
    tickerHoverPaused: false,
    activeSection: "home",
    onSectionSelect: null,
    onSearch: null,
    onLangChange: null
  };

  let readyPromise = null;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sortNewest(items) {
    return [...items].sort((a, b) => {
      const ta = new Date(a.publishedAt || 0).getTime();
      const tb = new Date(b.publishedAt || 0).getTime();
      return tb - ta;
    });
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return iso;
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return "Just now";
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
    return new Date(ts).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function formatPublishedDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  }

  function formatUtilityDate() {
    const now = new Date();
    return now.toLocaleDateString(state.lang === "hi" ? "hi-IN" : "en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function showNotice(message) {
    const el = document.getElementById("editorial-notice");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 3200);
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("nimad_theme", theme);
    ["theme-toggle", "mobile-theme-toggle"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.textContent = theme === "dark" ? "PAPER" : "DARK";
        btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      }
    });
  }

  function applyEdition(city) {
    const edition = EDITIONS[city] || EDITIONS["Khargone"];
    state.edition = edition.city;
    localStorage.setItem("nimad_edition", edition.city);

    ["edition-select", "mobile-edition-select"].forEach((id) => {
      const select = document.getElementById(id);
      if (select) select.value = edition.city;
    });

    ["weather-text", "mobile-weather-text"].forEach((id) => {
      const weatherEl = document.getElementById(id);
      if (weatherEl) weatherEl.textContent = edition.weather;
    });
  }

  function applySiteConfig() {
    const s = state.site;
    const isHi = state.lang === "hi";
    const strings = UI_STRINGS[state.lang] || UI_STRINGS.en;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        `${s.name} (${s.nameHindi}) — ${s.tagline}. ${s.description}. Editor: ${s.editor}.`
      );
    }

    const mastheadTitle = document.getElementById("masthead-title");
    if (mastheadTitle) {
      mastheadTitle.textContent = isHi ? s.nameHindi : s.name;
    }

    const mastheadTagline = document.getElementById("masthead-tagline");
    if (mastheadTagline) {
      mastheadTagline.textContent = `${s.tagline} · ${s.description}`;
    }

    const logoImg = document.getElementById("masthead-logo");
    if (logoImg) {
      logoImg.alt = `${s.name} logo`;
      logoImg.addEventListener("error", () => {
        logoImg.style.display = "none";
      });
    }

    // Utility date
    const formattedDate = formatUtilityDate();
    ["utility-date", "mobile-utility-date"].forEach((id) => {
      const dateEl = document.getElementById(id);
      if (dateEl) dateEl.textContent = formattedDate;
    });

    ["utility-ig-link", "mobile-ig-link"].forEach((id) => {
      const utilIg = document.getElementById(id);
      if (utilIg) {
        utilIg.href = s.instagram;
        utilIg.textContent = `${s.handle} (${s.followers})`;
      }
    });

    const breakingLabel = document.getElementById("breaking-label");
    if (breakingLabel) breakingLabel.textContent = strings.breakingLabel;

    const searchInput = document.getElementById("search-input");
    if (searchInput) searchInput.placeholder = strings.searchPlaceholder;

    const footerBrand = document.getElementById("footer-brand");
    if (footerBrand) footerBrand.textContent = `${s.name} · ${s.nameHindi}`;

    const footerNote = document.getElementById("footer-edition-note");
    if (footerNote) {
      footerNote.textContent = `${s.tagline} | ${s.description} | Editor: ${s.editor} | ${s.followers} Followers · ${s.posts} Posts`;
    }

    document.querySelectorAll("[data-site-instagram]").forEach((el) => {
      el.href = s.instagram;
      if (el.dataset.siteInstagram === "handle") {
        el.textContent = `Instagram (${s.handle})`;
      } else if (el.dataset.siteInstagram === "promo") {
        el.textContent = `Promotions: ${s.promotions}`;
      }
    });

    const footerCopy = document.getElementById("footer-copyright");
    if (footerCopy) {
      footerCopy.textContent = `© ${new Date().getFullYear()} ${s.name} (${s.nameHindi}). Editor: ${s.editor}.`;
    }
  }

  function applyLanguage(lang) {
    state.lang = lang;
    localStorage.setItem("nimad_lang", lang);

    document.querySelectorAll(".lang-toggle__btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lang === lang);
    });

    applySiteConfig();
    renderNav(state.activeSection);
    renderTicker();

    if (typeof state.onLangChange === "function") {
      state.onLangChange(lang);
    }
  }

  function renderNav(activeSection) {
    state.activeSection = activeSection || "home";
    const desktopList = document.getElementById("primary-nav-links");
    const mobileList = document.getElementById("mobile-drawer-links");
    const path = window.location.pathname;
    const isHomePage = path === "/" || path.endsWith("/index.html") || path === "/index.html";

    const buildItems = (isMobile) =>
      NAV_CATEGORIES.map((cat) => {
        const label = state.lang === "hi" ? cat.labelHi : cat.labelEn;
        const activeClass = cat.id === state.activeSection ? " is-active" : "";
        let href = cat.href || (isHomePage ? `#${encodeURIComponent(cat.id)}` : `/index.html#${encodeURIComponent(cat.id)}`);
        if (!cat.href && cat.id === "home" && !isHomePage) {
          href = "/index.html";
        }
        const cls = isMobile ? `mobile-drawer__link${activeClass}` : `nav-link${activeClass}`;
        const dataAttr = cat.href ? "" : `data-section="${escapeHtml(cat.id)}"`;
        return `<li><a href="${href}" class="${cls}" ${dataAttr}>${escapeHtml(label)}</a></li>`;
      }).join("");

    if (desktopList) desktopList.innerHTML = buildItems(false);
    if (mobileList) mobileList.innerHTML = buildItems(true);

    document.querySelectorAll("[data-section]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const sec = link.dataset.section;
        if (isHomePage && typeof state.onSectionSelect === "function") {
          e.preventDefault();
          state.onSectionSelect(sec);
          closeMobileDrawer();
        }
      });
    });
  }

  function renderTicker() {
    const contentEl = document.getElementById("breaking-content");
    if (!contentEl) return;

    const items = state.news;
    const entries = items.length
      ? items.slice(0, 8).map((item) => ({
          time: formatRelativeTime(item.publishedAt) || "LATEST",
          title: item.title,
          href: `/article.html?id=${encodeURIComponent(item.id)}`
        }))
      : [
          {
            time: state.site.handle,
            title: `${state.site.description} — Import posts via /scripts/import-instagram.js or publish from /admin.`,
            href: "/admin"
          }
        ];

    const buildSet = (isClone) =>
      entries
        .map(
          (entry) =>
            `<a href="${entry.href}" class="breaking-ticker__item"${isClone ? ' aria-hidden="true" tabindex="-1"' : ""}>` +
            `<span class="breaking-strip__time">${escapeHtml(entry.time)}</span>` +
            `<span class="breaking-strip__headline">${escapeHtml(entry.title)}</span>` +
            `</a><span class="breaking-ticker__sep" aria-hidden="true">■</span>`
        )
        .join("");

    contentEl.innerHTML = `<div class="breaking-ticker__track" id="breaking-ticker-track">${buildSet(false)}${buildSet(true)}</div>`;
    state.tickerOffset = 0;
  }

  function stepTicker(ts) {
    const track = document.getElementById("breaking-ticker-track");
    if (track) {
      const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!state.tickerPaused && !state.tickerHoverPaused && !reducedMotion) {
        if (state.tickerLastTs) {
          const dt = Math.min(0.05, (ts - state.tickerLastTs) / 1000);
          const halfWidth = track.scrollWidth / 2;
          if (halfWidth > 0) {
            state.tickerOffset = (state.tickerOffset + dt * 52) % halfWidth;
            track.style.transform = `translate3d(-${state.tickerOffset}px, 0, 0)`;
          }
        }
        state.tickerLastTs = ts;
      } else {
        state.tickerLastTs = ts;
      }
    }
    state.tickerRaf = requestAnimationFrame(stepTicker);
  }

  function startTicker() {
    if (state.tickerRaf) cancelAnimationFrame(state.tickerRaf);
    state.tickerLastTs = 0;
    state.tickerRaf = requestAnimationFrame(stepTicker);
  }

  function nudgeTicker(deltaPx) {
    const track = document.getElementById("breaking-ticker-track");
    if (!track) return;
    const halfWidth = track.scrollWidth / 2;
    if (halfWidth <= 0) return;
    state.tickerOffset = ((state.tickerOffset + deltaPx) % halfWidth + halfWidth) % halfWidth;
    track.style.transform = `translate3d(-${state.tickerOffset}px, 0, 0)`;
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById("mobile-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    if (drawer) drawer.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  async function loadData() {
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      try {
        const [siteRes, newsRes] = await Promise.all([
          fetch("/config/site.json", { cache: "no-store" }),
          fetch("/data/news.json", { cache: "no-store" })
        ]);
        if (siteRes.ok) {
          state.site = { ...DEFAULT_SITE, ...(await siteRes.json()) };
        }
        if (newsRes.ok) {
          const rawNews = await newsRes.json();
          state.news = Array.isArray(rawNews) ? sortNewest(rawNews) : [];
        }
      } catch (err) {
        console.error("Failed to load site.json or news.json:", err);
      }
      return state;
    })();
    return readyPromise;
  }

  async function initControls() {
    await loadData();

    applyTheme(state.theme);
    ["theme-toggle", "mobile-theme-toggle"].forEach((id) => {
      const themeBtn = document.getElementById(id);
      if (themeBtn) {
        themeBtn.addEventListener("click", () => {
          applyTheme(state.theme === "dark" ? "light" : "dark");
        });
      }
    });

    applyEdition(state.edition);
    ["edition-select", "mobile-edition-select"].forEach((id) => {
      const editionSelect = document.getElementById(id);
      if (editionSelect) {
        editionSelect.addEventListener("change", (e) => {
          applyEdition(e.target.value);
          showNotice(`Switched to ${e.target.value} Desk.`);
        });
      }
    });

    document.querySelectorAll(".lang-toggle__btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLanguage(btn.dataset.lang);
      });
    });

    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobileDrawer = document.getElementById("mobile-drawer");
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener("click", () => {
        const isOpen = mobileDrawer.classList.toggle("is-open");
        mobileBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }

    const searchBox = document.getElementById("search-box");
    const searchBtn = document.getElementById("search-toggle-btn");
    const searchInput = document.getElementById("search-input");
    const searchForm = document.getElementById("search-form");

    if (searchBtn && searchBox && searchInput) {
      searchBtn.addEventListener("click", () => {
        const isOpen = searchBox.classList.toggle("is-open");
        searchBtn.setAttribute("aria-expanded", String(isOpen));
        if (isOpen) {
          setTimeout(() => searchInput.focus(), 40);
        } else if (searchInput.value.trim() && typeof state.onSearch === "function") {
          searchInput.value = "";
          state.onSearch("");
        }
      });

      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          searchBox.classList.remove("is-open");
          searchBtn.setAttribute("aria-expanded", "false");
          searchInput.value = "";
          if (typeof state.onSearch === "function") state.onSearch("");
        }
      });
    }

    if (searchForm && searchInput) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (typeof state.onSearch === "function") {
          state.onSearch(query);
        } else if (query) {
          window.location.href = `/index.html?q=${encodeURIComponent(query)}`;
        }
      });
    }

    const prevBtn = document.getElementById("ticker-prev");
    const pauseBtn = document.getElementById("ticker-pause");
    const nextBtn = document.getElementById("ticker-next");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => nudgeTicker(-260));
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => nudgeTicker(260));
    }
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        state.tickerPaused = !state.tickerPaused;
        pauseBtn.setAttribute("aria-pressed", String(state.tickerPaused));
        pauseBtn.setAttribute(
          "aria-label",
          state.tickerPaused ? "Resume breaking ticker" : "Pause breaking ticker"
        );
        pauseBtn.innerHTML = state.tickerPaused
          ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20" /></svg>'
          : '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" /><rect x="14" y="4" width="5" height="16" /></svg>';
      });
    }

    const tickerRegion = document.querySelector(".breaking-strip");
    if (tickerRegion) {
      tickerRegion.addEventListener("mouseenter", () => {
        state.tickerHoverPaused = true;
      });
      tickerRegion.addEventListener("mouseleave", () => {
        state.tickerHoverPaused = false;
      });
      tickerRegion.addEventListener("focusin", () => {
        state.tickerHoverPaused = true;
      });
      tickerRegion.addEventListener("focusout", () => {
        state.tickerHoverPaused = false;
      });
    }

    applyLanguage(state.lang);
    startTicker();
  }

  window.DISPATCH_SHARED = {
    state,
    NAV_CATEGORIES,
    UI_STRINGS,
    escapeHtml,
    sortNewest,
    formatRelativeTime,
    formatPublishedDate,
    renderNav,
    showNotice,
    loadData,
    initControls
  };
})();
