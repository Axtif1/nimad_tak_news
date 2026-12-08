/* ==========================================================================
   Admin Desk UI — Password-Protected Publish, Edit, Delete & Bulk Import
   ========================================================================== */

(function () {
  const shared = window.DISPATCH_SHARED;
  const mainEl = document.getElementById("admin-main");
  if (!mainEl) return;

  const CATEGORIES = ["निमाड़", "क्राइम", "राजनीति", "खेल", "व्यापार", "शिक्षा", "मौसम", "अन्य"];
  let items = [];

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
          Editorial Admin Login
        </h2>
        <p style="font-size: 0.82rem; color: var(--ink-muted); margin-bottom: 18px;">
          Enter the <code>ADMIN_PASSWORD</code> configured in your <code>.env</code> file to manage <code>/data/news.json</code>.
        </p>
        <form id="admin-login-form">
          <div class="form-field">
            <label class="form-label" for="admin-password">Admin Password</label>
            <input type="password" id="admin-password" class="form-input" placeholder="Enter password" required autofocus />
          </div>
          <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 38px;">
            UNLOCK EDITORIAL DESK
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

  function renderDashboard() {
    const s = shared.state.site;
    const defaultAuthor = `${s.editor} | Nimad Tak Desk`;

    mainEl.innerHTML = `
      <div class="admin-header">
        <div>
          <span class="kicker">${shared.escapeHtml(s.name)} • ${shared.escapeHtml(s.handle)}</span>
          <h2 class="admin-title">Newsroom &amp; Instagram Import Desk</h2>
          <p class="admin-subtitle">Create, edit, delete, or bulk-import dispatches directly into <code>/data/news.json</code>.</p>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="/index.html" class="btn-rect">VIEW FRONT PAGE</a>
          <button type="button" id="admin-logout-btn" class="btn-rect btn-rect--accent">SIGN OUT</button>
        </div>
      </div>

      <div class="admin-grid">
        <div>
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
                <input type="text" id="f-title" class="form-input" placeholder="खरगोन में नई मंडी व्यवस्था शुरू..." required />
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
                SAVE TO NEWS.JSON
              </button>
            </form>
          </section>

          <section class="admin-panel">
            <h3 class="admin-panel__heading">BULK IMPORT CAPTIONS (SEPARATED BY ---)</h3>
            <form id="bulk-form">
              <div class="form-field">
                <label class="form-label" for="bulk-textarea">
                  Paste multiple captions separated by <code>---</code>
                </label>
                <textarea id="bulk-textarea" class="admin-textarea" style="min-height: 170px;" placeholder="निमाड़ में बारिश से फसलों को राहत&#10;पूरी खबर का विवरण यहाँ...&#10;---&#10;URL: https://www.instagram.com/p/EXAMPLE/&#10;खरगोन पुलिस की बड़ी कार्रवाई..."></textarea>
              </div>
              <button type="submit" class="btn-rect btn-rect--solid" style="width: 100%; height: 36px;">
                IMPORT ALL BLOCKS
              </button>
            </form>
          </section>
        </div>

        <section class="admin-panel">
          <h3 class="admin-panel__heading">
            <span>PUBLISHED ITEMS IN /DATA/NEWS.JSON (${items.length})</span>
          </h3>
          <div id="admin-items-list">
            ${
              items.length
                ? items
                    .map(
                      (item) => `
                  <div class="admin-item">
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
                    .join("")
                : `<div class="empty-state">
                    <h4 class="empty-state__title" style="font-size: 1.1rem;">No items in /data/news.json</h4>
                    <p class="empty-state__desc" style="margin-bottom: 0;">Use the form on the left, Bulk Import, or <code>scripts/import-instagram.js</code> to add news items.</p>
                  </div>`
            }
          </div>
        </section>
      </div>
    `;

    bindDashboardEvents();
  }

  function resetForm() {
    const s = shared.state.site;
    document.getElementById("form-mode-title").textContent = "PUBLISH / EDIT ARTICLE";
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
  }

  function bindDashboardEvents() {
    document.getElementById("admin-logout-btn").addEventListener("click", async () => {
      await api("/api/admin/logout", { method: "POST" });
      renderLogin();
    });

    document.getElementById("form-reset-btn").addEventListener("click", resetForm);

    document.getElementById("f-image-file").addEventListener("change", async (e) => {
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
          document.getElementById("f-image").value = res.path;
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
        await loadDashboard();
      } catch (err) {
        shared.showNotice(err.message);
      }
    });

    mainEl.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = items.find((i) => String(i.id) === btn.dataset.editId);
        if (!item) return;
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

  async function loadDashboard() {
    const res = await api("/api/admin/news");
    items = res.items || [];
    renderDashboard();
  }

  (async function boot() {
    await shared.initControls();
    try {
      const session = await api("/api/admin/me");
      if (session.authenticated) {
        await loadDashboard();
      } else {
        renderLogin();
      }
    } catch {
      renderLogin("Start the Node server (npm start) to use the Admin Desk.");
    }
  })();
})();
