# Stream View

[![CI](https://github.com/prathammalkan/STREAM_VIEW/actions/workflows/ci.yml/badge.svg)](https://github.com/prathammalkan/STREAM_VIEW/actions/workflows/ci.yml)
[![Live Production](https://img.shields.io/badge/Live-Vercel-000000?style=flat-square&logo=vercel)](https://stream-view-xi.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![Security Policy](https://img.shields.io/badge/Security-Policy-green.svg?style=flat-square)](./SECURITY.md)

A responsive, local-first Progressive Web App (PWA) for watching and monitoring multiple YouTube videos and livestreams simultaneously in a dynamic grid dashboard (`92` automated Vitest tests across `6` suites).

**Live Production:** https://stream-view-xi.vercel.app

---

## Motive

Switching tabs or running heavy desktop software just to monitor multiple YouTube livestreams, podcasts, or event feeds wastes resources and exposes browsing history to trackers.  
**Stream View** was built as a zero-login, local-first multi-stream dashboard that works immediately out of the box in IndexedDB while enforcing strict YouTube origin validation and CSP frame isolation.

---

## How It Works — Procedures & Use Cases

### Use Cases
1. **Multi-Camera Event & Esports Monitoring:** Watch up to 12 concurrent YouTube/Live streams in an adaptive grid from 320px mobile to desktop.
2. **Account-Optional Session Persistence:** Save, rename, reload, and purge video grids in browser IndexedDB without creating an account — or sign in optionally with Google GIS to scope sessions per profile.
3. **Resilient Per-Tile Recovery:** Recover from private or embed-blocked streams using validated inline replacement links (`ReplaceVideoDialog`) without reloading other tiles.

### Step-by-Step Workflow & Security Procedure
1. **URL Sanitization (`youtube.ts`):** Entered URLs/IDs pass strict hostname & 11-character ID validation (rejecting non-YouTube domains containing embedded video IDs).
2. **Privacy-Enhanced Playback (`useYouTubePlayer.ts`):** Tiles embed `https://www.youtube-nocookie.com` with muted bulk-start triggers (`sv:player:start-all`) obeying browser autoplay policies.
3. **Optional Auth & Local Persistence (`googleAuth.ts`, `storage.ts`):** When Google GIS is enabled, JWT claims (`exp`, `iss`, `aud`, `sub`, `https:` picture) are checked cleanly and sessions are stored/deleted solely in local IndexedDB.

---

## Features

- **No-login-first workspace** — launch directly into the dashboard and save grids locally in IndexedDB without signing in
- **Multi-video grid** — paste 1–12 YouTube URLs, get an independent privacy-enhanced (`youtube-nocookie.com`) embedded player per tile
- **Dynamic layout** — auto-fit CSS grid that adapts from 320px mobile to ultra-wide desktop
- **Optional Google Sign-In** — Google Identity Services (GIS) popup (`openid profile email`) in the header to scope local sessions by account
- **Session management** — save, update, load, rename, delete, and purge local sessions (stored in IndexedDB)
- **Per-tile controls** — Play, Pause, Mute, Reload, Fullscreen, Open on YouTube, Remove (44px touch targets)
- **Global controls** — Start All (muted), Stop All, Back to Dashboard / Add Videos, Save / Update Session, Clear Grid
- **Error handling** — private/deleted/embedding-disabled videos show a clear error state with Retry and strict Replace URL validation
- **PWA installable** — works offline (app shell via `vite-plugin-pwa`), adds to home screen on mobile and desktop
- **Accessible & hardened** — keyboard navigable with focus trapping, skip-to-content link, ARIA labels, and strict CSP/HSTS headers in `vercel.json`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Styling | Tailwind CSS v3 |
| Build | Vite 6 |
| State | Zustand |
| Storage | IndexedDB via `idb` |
| Auth | Optional Google Identity Services (GIS) popup — `openid profile email` |
| PWA | vite-plugin-pwa (Workbox) |
| Testing | Vitest + Testing Library |

---

## Installation

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Setup

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy the environment file if you want optional Google Sign-In
cp .env.example .env.local
```

Edit `.env.local` if enabling Google Sign-In:
```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com
```

---

## Optional Google Authentication Setup (GIS)

Stream View works fully in local mode without a Google Client ID. If you want to enable optional Google Sign-In in the header, configure **Google Identity Services (GIS)** — which returns an ID token (JWT) directly to a JavaScript callback via a popup with **no redirect URI** required.

### 1. Create a Google Cloud project & OAuth 2.0 Client ID

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
3. Application type: **Web application**

### 2. Configure Authorized JavaScript Origins

GIS popup mode requires **only** Authorized JavaScript Origins — **no Redirect URIs**:

- **Local development:** `http://localhost:5173`, `http://localhost:4173`
- **Production (Vercel):** `https://stream-view-xi.vercel.app`

> ⚠️ **Do NOT add Authorized Redirect URIs.** The GIS popup flow does not use redirect URIs.

### 3. Required Environment Variable

| Variable | Description | Example |
|---|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Optional Google OAuth 2.0 Client ID (public — safe to expose in frontend) | `123456789.apps.googleusercontent.com` |

> **Important:** The Client ID is a **public identifier**, not a secret. **Never** add a Client Secret to frontend code.

### 4. Security Notes

- The ID token is decoded and claim-checked client-side (`exp`, `iss`, `aud`, `sub`, `https:` `picture`) for UI display and local IndexedDB session scoping.
- If a backend is added in the future, verify raw ID tokens server-side using Google's JWKS / tokeninfo endpoint or OAuth 2.0 Authorization Code + PKCE.

---

## Development & Verification

```bash
npm run dev         # Start dev server at http://localhost:5173
npm run type-check  # TypeScript check (tsc --noEmit)
npm run lint        # ESLint check (max warnings 0)
npm run test        # Run Vitest unit & component suite
npm run build       # Type-check + Vite production build into dist/
npm run preview     # Preview production build locally
```

---

## How to Paste URLs

1. Open Stream View (no sign-in required)
2. Paste one HTTPS YouTube URL (or 11-character video ID) per line:
   ```
   https://www.youtube.com/watch?v=VIDEO_ID_1
   https://youtu.be/VIDEO_ID_2
   https://www.youtube.com/live/VIDEO_ID_3
   https://www.youtube.com/shorts/VIDEO_ID_4
   ```
3. Click **Create Grid** (or press `Ctrl+Enter` / `⌘+Enter`)
4. Click **Start All** to begin muted playback

### Supported URL formats
- `https://www.youtube.com/watch?v=VIDEO_ID` (including `m.youtube.com` / `youtube.com`)
- `https://youtu.be/VIDEO_ID`
- `https://www.youtube.com/live/VIDEO_ID`
- `https://www.youtube.com/shorts/VIDEO_ID`
- `https://www.youtube.com/embed/VIDEO_ID` (and `youtube-nocookie.com/embed/VIDEO_ID`)
- Raw 11-character YouTube video IDs

### Maximum
- 12 video tiles per session

---

## Known Limitations

- **Autoplay:** Browsers restrict unmuted autoplay; "Start All" requests muted playback. If a browser blocks autoplay before user interaction, click Play on the individual tile.
- **Quality Selection:** The app requests `tiny` (144p) via the YouTube IFrame API `vq` parameter, though YouTube determines actual playback quality based on video availability and network conditions.
- **Offline:** The app shell and saved IndexedDB sessions work offline; video playback requires internet access.

---

## Security & Privacy

- **Security headers (`vercel.json`):** Enforces `Content-Security-Policy` (`frame-ancestors 'none'`, scoped to Google GIS and YouTube), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Privacy-enhanced embeds:** Uses `https://www.youtube-nocookie.com` as the YouTube IFrame API host.
- **Data deletion:** Use **Privacy & Delete Local Data** in the dashboard footer or account menu to permanently erase all local IndexedDB sessions.

---

## Project Structure

```
src/
├── auth/                    # Optional GIS auth layer & claim validation
│   ├── AuthContext.tsx
│   └── googleAuth.ts
├── components/
│   ├── Auth/
│   │   ├── GoogleSignInButton.tsx
│   │   ├── SignInDialog.tsx
│   │   └── UserMenu.tsx
│   ├── Dashboard/
│   │   ├── index.tsx
│   │   ├── UrlInput.tsx
│   │   ├── ValidationSummary.tsx
│   │   ├── DuplicateDialog.tsx
│   │   ├── SessionList.tsx
│   │   ├── SessionCard.tsx
│   │   └── SaveSessionDialog.tsx
│   ├── Grid/
│   │   ├── VideoGrid.tsx
│   │   ├── VideoTile.tsx
│   │   ├── PlayerControls.tsx
│   │   ├── GlobalControls.tsx
│   │   ├── ErrorState.tsx
│   │   └── ReplaceVideoDialog.tsx
│   ├── ConfirmDialog.tsx
│   ├── Header.tsx
│   ├── PrivacyModal.tsx
│   └── ToastContainer.tsx
├── constants/index.ts
├── hooks/
│   ├── useAuth.ts
│   ├── useFocusTrap.ts
│   ├── useSessions.ts
│   └── useYouTubePlayer.ts
├── store/
│   └── useAppStore.ts
├── types/index.ts
└── utils/
    ├── grid.ts
    ├── storage.ts
    └── youtube.ts
public/
├── favicon.ico
├── icons/
│   ├── favicon.svg
│   ├── icon-192x192.png
│   ├── icon-512x512.png
│   └── apple-touch-icon.png
├── llms.txt
├── robots.txt
└── sitemap.xml
```

---

## Security & License

- Security disclosure guidelines: [SECURITY.md](./SECURITY.md)
- License: [MIT](./LICENSE)

### Browser privacy boundary

Saved grids stay in this browser profile. Google sign-in is used only to select a local profile; this app does not use it for server-side authorization. People who share the browser profile are not isolated from its local storage. Use separate browser profiles to keep saved grids private from other users of the device. Saved YouTube links are rebuilt from video IDs without other input URL fields.
