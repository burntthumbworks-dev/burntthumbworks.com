# Burnt Thumb Works — Design, Distribution & Auto-Sync Philosophy

> **Internal Engineering Constitution (Not Shown to Visitors)**
> Every AI assistant, maintainer, or automation script touching this repository MUST follow these rules without exception.

---

## 1. Distribution & Anti-Free-Giveaway Policy (STRICT)

Burnt Thumb Works does **not** give away commercial or standalone software for free.

1. **NEVER publish or link to downloadable binaries, installers, or source archives** (`.exe`, `.msi`, `.dmg`, `.pkg`, `.apk`, `.zip`, `.7z`, `.tar`, GitHub Releases download links, or raw source repo links) for utilities or full game builds.
2. **Games with playable browser demos**:
   - Wire up ONLY their playable browser demo/slice.
   - **Fowl Play** — **Beta** (playable browser beta at `/games/fowl-play/play/`).
   - **The Hook and the Skein** — **Alpha** (playable opening-chapter alpha at `/games/the-hook-and-skein/play/`, plus companion borderland watch demo **Scarward** at `/games/scarward/play/`).
   - Do **not** list *The Last Watch* on this site until explicitly promoted; *The Hook and the Skein* is the flagship.
3. **Utilities & Desktop/Home Software (Video Preview First)**:
   - **RetroMaster 3000** — **Video Preview only**. Never add a Windows installer link or downloadable build.
   - **Garden Sage** — **Video Preview**, plus its temporary live web slice (`/apps/garden-sage/demo/`) only until the dedicated hosted online version launches.
   - **Pantry Panda** — **Video Preview**, plus its temporary live web slice (`/apps/pantry-panda/demo/`) only until the dedicated hosted online version launches.
   - **All future utilities or software projects** — Default to **Video Preview** (and optional limited live slice until online). Never distribute standalone installable software for free.

---

## 2. Visual & Architectural Constitution (Digital Grimoire)

- **Zero frameworks, zero external CDN dependencies**: Pure static HTML, CSS (`/css/grimoire.css`), and vanilla JS (`/js/grimoire.js`).
- **Palette**:
  - Obsidian leather background: `#0D0C0A`
  - Smoked parchment / bone ink: `#EAE1CE`
  - Antique brass rules: `#C69C46`
  - Rubrication crimson: `#9E2F1E`
- **Anti-Template Rules**:
  - Never use 3-column SaaS card grids, rounded SaaS cards, eyebrow pill badges, generic hero+feature grids, or developer status/telemetry widgets.
  - Frame every spread like a bound occult/historical manuscript tome: double-ruled hairline borders, subtle leather/vellum grain, drop-cap initials, margin annotations (`†`, `§`), custom inline SVG sigils, and raised 3D cast-brass / lacquered-crimson tactile buttons.
  - Anchor all non-centered prose leaves and headers to a continuous vertical brass left-alignment rule (`border-left: 1px solid var(--brass-line)`).
  - Keep the actual company crest (`/assets/crest-mark.png`) in the header bar and folio turn bar; no Latin "Liber" / "MS. BTW" labels and no "register of works" list (the steward's call, 2026-12-15: "It's a website").
  - Keep buttons aligned cleanly in equal-width columns (`.folio-tabs`, `.register-row__links`).
- **Identity & Navigation**:
  - Stewarded strictly by: **"His Grace the Duke of Errol a Dude of Greenthumb Abbey"**. Never include any real personal name.
  - Include direct links to **Greenthumb Abbey** (`https://greenthumbabbey.com/`).
  - Navigation is strictly: **Grimoire** (Home), **Games**, **Utilities**.
  - Never add an About page, AI-product positioning, or subscription/pricing hype.

---

## 3. Automated GitHub Project Sync Contract

All project pages read their synced development status, release stage, video preview state, live slice URL, and recent development notes from the local static file `/data/projects.json` (hydrated by `/js/grimoire.js`).

- **Registry**: `/scripts/sync-config.json` maps each project slug to its GitHub repository (`owner/repo`), sync mode (`playable-demo`, `video-preview`, or `video-preview-and-live-slice`), and source/destination paths.
- **Sync Runner**: `/scripts/sync-projects.mjs` runs via `/.github/workflows/sync-projects.yml` (triggered automatically via `repository_dispatch` from individual project repos using `/.github/templates/notify-grimoire.yml`, on schedule, or manually).
- **Hard Safety Filter**: `sync-projects.mjs` blocks all installer/binary extensions (`.exe`, `.msi`, `.dmg`, `.pkg`, `.apk`, `.zip`, `.7z`, `.tar`, `.gz`, `.dll`, `.so`, `.bat`, `.ps1`, `.sh`) and never copies private source code into the public website repository.
- **Per-Project Public Manifest**: Each project repo can include a small `grimoire-manifest.json` at its root with public-safe fields (`stage`, `version`, `updatedAt`, `latestNote`, `liveSiteUrl`, `videoCaption`, `recentUpdates`) so updates flow straight onto `burntthumbworks.com` automatically on push.

## Steward's current direction (2026-12-15)
- Everything is a work in progress (alpha/beta). Nothing is for sale yet; don't add prices, Buy buttons or "free" claims.
- Fowl Play is closest to release and will be ad-supported.
- Only show work that is a playable alpha, beta or released. Nothing placeholder, nothing not yet started.
- Home page: the main logo (`/assets/logo-crest.png`) sits in the frontispiece's right column; the heraldic lion sits top-left of the frontispiece text; the cloud ribbon divider runs full screen width; the tab reader holds the three games (Fowl Play, The Hook and the Skein, Scarward), each with its build clip.
- Must fit phone, tablet, widescreen, ultrawide and TV.
- Use only the steward's approved logos (`/assets/crest-mark.png` circle crop in the header). Never invent a mark.
- Refund and privacy pages live at `/refunds.html` and `/privacy.html`; update privacy before any ads go live.
