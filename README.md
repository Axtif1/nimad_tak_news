# Nimad Tak News (निमाड़ तक NEWS)

Editorial broadsheet portal for **Nimad Tak News** (`@nimadtaknews`), edited by **Rauf Sheikh**.

- **Brand config:** `/config/site.json`
- **News store:** `/data/news.json` (sorted newest first by `publishedAt`)
- **Logo slot:** `/public/logo.png` (replace with your square logo PNG anytime)
- **Media folder:** `/public/news/`

---

## 1. Quick Start

Requires **Node.js >= 18** (zero npm dependencies required).

1. Copy `.env.example` to `.env` (a starter `.env` is included for local development — **change `ADMIN_PASSWORD` and `SESSION_SECRET` before deploying**):
   ```env
   PORT=3000
   ADMIN_PASSWORD=your-strong-admin-password
   SESSION_SECRET=your-random-hex-secret
   INSTAGRAM_ACCESS_TOKEN=
   INSTAGRAM_USER_ID=
   INSTAGRAM_EXPORT_DIR=
   ```

2. Start the server:
   ```powershell
   npm start
   ```

3. Open in your browser:
   - Front Page: `http://localhost:3000`
   - About Page: `http://localhost:3000/about`
   - Admin Desk: `http://localhost:3000/admin`

---

## 2. Importing News from Instagram (Method A: Official Meta JSON Export)

Instagram blocks automated scraping. To import your existing 1,058+ posts safely without scraping:

### Step 1: Request Your Instagram Data Export
1. Open the Instagram app or `https://accountscenter.instagram.com`.
2. Go to **Settings and activity → Accounts Center → Your information and permissions → Download your information**.
3. Click **Download or transfer information** → choose your `@nimadtaknews` profile.
4. Select **Some of your information** → check **Content** (Posts & Reels).
5. Choose **Download to device**, set **Format** to **JSON** (important: do not choose HTML), and set **Date range** to *All time* (or the range you want).
6. Download and unzip the archive once Meta notifies you.

### Step 2: Place Export Files & Run Importer
1. Unzip the downloaded folder into `./instagram-export` inside this project (so it contains `your_instagram_activity/content/posts_1.json` and `media/`), or keep it anywhere on disk.
2. Run:
   ```powershell
   node scripts/import-instagram.js --export .\instagram-export
   ```
   (Or set `INSTAGRAM_EXPORT_DIR=C:\path\to\unzipped-export` in `.env` and run `npm run import:export`.)

### What the Script Does
- Decodes Meta's UTF-8/Latin-1 Devanagari captions cleanly.
- Maps first line → `title`, first 150 chars → `summary`, full caption → `body`, `creation_timestamp` → ISO `publishedAt`.
- Copies photos/videos from the export into `/public/news/` and sets `image` / `videoUrl`.
- Auto-guesses Hindi category from keywords (`क्राइम`, `राजनीति`, `खेल`, `व्यापार`, `शिक्षा`, `मौसम`, default `निमाड़`).
- Merges into `/data/news.json` without duplicating existing IDs and sorts newest first.

---

## 3. Importing via Instagram Graph API (Method B: Live Auto-Sync)

If `@nimadtaknews` is a Business or Creator account linked to a Meta App:

1. Generate a User Access Token with `instagram_basic` / `instagram_manage_insights` permissions in Meta for Developers and exchange it for a **60-day long-lived token**.
2. Put your credentials in `.env` (never hardcode tokens in code):
   ```env
   INSTAGRAM_ACCESS_TOKEN=your_long_lived_token
   INSTAGRAM_USER_ID=your_numeric_ig_user_id
   ```
3. Run:
   ```powershell
   npm run import:api
   ```

### Refreshing the 60-Day Long-Lived Token
Long-lived Instagram tokens expire after 60 days (and can be refreshed anytime after 24 hours before expiry):
```bash
curl -G "https://graph.instagram.com/refresh_access_token" \
  --data-urlencode "grant_type=ig_refresh_token" \
  --data-urlencode "access_token=YOUR_CURRENT_LONG_LIVED_TOKEN"
```
Update `INSTAGRAM_ACCESS_TOKEN` in `.env` with the new `access_token` returned.

---

## 4. Publishing & Bulk Import via `/admin` (Method C)

1. Visit `http://localhost:3000/admin` and enter your `ADMIN_PASSWORD` from `.env`.
2. **Single Story Form:** Paste the Instagram post URL, Hindi headline, summary, full body, choose category, upload an image (saved automatically to `/public/news/`), or add a Reel `videoUrl`, then click **SAVE TO NEWS.JSON**.
3. **Edit / Delete:** Click **EDIT** or **DEL** next to any story in the right-hand list.
4. **Bulk Import:** Paste multiple Instagram captions separated by `---` on its own line. You may optionally include `URL:`, `IMAGE:`, `VIDEO:`, `CATEGORY:`, or `DATE:` lines at the top of each block:
   ```text
   URL: https://www.instagram.com/p/EXAMPLE1/
   खरगोन कृषि उपज मंडी में कपास के भाव में तेजी
   आज मंडी में कपास की आवक बढ़ने से किसानों को बेहतर दाम मिले।
   ---
   URL: https://www.instagram.com/p/EXAMPLE2/
   सेंधवा पुलिस ने अवैध परिवहन पर की बड़ी कार्रवाई
   मुखबिर की सूचना पर थाना प्रभारी ने टीम के साथ घेराबंदी की।
   ```

---

## 5. Deploying to Vercel

This project includes `vercel.json` and a serverless `/api/admin` handler (`api/admin.js`) so you can deploy directly from GitHub (`Axtif1/News`):

1. Go to `https://vercel.com/new` and import your GitHub repository (`Axtif1/News`).
2. Leave **Framework Preset** as **Other** and **Output Directory** blank (root static + serverless `/api`).
3. Add **Environment Variables** in Vercel Project Settings:
   - `ADMIN_PASSWORD` — password to unlock `/admin`
   - `SESSION_SECRET` — random secret string for admin session cookies
   - *(Optional, for live editing from `/admin` on Vercel)* `GITHUB_TOKEN` (fine-grained token with `Contents: Read & write` on `Axtif1/News`), `GITHUB_REPO=Axtif1/News`, `GITHUB_BRANCH=main`.
4. Click **Deploy**. Any push to `main` (or save in `/admin` when `GITHUB_TOKEN` is set) automatically updates the live site.
