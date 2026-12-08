/* ==========================================================================
   Editorial Admin Panel — Publish, Edit, Delete, Bulk Import & Brand Settings
   ========================================================================== */

(function () {
  const shared = window.DISPATCH_SHARED;
  const mainEl = document.getElementById("admin-main");
  if (!mainEl) return;

  const CATEGORIES = ["निमाड़", "क्राइम", "राजनीति", "खेल", "व्यापार", "शिक्षा", "मौसम", "अन्य"];
  let items = [];
  let activeTab = "publish";
  let storageMode = "local";
  let filterQuery = "";
  let filterCat = "all";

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

  function toLocalInputValue(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function renderLogin(errorMsg = "") {
    mainEl.innerHTML = `
      <div class="admin-login-box">
        <span class="kicker">PROTECTED NEWSROOM</span>
        <h2 style="font-family: var(--font-display); font-size: 1.65rem; font-weight: 800; margin-bottom: 6px;">
          Nimad Tak Admin Panel
        </h2>
        <p style="font-size: 0.82rem; color: var(--ink-muted); margin-bottom: 18px;">
          Enter your <code>ADMIN_PASSWORD</code> configured in <code>.env</code> (or Vercel Environment Variables) to manage news &amp; brand settings.
        </p>
        <form id="admin-login-form">
          <div class="form-field">
            <label class="form-label" for="admin-password">Admin Password</label>
            <input type="password" id="admin-password" class="form-input" placeholder="Enter password" required autofocus />
          </div>
          <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 38px;">
            UNLOCK ADMIN PANEL
          </button>
          <div class="form-feedback ${errorMsg ? "is-visible" : ""}" id="admin-login-error">
            ${shared.escapeHtml(errorMsg)}
          </div>
        </form>
      </div>
    `;

    document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = document.getElementById("admin-password").value;
      const errBox = document.getElementById("admin-login-error");
      try {
        await api("/api/admin/login", {
          method: "POST",
          body: JSON.stringify({ password: pw })
        });
        await loadDashboard();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.add("is-visible");
      }
    });
  }

  function renderPublishTab() {
    const s = shared.state.site;
    const defaultAuthor = `${s.editor} | Nimad Tak Desk`;
    return `
      <section class="admin-panel">
        <h3 class="admin-panel__heading">
          <span id="form-mode-title">PUBLISH / EDIT ARTICLE</span>
          <button type="button" id="form-reset-btn" class="btn-rect btn-rect--sm">NEW</button>
        </h3>
        <form id="article-form">
          <input type="hidden" id="f-id" value="" />

          <div class="form-field">
            <label class="form-label" for="f-ig-url">Instagram Post URL</label>
            <input type="url" id="f-ig-url" class="form-input" placeholder="https://www.instagram.com/p/..." value="${shared.escapeHtml(s.instagram)}" />
          </div>

          <div class="form-field">
            <label class="form-label" for="f-title">Headline (Hindi / English)</label>
            <input type="text" id="f-title" class="form-input" placeholder="बड़वानी व सेंधवा की ताज़ा ख़बर..." required />
          </div>

          <div class="form-field">
            <label class="form-label" for="f-summary">Summary (1–2 lines)</label>
            <textarea id="f-summary" class="admin-textarea" style="min-height: 70px;" placeholder="संक्षिप्त सारांश लिखें..."></textarea>
          </div>

          <div class="form-field">
            <label class="form-label" for="f-body">Full Caption / Body Text</label>
            <textarea id="f-body" class="admin-textarea" placeholder="पूरी खबर या इंस्टाग्राम कैप्शन यहाँ पेस्ट करें..."></textarea>
          </div>

          <div class="admin-row-2">
            <div class="form-field">
              <label class="form-label" for="f-category">Category</label>
              <select id="f-category" class="admin-select">
                ${CATEGORIES.map((c) => `<option value="${shared.escapeHtml(c)}">${shared.escapeHtml(c)}</option>`).join("")}
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="f-date">Published Date</label>
              <input type="datetime-local" id="f-date" class="form-input" value="${toLocalInputValue()}" />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="f-author">Author</label>
            <input type="text" id="f-author" class="form-input" value="${shared.escapeHtml(defaultAuthor)}" />
          </div>

          <div class="form-field">
            <label class="form-label" for="f-image">Image Path / URL (or upload below)</label>
            <input type="text" id="f-image" class="form-input" placeholder="/public/news/photo.jpg" />
            <img id="f-image-preview" class="admin-preview" alt="Selected article preview" />
          </div>

          <div class="form-field">
            <label class="form-label" for="f-image-file">Upload Image to /public/news/</label>
            <div class="admin-upload-row">
              <input type="file" id="f-image-file" accept="image/*" style="font-size: 0.78rem; width: 100%;" />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="f-video">Video / Reel URL (optional)</label>
            <input type="text" id="f-video" class="form-input" placeholder="/public/news/reel.mp4 or https://..." />
          </div>

          <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 38px;">
            SAVE ARTICLE
          </button>
        </form>
      </section>
    `;
  }

  function renderBulkTab() {
    return `
      <section class="admin-panel">
        <h3 class="admin-panel__heading">BULK IMPORT CAPTIONS (SEPARATED BY ---)</h3>
        <form id="bulk-form">
          <div class="form-field">
            <label class="form-label" for="bulk-textarea">
              Paste multiple Instagram captions separated by <code>---</code>
            </label>
            <textarea id="bulk-textarea" class="admin-textarea" style="min-height: 260px;" placeholder="निमाड़ में बारिश से फसलों को राहत&#10;पूरी खबर का विवरण यहाँ...&#10;---&#10;URL: https://www.instagram.com/p/EXAMPLE/&#10;बड़वानी पुलिस की बड़ी कार्रवाई..."></textarea>
          </div>
          <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 38px;">
            IMPORT ALL BLOCKS
          </button>
        </form>
      </section>
    `;
  }

  function renderSettingsTab() {
    const s = shared.state.site;
    return `
      <section class="admin-panel">
        <h3 class="admin-panel__heading">SITE &amp; BRAND SETTINGS (/CONFIG/SITE.JSON)</h3>
        <form id="site-settings-form">
          <div class="admin-row-2">
            <div class="form-field">
              <label class="form-label" for="s-name">Site Name (English)</label>
              <input type="text" id="s-name" class="form-input" value="${shared.escapeHtml(s.name)}" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="s-name-hi">Site Name (Hindi)</label>
              <input type="text" id="s-name-hi" class="form-input" value="${shared.escapeHtml(s.nameHindi)}" required />
            </div>
          </div>

          <div class="admin-row-2">
            <div class="form-field">
              <label class="form-label" for="s-editor">Editor</label>
              <input type="text" id="s-editor" class="form-input" value="${shared.escapeHtml(s.editor)}" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="s-handle">Instagram Handle</label>
              <input type="text" id="s-handle" class="form-input" value="${shared.escapeHtml(s.handle)}" required />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="s-tagline">Tagline</label>
            <input type="text" id="s-tagline" class="form-input" value="${shared.escapeHtml(s.tagline)}" />
          </div>

          <div class="form-field">
            <label class="form-label" for="s-description">Description</label>
            <input type="text" id="s-description" class="form-input" value="${shared.escapeHtml(s.description)}" />
          </div>

          <div class="admin-row-2">
            <div class="form-field">
              <label class="form-label" for="s-followers">Followers Count</label>
              <input type="text" id="s-followers" class="form-input" value="${shared.escapeHtml(s.followers)}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="s-posts">Posts Count</label>
              <input type="text" id="s-posts" class="form-input" value="${shared.escapeHtml(s.posts)}" />
            </div>
          </div>

          <div class="admin-row-2">
            <div class="form-field">
              <label class="form-label" for="s-instagram">Instagram URL</label>
              <input type="url" id="s-instagram" class="form-input" value="${shared.escapeHtml(s.instagram)}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="s-promotions">Promotions Contact</label>
              <input type="text" id="s-promotions" class="form-input" value="${shared.escapeHtml(s.promotions)}" />
            </div>
          </div>

          <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 38px;">
            SAVE SITE SETTINGS
          </button>
        </form>
      </section>
    `;
  }

  function filteredItems() {
    const q = filterQuery.toLowerCase().trim();
    return items.filter((item) => {
      const catOk = filterCat === "all" || (item.category || "निमाड़") === filterCat;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.summary} ${item.category} ${item.author}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderItemsListHtml() {
    const list = filteredItems();
    if (!list.length) {
      return `
        <div class="empty-state">
          <h4 class="empty-state__title" style="font-size: 1.05rem;">No matching articles</h4>
          <p class="empty-state__desc" style="margin-bottom: 0;">Publish a new story, clear the filter, or use Bulk Import.</p>
        </div>
      `;
    }

    return list
      .map(
        (item) => `
      <div class="admin-item ${item.image ? "" : "admin-item--no-thumb"}">
        ${
          item.image
            ? `<img class="admin-item__thumb" src="${shared.escapeHtml(item.image)}" alt="" loading="lazy" />`
            : ""
        }
        <div>
          <span class="kicker">${shared.escapeHtml(item.category || "निमाड़")}</span>
          <div class="admin-item__title">${shared.escapeHtml(item.title)}</div>
          <div class="admin-item__meta">
            ${shared.escapeHtml(item.author)} • ${shared.escapeHtml(shared.formatPublishedDate(item.publishedAt))}
          </div>
        </div>
        <div class="admin-item__actions">
          <a href="/article.html?id=${encodeURIComponent(item.id)}" target="_blank" class="btn-rect btn-rect--sm">VIEW</a>
          <button type="button" class="btn-rect btn-rect--sm" data-edit-id="${shared.escapeHtml(item.id)}">EDIT</button>
          <button type="button" class="btn-rect btn-rect--sm btn-rect--accent" data-delete-id="${shared.escapeHtml(item.id)}">DEL</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  function renderDashboard() {
    const s = shared.state.site;
    const reelsCount = items.filter((i) => Boolean(i.videoUrl)).length;
    const uniqueCats = new Set(items.map((i) => i.category || "निमाड़")).size;
    const modeLabel =
      storageMode === "github"
        ? "STORAGE: VERCEL + GITHUB SYNC"
        : storageMode === "vercel-readonly"
        ? "STORAGE: VERCEL READ-ONLY (ADD GITHUB_TOKEN TO SAVE)"
        : "STORAGE: LOCAL JSON FILE";

    mainEl.innerHTML = `
      <div class="admin-header">
        <div>
          <span class="kicker">${shared.escapeHtml(s.name)} • ${shared.escapeHtml(s.handle)}</span>
          <h2 class="admin-title">Editorial Admin Panel</h2>
          <p class="admin-subtitle">Manage dispatches, media uploads, bulk Instagram captions, and brand config.</p>
          <span class="admin-status-badge">${modeLabel}</span>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="/index.html" class="btn-rect">VIEW FRONT PAGE</a>
          <button type="button" id="admin-logout-btn" class="btn-rect btn-rect--accent">SIGN OUT</button>
        </div>
      </div>

      <div class="admin-stats">
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Published Articles</div>
          <div class="admin-stat-card__value">${items.length}</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Video Reels</div>
          <div class="admin-stat-card__value">${reelsCount}</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Active Categories</div>
          <div class="admin-stat-card__value">${uniqueCats}</div>
        </div>
        <div class="admin-stat-card">
          <div class="admin-stat-card__label">Instagram Reach</div>
          <div class="admin-stat-card__value">${shared.escapeHtml(s.followers)}</div>
        </div>
      </div>

      <div class="admin-tabs" role="tablist">
        <button type="button" class="admin-tab-btn ${activeTab === "publish" ? "is-active" : ""}" data-tab="publish">Publish / Edit</button>
        <button type="button" class="admin-tab-btn ${activeTab === "bulk" ? "is-active" : ""}" data-tab="bulk">Bulk Import</button>
        <button type="button" class="admin-tab-btn ${activeTab === "settings" ? "is-active" : ""}" data-tab="settings">Site Settings</button>
      </div>

      <div class="admin-grid">
        <div>
          ${
            activeTab === "publish"
              ? renderPublishTab()
              : activeTab === "bulk"
              ? renderBulkTab()
              : renderSettingsTab()
          }
        </div>

        <section class="admin-panel">
          <h3 class="admin-panel__heading">
            <span>PUBLISHED ARTICLES (<span id="admin-visible-count">${filteredItems().length}</span> / ${items.length})</span>
          </h3>
          <div class="admin-filter-bar">
            <input type="search" id="admin-filter-search" class="form-input" placeholder="Filter by headline, summary, author..." value="${shared.escapeHtml(filterQuery)}" />
            <select id="admin-filter-cat" class="admin-select">
              <option value="all">All Categories</option>
              ${CATEGORIES.map(
                (c) =>
                  `<option value="${shared.escapeHtml(c)}" ${filterCat === c ? "selected" : ""}>${shared.escapeHtml(c)}</option>`
              ).join("")}
            </select>
          </div>
          <div id="admin-items-list">
            ${renderItemsListHtml()}
          </div>
        </section>
      </div>
    `;

    bindDashboardEvents();
  }

  function updateImagePreview(url) {
    const img = document.getElementById("f-image-preview");
    if (!img) return;
    if (url) {
      img.src = url;
      img.classList.add("is-visible");
    } else {
      img.removeAttribute("src");
      img.classList.remove("is-visible");
    }
  }

  function resetForm() {
    const s = shared.state.site;
    const modeTitle = document.getElementById("form-mode-title");
    if (!modeTitle) return;
    modeTitle.textContent = "PUBLISH / EDIT ARTICLE";
    document.getElementById("f-id").value = "";
    document.getElementById("f-ig-url").value = s.instagram;
    document.getElementById("f-title").value = "";
    document.getElementById("f-summary").value = "";
    document.getElementById("f-body").value = "";
    document.getElementById("f-category").value = "निमाड़";
    document.getElementById("f-date").value = toLocalInputValue();
    document.getElementById("f-author").value = `${s.editor} | Nimad Tak Desk`;
    document.getElementById("f-image").value = "";
    document.getElementById("f-video").value = "";
    updateImagePreview("");
  }

  function bindListActions() {
    mainEl.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = items.find((i) => String(i.id) === btn.dataset.editId);
        if (!item) return;
        if (activeTab !== "publish") {
          activeTab = "publish";
          renderDashboard();
        }
        document.getElementById("form-mode-title").textContent = `EDITING: ${item.id}`;
        document.getElementById("f-id").value = item.id;
        document.getElementById("f-ig-url").value = item.instagramUrl || "";
        document.getElementById("f-title").value = item.title || "";
        document.getElementById("f-summary").value = item.summary || "";
        document.getElementById("f-body").value = item.body || "";
        document.getElementById("f-category").value = CATEGORIES.includes(item.category) ? item.category : "निमाड़";
        document.getElementById("f-date").value = toLocalInputValue(item.publishedAt);
        document.getElementById("f-author").value = item.author || "";
        document.getElementById("f-image").value = item.image || "";
        document.getElementById("f-video").value = item.videoUrl || "";
        updateImagePreview(item.image || "");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    mainEl.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.deleteId;
        try {
          await api(`/api/admin/news/${encodeURIComponent(id)}`, { method: "DELETE" });
          shared.showNotice(`Deleted ${id}.`);
          await loadDashboard();
        } catch (err) {
          shared.showNotice(err.message);
        }
      });
    });
  }

  function bindDashboardEvents() {
    document.getElementById("admin-logout-btn").addEventListener("click", async () => {
      await api("/api/admin/logout", { method: "POST" });
      renderLogin();
    });

    mainEl.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        renderDashboard();
      });
    });

    const filterInput = document.getElementById("admin-filter-search");
    const filterSelect = document.getElementById("admin-filter-cat");
    const refreshFilteredList = () => {
      const listEl = document.getElementById("admin-items-list");
      const countEl = document.getElementById("admin-visible-count");
      if (listEl) listEl.innerHTML = renderItemsListHtml();
      if (countEl) countEl.textContent = String(filteredItems().length);
      bindListActions();
    };

    if (filterInput) {
      filterInput.addEventListener("input", (e) => {
        filterQuery = e.target.value;
        refreshFilteredList();
      });
    }
    if (filterSelect) {
      filterSelect.addEventListener("change", (e) => {
        filterCat = e.target.value;
        refreshFilteredList();
      });
    }

    if (activeTab === "publish") {
      document.getElementById("form-reset-btn").addEventListener("click", resetForm);

      const imgInput = document.getElementById("f-image");
      imgInput.addEventListener("input", (e) => updateImagePreview(e.target.value.trim()));

      document.getElementById("f-image-file").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            shared.showNotice("Uploading image to /public/news/...");
            const res = await api("/api/admin/upload", {
              method: "POST",
              body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
            });
            imgInput.value = res.path;
            updateImagePreview(res.path);
            shared.showNotice(`Uploaded: ${res.path}`);
          } catch (err) {
            shared.showNotice(err.message);
          }
        };
        reader.readAsDataURL(file);
      });

      document.getElementById("article-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const dateVal = document.getElementById("f-date").value;
        const payload = {
          id: document.getElementById("f-id").value.trim(),
          instagramUrl: document.getElementById("f-ig-url").value.trim(),
          title: document.getElementById("f-title").value.trim(),
          summary: document.getElementById("f-summary").value.trim(),
          body: document.getElementById("f-body").value.trim(),
          category: document.getElementById("f-category").value,
          publishedAt: dateVal ? new Date(dateVal).toISOString() : new Date().toISOString(),
          author: document.getElementById("f-author").value.trim(),
          image: document.getElementById("f-image").value.trim(),
          videoUrl: document.getElementById("f-video").value.trim() || null
        };

        try {
          await api("/api/admin/news", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          shared.showNotice("Saved article to /data/news.json.");
          await loadDashboard();
        } catch (err) {
          shared.showNotice(err.message);
        }
      });
    }

    if (activeTab === "bulk") {
      document.getElementById("bulk-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = document.getElementById("bulk-textarea").value.trim();
        if (!text) return;
        try {
          const res = await api("/api/admin/bulk-import", {
            method: "POST",
            body: JSON.stringify({ text })
          });
          shared.showNotice(`Imported ${res.added} items into /data/news.json.`);
          activeTab = "publish";
          await loadDashboard();
        } catch (err) {
          shared.showNotice(err.message);
        }
      });
    }

    if (activeTab === "settings") {
      document.getElementById("site-settings-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
          name: document.getElementById("s-name").value,
          nameHindi: document.getElementById("s-name-hi").value,
          editor: document.getElementById("s-editor").value,
          handle: document.getElementById("s-handle").value,
          tagline: document.getElementById("s-tagline").value,
          description: document.getElementById("s-description").value,
          followers: document.getElementById("s-followers").value,
          posts: document.getElementById("s-posts").value,
          instagram: document.getElementById("s-instagram").value,
          promotions: document.getElementById("s-promotions").value
        };
        try {
          const res = await api("/api/admin/site", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          shared.state.site = res.site;
          shared.showNotice("Updated /config/site.json.");
          renderDashboard();
        } catch (err) {
          shared.showNotice(err.message);
        }
      });
    }

    bindListActions();
  }

  async function loadDashboard() {
    const res = await api("/api/admin/news");
    items = res.items || [];
    renderDashboard();
  }

  (async function boot() {
    await shared.initControls();
    try {
      const session = await api("/api/admin/me");
      storageMode = session.storageMode || "local";
      if (session.authenticated) {
        await loadDashboard();
      } else {
        renderLogin();
      }
    } catch {
      renderLogin("Start the Node server (npm start) or configure Vercel ADMIN_PASSWORD to unlock.");
    }
  })();
})();
