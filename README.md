# Stream View

A production-quality, responsive Progressive Web App (PWA) for monitoring multiple YouTube videos simultaneously in a dynamic grid dashboard.

---

## Features

- **Multi-video grid** — paste 1–12 YouTube URLs, get an independent embedded player per tile
- **Dynamic layout** — auto-fit CSS grid that adapts from 320px mobile to ultra-wide desktop
- **Google Sign-In** — secure OAuth 2.0 authentication; sessions scoped to your account
- **Session management** — save, load, rename, and delete named playlists (stored locally in IndexedDB)
- **Per-tile controls** — Play, Pause, Mute, Reload, Fullscreen, Open on YouTube, Remove
- **Global controls** — Start All (muted), Stop All, Save Session, Clear Grid
- **Error handling** — private/deleted/embedding-disabled videos show a clear error state with Retry and Replace URL
- **PWA installable** — works offline (app shell), adds to home screen on mobile and desktop
- **Accessible** — keyboard navigable, ARIA labels, visible focus states, 44px touch targets

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Styling | Tailwind CSS v3 |
| Build | Vite 5 |
| State | Zustand |
| Storage | IndexedDB via `idb` |
| Auth | Google Identity Services (GIS) popup — `openid profile email` |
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

# 2. Copy the environment file and fill in your Google Client ID
cp .env.example .env.local
```

Edit `.env.local`:
```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com
```

---

## Google Authentication Setup (GIS)

Stream View uses **Google Identity Services (GIS)** for authentication — the modern replacement for the legacy OAuth implicit flow. GIS returns an ID token (JWT) directly to a JavaScript callback in the browser via a popup, with **no redirect URI** required.

### 1. Create a Google Cloud project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select an existing one)
3. Navigate to **APIs & Services → Google Auth Platform** (or **Credentials**)

### 2. Create OAuth 2.0 credentials

1. Click **Create Credentials → OAuth 2.0 Client ID**
2. Application type: **Web application**
3. Name: `Stream View Web`

### 3. Configure Authorized JavaScript Origins

GIS popup mode requires **only** Authorized JavaScript Origins — **no Redirect URIs**.

**Local development:**
```
http://localhost:5173
http://localhost:4173
```

**Production (Vercel):**
```
https://stream-view-xi.vercel.app
```

Add any other deployment domains here as needed.

> ⚠️ **Do NOT add Authorized Redirect URIs.** The GIS popup flow does not use redirect URIs. Adding `/auth/callback` is no longer necessary and has been removed from the codebase.

### 4. Required Environment Variable

| Variable | Description | Example |
|---|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID (public — safe to expose in frontend) | `123456789.apps.googleusercontent.com` |

> **Important:** The Client ID is a **public identifier**, not a secret. It is intentionally included in frontend code (prefixed `VITE_` for Vite). **Never** add a Client Secret to frontend code.

### 5. Vercel Environment Variable

In your Vercel project dashboard:
1. Go to **Settings → Environment Variables**
2. Add: `VITE_GOOGLE_CLIENT_ID` = `your-client-id.apps.googleusercontent.com`
3. Set scope: **Production** (and Preview if desired)
4. Redeploy for the variable to take effect

### 6. OAuth Scopes Requested

Only the minimum scopes required to identify the user:

| Scope | Purpose |
|---|---|
| `openid` | OpenID Connect identity |
| `profile` | Display name, avatar |
| `email` | Email address (for display) |

**No YouTube, Drive, or any other Google service scopes are requested.**

### 7. Authentication Flow

```
User clicks "Continue with Google"
  → GIS loads the sign-in popup (accounts.google.com/gsi/client)
  → User selects account and consents
  → GIS calls our JS callback with a signed ID token (JWT)
  → jwt-decode extracts profile fields (sub, name, email, picture)
  → User state is set in React context + persisted to sessionStorage
  → App redirects to the Stream View dashboard
```

### 8. Security Limitations

The ID token is **decoded client-side** using `jwt-decode`. This extracts the payload but does **not** cryptographically verify the token's signature against Google's public keys.

For this frontend-only PWA — where identity is used only for UI display and to scope saved sessions in local IndexedDB — this is acceptable.

**If you add a backend** that makes decisions based on the user's identity (server-side API calls, billing, data access), you must:
1. Send the raw ID token to your backend
2. Verify it server-side using Google's token introspection API or a JWT library with Google's JWKS endpoint
3. Upgrade to an authorization-code flow with PKCE for full security

---

## Development

```bash
npm run dev
```

App runs at `http://localhost:5173`.

The development server proxies to the YouTube IFrame API. You need an active internet connection for video playback.

---

## Production Build

```bash
npm run build
```

Output is in `dist/`. The build includes:
- Minified JavaScript and CSS bundles
- Service worker (generated by Workbox via vite-plugin-pwa)
- PWA manifest

### Preview the production build locally

```bash
npm run preview
```

---

## Running Tests

```bash
# Run all tests once
npm run test

# Watch mode
npm run test:watch

# Type-check only (no emit)
npm run type-check
```

---

## PWA Installation

### Desktop (Chrome / Edge)
1. Open the app in your browser
2. Click the install icon (⊕) in the address bar
3. Click "Install"

### Mobile (Android — Chrome)
1. Open the app
2. Tap the browser menu (⋮)
3. Tap "Add to Home Screen"

