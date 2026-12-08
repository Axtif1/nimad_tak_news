/* ==========================================================================
   About Page — Reads brand profile strictly from /config/site.json
   ========================================================================== */

(function () {
  const shared = window.DISPATCH_SHARED;
  const mainEl = document.getElementById("about-main");
  if (!mainEl) return;

  function renderAbout() {
    const s = shared.state.site;
    document.title = `About — ${s.name} (${s.nameHindi})`;
    shared.renderNav("about");

    mainEl.innerHTML = `
      <div class="article-container">
        <nav class="article-breadcrumb" aria-label="Breadcrumb">
          <a href="/index.html">FRONT PAGE</a>
          <span aria-hidden="true">/</span>
          <span class="article-breadcrumb__category">ABOUT</span>
        </nav>

        <header class="article-header">
          <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 16px; flex-wrap: wrap;">
            <img src="/public/logo.png" alt="${shared.escapeHtml(s.name)} logo" style="height: 68px; width: auto; max-width: 210px; object-fit: contain; background: transparent;" />
            <div>
              <span class="kicker">${shared.escapeHtml(s.tagline)}</span>
              <h1 class="article-headline" style="margin-bottom: 4px;">About Our Desk</h1>
              <p style="font-size: 0.9rem; color: var(--ink-muted);">Editor: ${shared.escapeHtml(s.editor)} · ${shared.escapeHtml(s.handle)}</p>
            </div>
          </div>
          <p class="article-deck">${shared.escapeHtml(s.description)} — Independent regional journalism serving the Nimar belt.</p>
        </header>

        <aside class="article-factbox" aria-label="Publication Details">
          <h2 class="article-factbox__title">PUBLICATION &amp; EDITORIAL PROFILE</h2>
          <ul class="article-factbox__list">
            <li><strong>Publication:</strong> ${shared.escapeHtml(s.name)} (${shared.escapeHtml(s.nameHindi)})</li>
            <li><strong>Editor:</strong> ${shared.escapeHtml(s.editor)}</li>
            <li><strong>Official Handle:</strong> <a href="${shared.escapeHtml(s.instagram)}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline;">${shared.escapeHtml(s.handle)}</a></li>
            <li><strong>Community Reach:</strong> ${shared.escapeHtml(s.followers)} Followers · ${shared.escapeHtml(s.posts)} Posts</li>
            <li><strong>Editorial Charter:</strong> ${shared.escapeHtml(s.tagline)} — ${shared.escapeHtml(s.description)}</li>
            <li><strong>Promotions &amp; Enquiries:</strong> ${shared.escapeHtml(s.promotions)} (<a href="${shared.escapeHtml(s.instagram)}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline;">${shared.escapeHtml(s.instagram)}</a>)</li>
          </ul>
        </aside>

        <div class="article-prose">
          <p><span class="article-dateline">NIMAR DESK —</span>${shared.escapeHtml(s.name)} (${shared.escapeHtml(s.nameHindi)}) delivers local ground reporting, civic updates, crime alerts, mandi and business news, politics, and sports coverage across Khargone, Sendhwa, Barwani, Khandwa, and Burhanpur.</p>
          <p>Edited by ${shared.escapeHtml(s.editor)}, every dispatch on this portal is sourced directly from verified newsroom entries or official Instagram posts published on ${shared.escapeHtml(s.handle)}.</p>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 10px; flex-wrap: wrap;">
          <a href="${shared.escapeHtml(s.instagram)}" target="_blank" rel="noopener noreferrer" class="btn-rect btn-rect--solid">FOLLOW ${shared.escapeHtml(s.handle)}</a>
          <a href="/index.html" class="btn-rect">READ LATEST NEWS</a>
          <a href="/admin" class="btn-rect">EDITORIAL ADMIN</a>
        </div>
      </div>
    `;
  }

  (async function boot() {
    shared.state.onLangChange = renderAbout;
    await shared.initControls();
    renderAbout();
  })();
})();
