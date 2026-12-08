/* ==========================================================================
   Article Page — Reads strictly from /data/news.json & /config/site.json
   ========================================================================== */

(function () {
  const shared = window.DISPATCH_SHARED;
  const mainEl = document.getElementById("article-main");
  if (!mainEl) return;

  function getArticleId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id") || "";
  }

  function renderBodyParagraphs(bodyText) {
    const lines = String(bodyText || "")
      .split(/\n{2,}|\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (!lines.length) return "<p>No additional text body provided for this post.</p>";
    return lines.map((line) => `<p>${shared.escapeHtml(line)}</p>`).join("");
  }

  function renderArticle() {
    const site = shared.state.site;
    const all = shared.state.news;
    const strings = shared.UI_STRINGS[shared.state.lang] || shared.UI_STRINGS.en;
    const articleId = getArticleId();

    const article = articleId
      ? all.find((a) => String(a.id) === String(articleId))
      : all[0];

    if (!article) {
      document.title = `Not Found — ${site.name}`;
      shared.renderNav("home");
      mainEl.innerHTML = `
        <div class="article-container">
          <div class="empty-state">
            <h1 class="empty-state__title">Article not found</h1>
            <p class="empty-state__desc">
              No dispatch with ID "${shared.escapeHtml(articleId)}" exists in /data/news.json.
            </p>
            <div class="empty-state__actions">
              <a href="/index.html" class="btn-rect btn-rect--solid">RETURN TO FRONT PAGE</a>
              <a href="/admin" class="btn-rect">OPEN ADMIN DESK</a>
            </div>
          </div>
        </div>
      `;
      return;
    }

    document.title = `${article.title} — ${site.name}`;
    shared.renderNav(article.category || "निमाड़");

    const fontScale = localStorage.getItem("nimad_font_scale") || "normal";
    const relatedStories = all.filter((a) => a.id !== article.id).slice(0, 3);
    const sourceUrl = article.instagramUrl || site.instagram;

    mainEl.innerHTML = `
      <div class="article-container">
        <nav class="article-breadcrumb" aria-label="Breadcrumb">
          <a href="/index.html">FRONT PAGE</a>
          <span aria-hidden="true">/</span>
          <a href="/index.html#${encodeURIComponent(article.category || "निमाड़")}" class="article-breadcrumb__category">
            ${shared.escapeHtml(article.category || "निमाड़")}
          </a>
        </nav>

        <header class="article-header">
          <h1 class="article-headline">${shared.escapeHtml(article.title)}</h1>
          <p class="article-deck">${shared.escapeHtml(article.summary)}</p>

          <div class="article-meta-bar">
            <div class="article-byline-block">
              <div class="article-author-square" aria-hidden="true">RS</div>
              <div>
                <div class="article-byline-name">${shared.escapeHtml(article.author || `${site.editor} | Nimad Tak Desk`)}</div>
                <div class="article-byline-role">${shared.escapeHtml(site.name)} (${shared.escapeHtml(site.handle)})</div>
                <div class="article-publish-meta">
                  ${strings.publishedLabel}: ${shared.escapeHtml(shared.formatPublishedDate(article.publishedAt))}
                </div>
              </div>
            </div>

            <div class="article-tools" aria-label="Article reading controls">
              <button type="button" class="btn-rect btn-rect--sm" id="font-dec-btn" title="Decrease text size">A-</button>
              <button type="button" class="btn-rect btn-rect--sm" id="font-inc-btn" title="Increase text size">A+</button>
              <button type="button" class="btn-rect btn-rect--sm" id="copy-link-btn">SHARE</button>
              <button type="button" class="btn-rect btn-rect--sm" id="print-article-btn">PRINT</button>
            </div>
          </div>

          <a href="${shared.escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer" class="source-link">
            Source: Instagram ${shared.escapeHtml(site.handle)} ↗
          </a>
        </header>

        ${
          article.videoUrl
            ? `<figure class="article-hero-figure">
                <video src="${shared.escapeHtml(article.videoUrl)}" poster="${shared.escapeHtml(article.image || "")}" controls style="width: 100%; border: 1px solid var(--rule-hairline);"></video>
                <figcaption>
                  ${shared.escapeHtml(article.summary)}
                  <span class="story-figure__credit">VIDEO: ${shared.escapeHtml(site.handle)}</span>
                </figcaption>
              </figure>`
            : article.image
            ? `<figure class="article-hero-figure">
                <img src="${shared.escapeHtml(article.image)}" alt="${shared.escapeHtml(article.title)}" />
                <figcaption>
                  ${shared.escapeHtml(article.summary)}
                  <span class="story-figure__credit">SOURCE: ${shared.escapeHtml(site.handle)}</span>
                </figcaption>
              </figure>`
            : ""
        }

        <div class="article-prose ${
          fontScale === "large"
            ? "is-large-text"
            : fontScale === "small"
            ? "is-small-text"
            : ""
        }" id="article-prose">
          ${renderBodyParagraphs(article.body)}
        </div>

        <footer class="article-footer-meta">
          <div class="article-correction-note">
            <strong>Source:</strong>
            <a href="${shared.escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline;">
              Instagram ${shared.escapeHtml(site.handle)}
            </a>
            — Published by ${shared.escapeHtml(site.name)} (${shared.escapeHtml(site.tagline)}).
          </div>
        </footer>
      </div>

      <section class="related-stories" aria-label="${strings.relatedStories}">
        <h2 class="related-stories__heading">${strings.relatedStories}</h2>
        ${
          relatedStories.length
            ? `<div class="related-stories__grid">
                ${relatedStories
                  .map(
                    (rel) => `
                  <article class="related-card">
                    ${
                      rel.image
                        ? `<a href="/article.html?id=${encodeURIComponent(rel.id)}">
                            <img class="related-card__img" src="${shared.escapeHtml(rel.image)}" alt="${shared.escapeHtml(rel.title)}" loading="lazy" />
                          </a>`
                        : ""
                    }
                    <span class="kicker">${shared.escapeHtml(rel.category || "निमाड़")}</span>
                    <a href="/article.html?id=${encodeURIComponent(rel.id)}" class="headline-link">
                      <h3 class="story-headline related-card__title">${shared.escapeHtml(rel.title)}</h3>
                    </a>
                    <div class="byline">
                      <span class="byline__author">${shared.escapeHtml(rel.author)}</span>
                      <span class="byline__time">${shared.escapeHtml(shared.formatRelativeTime(rel.publishedAt))}</span>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>`
            : `<p style="font-size: 0.85rem; color: var(--ink-muted);">No additional stories available yet.</p>`
        }
      </section>
    `;

    const proseEl = document.getElementById("article-prose");
    document.getElementById("font-inc-btn").addEventListener("click", () => {
      proseEl.classList.remove("is-small-text");
      proseEl.classList.add("is-large-text");
      localStorage.setItem("nimad_font_scale", "large");
      shared.showNotice("Reader text size increased.");
    });

    document.getElementById("font-dec-btn").addEventListener("click", () => {
      proseEl.classList.remove("is-large-text");
      proseEl.classList.add("is-small-text");
      localStorage.setItem("nimad_font_scale", "small");
      shared.showNotice("Reader text size decreased.");
    });

    document.getElementById("copy-link-btn").addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      shared.showNotice("Article link copied to clipboard.");
    });

    document.getElementById("print-article-btn").addEventListener("click", () => {
      window.print();
    });
  }

  (async function boot() {
    shared.state.onLangChange = renderArticle;
    await shared.initControls();
    renderArticle();
  })();
})();
