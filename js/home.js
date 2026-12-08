/* ==========================================================================
   Front Page, Section Filter, Reels & Search — Reads strictly from /data/news.json
   ========================================================================== */

(function () {
  const shared = window.DISPATCH_SHARED;
  const mainEl = document.getElementById("main-content");
  if (!mainEl) return;

  function articleUrl(id) {
    return `/article.html?id=${encodeURIComponent(id)}`;
  }

  function strings() {
    return shared.UI_STRINGS[shared.state.lang] || shared.UI_STRINGS.en;
  }

  function renderEmptyState(title, desc) {
    const s = shared.state.site;
    return `
      <div class="empty-state">
        <h2 class="empty-state__title">${shared.escapeHtml(title)}</h2>
        <p class="empty-state__desc">${shared.escapeHtml(desc)}</p>
        <div class="empty-state__actions">
          <a href="/admin" class="btn-rect btn-rect--solid">OPEN ADMIN DESK</a>
          <a href="${shared.escapeHtml(s.instagram)}" target="_blank" rel="noopener noreferrer" class="btn-rect">
            VIEW ${shared.escapeHtml(s.handle)} ON INSTAGRAM
          </a>
        </div>
      </div>
    `;
  }

  function renderMedia(item, className) {
    if (item.image) {
      return `<img class="${className}" src="${shared.escapeHtml(item.image)}" alt="${shared.escapeHtml(item.title)}" loading="lazy" />`;
    }
    if (item.videoUrl) {
      return `<video class="${className}" src="${shared.escapeHtml(item.videoUrl)}" muted playsinline preload="metadata"></video>`;
    }
    return "";
  }

  function renderLeadStory(article) {
    const mediaHtml = renderMedia(article, "story-figure__img");
    const related = shared.state.news.filter((n) => n.id !== article.id).slice(0, 2);

    return `
      <article class="lead-story">
        ${
          mediaHtml
            ? `<figure class="story-figure">
                <a href="${articleUrl(article.id)}">${mediaHtml}</a>
                <figcaption class="story-figure__caption">
                  ${shared.escapeHtml(article.summary)}
                  <span class="story-figure__credit">SOURCE: ${shared.escapeHtml(shared.state.site.handle)}</span>
                </figcaption>
              </figure>`
            : ""
        }
        <span class="kicker">${shared.escapeHtml(article.category || "निमाड़")}</span>
        <a href="${articleUrl(article.id)}" class="headline-link">
          <h2 class="story-headline lead-story__title">${shared.escapeHtml(article.title)}</h2>
        </a>
        <p class="lead-story__deck">${shared.escapeHtml(article.summary)}</p>
        <div class="byline">
          <span class="byline__author">${shared.escapeHtml(article.author)}</span>
          <span>•</span>
          <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(article.publishedAt))}</span>
        </div>
        ${
          article.instagramUrl
            ? `<a href="${shared.escapeHtml(article.instagramUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">Source: Instagram ${shared.escapeHtml(shared.state.site.handle)} ↗</a>`
            : ""
        }
        ${
          related.length
            ? `<div class="lead-story__related">
                <div class="lead-story__related-label">MORE FROM ${shared.escapeHtml(shared.state.site.name.toUpperCase())}</div>
                <ul>
                  ${related
                    .map(
                      (r) =>
                        `<li class="lead-story__related-item"><a href="${articleUrl(r.id)}">${shared.escapeHtml(r.title)}</a></li>`
                    )
                    .join("")}
                </ul>
              </div>`
            : ""
        }
      </article>
    `;
  }

  function renderSecondaryItem(article, idx) {
    const hasThumb = idx < 3 && (article.image || article.videoUrl);
    return `
      <article class="secondary-story">
        <span class="kicker">${shared.escapeHtml(article.category || "निमाड़")}</span>
        <div class="${hasThumb ? "secondary-story__row" : ""}">
          <div>
            <a href="${articleUrl(article.id)}" class="headline-link">
              <h3 class="story-headline secondary-story__title">${shared.escapeHtml(article.title)}</h3>
            </a>
            <p class="secondary-story__summary">${shared.escapeHtml(article.summary)}</p>
            <div class="byline">
              <span class="byline__author">${shared.escapeHtml(article.author)}</span>
              <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(article.publishedAt))}</span>
            </div>
          </div>
          ${
            hasThumb
              ? `<a href="${articleUrl(article.id)}">
                  ${renderMedia(article, "secondary-story__thumb")}
                </a>`
              : ""
          }
        </div>
      </article>
    `;
  }

  function renderSidebar() {
    const s = strings();
    const site = shared.state.site;
    const allNews = shared.state.news;
    const mostRead = allNews.slice(0, 5);
    const latest = allNews.slice(0, 5);

    return `
      <aside class="front-grid__sidebar" aria-label="Highlights and Desk Info">
        <section class="sidebar-module">
          <h3 class="sidebar-module__heading">${s.mostRead}</h3>
          ${
            mostRead.length
              ? `<ol>
                  ${mostRead
                    .map(
                      (item, i) => `
                    <li class="most-read-item">
                      <span class="most-read-item__num">${i + 1}</span>
                      <div>
                        <a href="${articleUrl(item.id)}" class="headline-link">
                          <div class="story-headline most-read-item__title">${shared.escapeHtml(item.title)}</div>
                        </a>
                        <div class="most-read-item__meta">${shared.escapeHtml(item.category || "निमाड़")} • ${shared.escapeHtml(shared.formatRelativeTime(item.publishedAt))}</div>
                      </div>
                    </li>`
                    )
                    .join("")}
                </ol>`
              : `<p style="font-size: 0.8rem; color: var(--ink-muted);">No published items in this feed yet.</p>`
          }
        </section>

        <section class="sidebar-module">
          <h3 class="sidebar-module__heading">${s.latestUpdates}</h3>
          ${
            latest.length
              ? `<div class="updates-timeline">
                  ${latest
                    .map(
                      (u) => `
                    <div class="update-entry">
                      <span class="update-entry__time">${shared.escapeHtml(shared.formatRelativeTime(u.publishedAt))}</span>
                      <a href="${articleUrl(u.id)}" class="update-entry__text">${shared.escapeHtml(u.title)}</a>
                    </div>`
                    )
                    .join("")}
                </div>`
              : `<p style="font-size: 0.8rem; color: var(--ink-muted);">Latest breaking dispatches will appear here once imported.</p>`
          }
        </section>

        <section class="sidebar-module">
          <h3 class="sidebar-module__heading">${s.deskInfoHeading}</h3>
          <div class="opinion-box">
            <div class="opinion-item" style="padding-top: 0; border-top: 0;">
              <div class="opinion-item__avatar" aria-hidden="true">RS</div>
              <div>
                <div class="opinion-item__title">${shared.escapeHtml(site.nameHindi)}</div>
                <div class="opinion-item__author">Editor: ${shared.escapeHtml(site.editor)}</div>
              </div>
            </div>
            <p style="font-size: 0.8rem; color: var(--ink-secondary); margin-top: 10px;">
              ${shared.escapeHtml(site.tagline)} · ${shared.escapeHtml(site.description)}
            </p>
            <p style="font-size: 0.75rem; color: var(--ink-muted); margin-top: 6px;">
              ${shared.escapeHtml(site.followers)} Followers · ${shared.escapeHtml(site.posts)} Posts · Promotions: ${shared.escapeHtml(site.promotions)}
            </p>
            <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
              <a href="${shared.escapeHtml(site.instagram)}" target="_blank" rel="noopener noreferrer" class="btn-rect btn-rect--sm">INSTAGRAM</a>
              <a href="/about.html" class="btn-rect btn-rect--sm">ABOUT</a>
            </div>
          </div>
        </section>
      </aside>
    `;
  }

  function renderReelsSection() {
    const s = strings();
    const reels = shared.state.news.filter((item) => Boolean(item.videoUrl)).slice(0, 4);

    return `
      <section class="section-band" id="reels-section">
        <div class="section-band__header">
          <h2 class="section-band__title">${s.reelsHeading}</h2>
          <a href="#reels" data-jump-section="reels" class="section-band__more">${s.viewAll} →</a>
        </div>
        ${
          reels.length
            ? `<div class="reels-grid">
                ${reels
                  .map(
                    (r) => `
                  <article class="reel-card">
                    <div class="reel-card__media">
                      <span class="reel-card__tag">REEL</span>
                      <video class="reel-card__video" src="${shared.escapeHtml(r.videoUrl)}" poster="${shared.escapeHtml(r.image || "")}" controls preload="metadata"></video>
                    </div>
                    <span class="kicker">${shared.escapeHtml(r.category || "निमाड़")}</span>
                    <a href="${articleUrl(r.id)}" class="headline-link">
                      <h3 class="story-headline band-story__title--sm">${shared.escapeHtml(r.title)}</h3>
                    </a>
                    <div class="byline">
                      <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(r.publishedAt))}</span>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>`
            : renderEmptyState(
                "No video reels imported yet",
                "Import Instagram reels via /scripts/import-instagram.js or add a post with a videoUrl from /admin."
              )
        }
      </section>
    `;
  }

  function renderCategoryBands() {
    const s = strings();
    const categories = ["निमाड़", "क्राइम", "राजनीति", "खेल", "व्यापार"];

    return categories
      .map((cat) => {
        const items = shared.state.news.filter((n) => (n.category || "निमाड़") === cat);
        return `
          <section class="section-band">
            <div class="section-band__header">
              <h2 class="section-band__title">${shared.escapeHtml(cat)}</h2>
              <a href="#${encodeURIComponent(cat)}" data-jump-section="${shared.escapeHtml(cat)}" class="section-band__more">${s.viewAll} →</a>
            </div>
            ${
              items.length
                ? `<div class="band-editorial-split">
                    ${items
                      .slice(0, 3)
                      .map(
                        (item) => `
                      <div class="band-editorial-split__col">
                        ${
                          item.image
                            ? `<figure class="story-figure">
                                <a href="${articleUrl(item.id)}">
                                  <img class="story-figure__img" src="${shared.escapeHtml(item.image)}" alt="${shared.escapeHtml(item.title)}" loading="lazy" />
                                </a>
                              </figure>`
                            : ""
                        }
                        <span class="kicker">${shared.escapeHtml(item.category || cat)}</span>
                        <a href="${articleUrl(item.id)}" class="headline-link">
                          <h3 class="story-headline band-story__title--md">${shared.escapeHtml(item.title)}</h3>
                        </a>
                        <p class="band-story__summary">${shared.escapeHtml(item.summary)}</p>
                        <div class="byline">
                          <span class="byline__author">${shared.escapeHtml(item.author)}</span>
                          <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(item.publishedAt))}</span>
                        </div>
                      </div>`
                      )
                      .join("")}
                  </div>`
                : renderEmptyState(
                    `No stories in ${cat} yet`,
                    `Stories tagged "${cat}" from /data/news.json will appear in this section automatically.`
                  )
            }
          </section>
        `;
      })
      .join("");
  }

  function renderFrontPage() {
    const all = shared.state.news;
    document.title = `${shared.state.site.name} (${shared.state.site.nameHindi}) — ${shared.state.site.tagline}`;

    if (!all.length) {
      mainEl.innerHTML = `
        <section class="front-grid" aria-label="Top Stories">
          <div class="front-grid__lead">
            ${renderEmptyState(
              `${shared.state.site.nameHindi} — Ready for Real News`,
              "No articles are currently stored in /data/news.json. Import your Instagram posts using /scripts/import-instagram.js (Download Your Information JSON or Graph API) or publish directly from /admin."
            )}
          </div>
          <div class="front-grid__secondary">
            <div class="empty-state">
              <h3 class="empty-state__title" style="font-size: 1.05rem;">Secondary Dispatches</h3>
              <p class="empty-state__desc">The next four most recent stories from /data/news.json will appear here automatically sorted by publishedAt.</p>
            </div>
          </div>
          ${renderSidebar()}
        </section>
        ${renderReelsSection()}
      `;
      bindJumpLinks();
      return;
    }

    const lead = all[0];
    const secondary = all.slice(1, 5);

    mainEl.innerHTML = `
      <section class="front-grid" aria-label="Top Stories">
        <div class="front-grid__lead">
          ${renderLeadStory(lead)}
        </div>
        <div class="front-grid__secondary">
          ${
            secondary.length
              ? secondary.map((item, idx) => renderSecondaryItem(item, idx)).join("")
              : `<div class="empty-state">
                  <h3 class="empty-state__title" style="font-size: 1.05rem;">Secondary Column</h3>
                  <p class="empty-state__desc">Add more dispatches in /admin or run the Instagram importer to populate this column.</p>
                </div>`
          }
        </div>
        ${renderSidebar()}
      </section>
      ${renderReelsSection()}
      ${renderCategoryBands()}
    `;

    bindJumpLinks();
  }

  function renderSectionFront(sectionId) {
    let items = [];
    if (sectionId === "reels") {
      items = shared.state.news.filter((a) => Boolean(a.videoUrl));
    } else {
      items = shared.state.news.filter(
        (a) => (a.category || "").toLowerCase() === sectionId.toLowerCase()
      );
    }

    document.title = `${sectionId} — ${shared.state.site.name}`;

    if (!items.length) {
      mainEl.innerHTML = `
        <div class="section-band__header" style="margin-bottom: 22px;">
          <h2 class="section-band__title" style="font-size: 1.05rem;">${shared.escapeHtml(sectionId.toUpperCase())}</h2>
          <button type="button" class="btn-rect btn-rect--sm" id="back-front-btn">← FRONT PAGE</button>
        </div>
        ${renderEmptyState(
          `No items in ${sectionId}`,
          `There are currently no published items in "${sectionId}" inside /data/news.json.`
        )}
      `;
      document.getElementById("back-front-btn").addEventListener("click", () => selectSection("home"));
      return;
    }

    const [lead, ...rest] = items;
    mainEl.innerHTML = `
      <div class="section-band__header" style="margin-bottom: 22px;">
        <h2 class="section-band__title" style="font-size: 1.05rem;">${shared.escapeHtml(sectionId.toUpperCase())} DESK</h2>
        <button type="button" class="btn-rect btn-rect--sm" id="back-front-btn">← FRONT PAGE</button>
      </div>
      <div class="section-front-grid">
        <div class="section-front-grid__main">
          ${renderLeadStory(lead)}
          ${
            rest.length
              ? `<div class="section-front-list">
                  ${rest
                    .map(
                      (item) => `
                    <article>
                      ${
                        item.image
                          ? `<figure class="story-figure">
                              <a href="${articleUrl(item.id)}">
                                <img class="story-figure__img" src="${shared.escapeHtml(item.image)}" alt="${shared.escapeHtml(item.title)}" loading="lazy" />
                              </a>
                            </figure>`
                          : ""
                      }
                      <span class="kicker">${shared.escapeHtml(item.category || sectionId)}</span>
                      <a href="${articleUrl(item.id)}" class="headline-link">
                        <h3 class="story-headline band-story__title--md">${shared.escapeHtml(item.title)}</h3>
                      </a>
                      <p class="band-story__summary">${shared.escapeHtml(item.summary)}</p>
                      <div class="byline">
                        <span class="byline__author">${shared.escapeHtml(item.author)}</span>
                        <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(item.publishedAt))}</span>
                      </div>
                    </article>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
        <div class="section-front-grid__rail">
          ${renderSidebar().replace('<aside class="front-grid__sidebar" aria-label="Highlights and Desk Info">', '<aside aria-label="Section Sidebar">')}
        </div>
      </div>
    `;

    document.getElementById("back-front-btn").addEventListener("click", () => selectSection("home"));
  }

  function renderSearchResults(query) {
    const q = query.toLowerCase();
    const matches = shared.state.news.filter((a) => {
      const hay = `${a.title} ${a.summary} ${a.body} ${a.category} ${a.author}`.toLowerCase();
      return hay.includes(q);
    });

    mainEl.innerHTML = `
      <div class="search-results-banner">
        <span>Search archive for <strong>"${shared.escapeHtml(query)}"</strong> — ${matches.length} ${matches.length === 1 ? "item" : "items"} found</span>
        <button type="button" class="btn-rect btn-rect--sm" id="clear-search-btn">CLEAR SEARCH</button>
      </div>
      ${
        matches.length
          ? `<div class="search-results-grid">
              ${matches
                .map(
                  (item) => `
                <article class="band-story" style="border-bottom: 1px solid var(--rule-hairline); padding-bottom: 16px;">
                  ${
                    item.image
                      ? `<figure class="story-figure">
                          <a href="${articleUrl(item.id)}">
                            <img class="story-figure__img" src="${shared.escapeHtml(item.image)}" alt="${shared.escapeHtml(item.title)}" loading="lazy" />
                          </a>
                        </figure>`
                      : ""
                  }
                  <span class="kicker">${shared.escapeHtml(item.category || "निमाड़")}</span>
                  <a href="${articleUrl(item.id)}" class="headline-link">
                    <h3 class="story-headline band-story__title--md">${shared.escapeHtml(item.title)}</h3>
                  </a>
                  <p class="band-story__summary">${shared.escapeHtml(item.summary)}</p>
                  <div class="byline">
                    <span class="byline__author">${shared.escapeHtml(item.author)}</span>
                    <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(item.publishedAt))}</span>
                  </div>
                </article>`
                )
                .join("")}
            </div>`
          : renderEmptyState(
              "No matching news items",
              `No stories in /data/news.json matched "${query}".`
            )
      }
    `;

    document.getElementById("clear-search-btn").addEventListener("click", () => {
      const input = document.getElementById("search-input");
      if (input) input.value = "";
      selectSection("home");
    });
  }

  function bindJumpLinks() {
    mainEl.querySelectorAll("[data-jump-section]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        selectSection(el.dataset.jumpSection);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function selectSection(sectionId) {
    const target = sectionId || "home";
    shared.renderNav(target);
    if (target === "home") {
      history.replaceState(null, "", "/index.html");
      renderFrontPage();
    } else {
      history.replaceState(null, "", `#${encodeURIComponent(target)}`);
      renderSectionFront(target);
    }
  }

  shared.state.onSectionSelect = selectSection;
  shared.state.onSearch = (query) => {
    if (!query) {
      selectSection("home");
    } else {
      renderSearchResults(query);
    }
  };
  shared.state.onLangChange = () => {
    const searchInput = document.getElementById("search-input");
    if (searchInput && searchInput.value.trim()) {
      renderSearchResults(searchInput.value.trim());
    } else if (shared.state.activeSection === "home") {
      renderFrontPage();
    } else {
      renderSectionFront(shared.state.activeSection);
    }
  };

  (async function boot() {
    await shared.initControls();

    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialHash = decodeURIComponent(window.location.hash.replace("#", "").trim());

    if (initialQuery) {
      const searchBox = document.getElementById("search-box");
      const searchInput = document.getElementById("search-input");
      if (searchBox && searchInput) {
        searchBox.classList.add("is-open");
        searchInput.value = initialQuery;
      }
      renderSearchResults(initialQuery);
    } else if (initialHash) {
      selectSection(initialHash);
    } else {
      selectSection("home");
    }
  })();
})();
