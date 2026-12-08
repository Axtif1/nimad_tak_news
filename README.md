# Nimad Tak News (निमाड़ तक NEWS) — Next.js App Router

Editorial broadsheet portal for **Nimad Tak News** (`@nimadtaknews`), edited by **Rauf Sheikh**, built with **Next.js (App Router)**.

- **Brand config:** `/config/site.json`
- **News store:** `/data/news.json` (sorted newest first by `publishedAt`)
- **Logo & media:** `/public/logo.png`, `/public/news/`

---

## 1. Quick Start

Requires **Node.js >= 18**.

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Configure `.env` (see `.env.example` — **change `ADMIN_PASSWORD` and `SESSION_SECRET` before deploying**):
   ```env
   ADMIN_PASSWORD=your-strong-admin-password
   SESSION_SECRET=your-random-hex-secret
   INSTAGRAM_ACCESS_TOKEN=
   INSTAGRAM_USER_ID=
   INSTAGRAM_EXPORT_DIR=
   ```

3. Run in development or production:
   ```powershell
   npm run dev
   ```
   Or build and run production server:
   ```powershell
   npm run build
   npm start
   ```

4. Open in your browser:
   - Front Page: `http://localhost:3000`
   - Article Reader: `http://localhost:3000/article?id=<article-id>`
   - About Page: `http://localhost:3000/about`
   - Admin Panel: `http://localhost:3000/admin`

---

## 2. Importing News from Instagram

Instagram blocks automated scraping. Two official import workflows are built into `scripts/import-instagram.js`:

### A) Meta "Download your information" JSON Export
1. Go to **Instagram → Settings and activity → Accounts Center → Your information and permissions → Download your information**.
2. Select **Some of your information → Content**, set **Format** to **JSON**, and download/unzip into `./instagram-export`.
3. Run:
   ```powershell
   node scripts/import-instagram.js --export .\instagram-export
   ```

### B) Official Instagram Graph API (Business/Creator)
1. Set `INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_USER_ID` in `.env` (never hardcode tokens).
2. Run:
   ```powershell
   npm run import:api
   ```
3. Refresh long-lived 60-day tokens via:
   ```bash
   curl -G "https://graph.instagram.com/refresh_access_token" \
     --data-urlencode "grant_type=ig_refresh_token" \
     --data-urlencode "access_token=YOUR_CURRENT_LONG_LIVED_TOKEN"
   ```

---

## 3. Deploying to Vercel

1. Push to GitHub (`Axtif1/News`) and import in `https://vercel.com/new` (Vercel automatically detects **Next.js**).
2. In Vercel **Project Settings → Environment Variables**, add:
   - `ADMIN_PASSWORD` — password to unlock `/admin`
   - `SESSION_SECRET` — random secret string for admin session cookies
   - *(Optional, to edit/upload live from `/admin` on Vercel)* `GITHUB_TOKEN` (fine-grained PAT with `Contents: Read & write` on `Axtif1/News`), `GITHUB_REPO=Axtif1/News`, `GITHUB_BRANCH=main`.
3. Deploy.