### Mobile (iOS — Safari)
1. Open the app in Safari
2. Tap the Share button
3. Tap "Add to Home Screen"

---

## How to Paste URLs

1. Sign in with your Google account
2. On the dashboard, paste one YouTube URL per line into the text area:
   ```
   https://www.youtube.com/watch?v=VIDEO_ID_1
   https://youtu.be/VIDEO_ID_2
   https://www.youtube.com/shorts/VIDEO_ID_3
   ```
3. Click **Create Grid** (or press `Ctrl+Enter` / `⌘+Enter`)
4. The grid appears — click **Start All** to begin muted playback

### Supported URL formats
- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://www.youtube.com/embed/VIDEO_ID`
- `https://www.youtube.com/shorts/VIDEO_ID`

### Maximum
- 12 video tiles per session

---

## Known Limitations

### Autoplay
- Browsers restrict autoplay of media, especially unmuted media.
- "Start All" requests **muted** playback to comply with browser policies.
- Even muted autoplay may be blocked if you have not interacted with the page.
- If autoplay is blocked, a notice appears in the tile. Click the Play button on individual tiles.
- **This is a browser restriction, not a bug.** The app does not attempt to bypass it.

### Quality Selection
- The app requests `tiny` (144p) quality via the YouTube IFrame API `vq` parameter and `setPlaybackQuality()`.
- YouTube does not guarantee that the requested quality will be applied.
- Available quality levels depend on the video, your network, and YouTube's server-side decisions.
- If 144p is unavailable, YouTube will use the next available lowest quality.
- The quality label displayed in the tile reflects what YouTube actually provides, not what was requested.

### Looping
- The app requests looping via the `loop=1` parameter and `playlist` parameter in the embed URL.
- YouTube's looping behavior depends on the player and video type.
- Looping is not guaranteed for all videos.

### Offline Playback
- The app shell (HTML, CSS, JavaScript) is cached by the service worker and works offline.
- YouTube video playback requires an active internet connection.
- Sessions saved in IndexedDB are available offline for browsing; only playback requires network access.

### Embedding Restrictions
- Some videos cannot be embedded on external websites. This is set by the video owner.
- Videos that cannot be embedded will show an error tile with an explanation.
- Use "Open on YouTube" in the tile controls to watch these videos directly on YouTube.

### Private / Deleted Videos
- Private or deleted videos will show an error state in the tile.
- The error is descriptive and includes a "Replace URL" option.

---

## Security Considerations

- **No client secrets in frontend code.** Only the public Client ID is used.
- **Minimum OAuth scopes.** Only `openid profile email` are requested.
- **No YouTube account access.** The app does not request YouTube API permissions.
- **No server-side storage.** All data is stored locally in IndexedDB, scoped to the authenticated user's Google `sub` ID.
- **Sessions stored in `sessionStorage`.** Auth tokens are not persisted in `localStorage` across sessions; they are cleared when the browser tab is closed.
- **No password storage.** Authentication is delegated entirely to Google.

### Production Deployment Considerations

- Serve the app over **HTTPS**. Google OAuth requires HTTPS for all origins except `localhost`.
- Add your production domain to the **Authorized JavaScript Origins** and **Authorized Redirect URIs** in Google Cloud Console.
- The `VITE_GOOGLE_CLIENT_ID` variable is embedded in the built JavaScript. This is intentional — it is a public identifier, not a secret.
- Consider adding a **Content Security Policy (CSP)** header that allows:
  - `frame-src https://www.youtube.com`
  - `connect-src https://accounts.google.com https://www.googleapis.com`
  - `script-src https://www.youtube.com https://s.ytimg.com`

---

## Storage Architecture

Sessions are stored in IndexedDB via the `idb` library. The storage interface (`src/utils/storage.ts`) is designed as a clean abstraction:

```typescript
interface ISessionStorage {
  getSessions(userId: string): Promise<SavedSession[]>
  getSession(sessionId: string): Promise<SavedSession | undefined>
  saveSession(session: ...): Promise<SavedSession>
  updateSession(sessionId: string, updates: ...): Promise<SavedSession>
  deleteSession(sessionId: string): Promise<void>
}
```

To replace IndexedDB with a backend API in the future:
1. Implement the same `ISessionStorage` interface as a REST/GraphQL client
2. Swap the export in `src/utils/storage.ts`
3. No UI components need to change

---

## Project Structure

```
src/
├── auth/                    # Auth layer
│   ├── AuthContext.tsx      # React context (user, signIn, signOut)
│   ├── ProtectedRoute.tsx   # Route guard
│   └── googleAuth.ts        # Token decode, session persistence
├── components/
│   ├── Auth/
│   │   ├── LoginScreen.tsx
│   │   ├── GoogleSignInButton.tsx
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
│   ├── Header.tsx
│   └── ToastContainer.tsx
├── constants/index.ts
├── hooks/
│   ├── useAuth.ts
│   ├── useMediaQuery.ts
│   ├── useSessions.ts
│   └── useYouTubePlayer.ts
├── store/
│   └── useAppStore.ts       # Zustand store
├── types/index.ts
└── utils/
    ├── grid.ts
    ├── storage.ts           # IndexedDB abstraction
    └── youtube.ts           # URL parsing & validation
public/
├── auth/callback.html       # OAuth redirect target
├── icons/                   # PWA icons
└── manifest.json            # (generated by vite-plugin-pwa)
```

---

## License

MIT
