# CodeWrapped

**CodeWrapped** turns your GitHub activity into an interactive, editorial year-in-code story — complete with real-time 3D WebGL scenes, animated analytics, and downloadable social posters.

Live deployment: https://git-hub-wrap-x3xb.vercel.app

---

## Features

- **Read-Only GitHub OAuth**: Authenticates via GitHub OAuth (`read:user` scope only — no repository write permissions) using PKCE and AES-256-GCM encrypted `HttpOnly` session cookies (`jose`).
- **11-Chapter Interactive Story**:
  1. **Welcome** — Personalized year-in-code cover
  2. **Year in Numbers** — Contribution volume & activity heatmap
  3. **Coding Rhythm** — Monthly cadence & longest streak
  4. **Peak Moment** — Highest-activity day radar pulse
  5. **Developer Identities** — Adaptive identity & language stack reveal
  6. **Biggest Project** — Flagship repository spotlight
  7. **Open Source** — External repository & community contributions
  8. **Unexpected Discovery** — Architectural pattern & insight scene
  9. **Coding DNA** — 5-dimension activity fingerprint with animated bars
  10. **Annual Honor** — Real-time Three.js 3D Orbital Code Vortex (`THE CONSISTENCY CHAMPION`)
  11. **Developer Portrait** — Single-viewport summary with animated metallic orbit & count-up metrics
- **Export & Share**: Downloadable PNG posters (`1200×630` landscape, `1080×1350` portrait, `1080×1920` story) and individual slide PNGs, plus durable `/share/[id]` links backed by Upstash Redis REST.
- **Built-in UI Preview**: Browse all screens with sample fixture data at `/preview` without needing OAuth credentials.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **3D & Motion**: Three.js (`MeshPhysicalMaterial`, `CatmullRomCurve3`, `PMREMGenerator`), Framer Motion
- **Auth & Security**: `jose` (JWE/JWT encrypted cookies), PKCE OAuth, Redis-backed rate limiting
- **Storage**: Upstash Redis REST (`SHARE_KV_REST_API_URL` / `SHARE_KV_REST_API_TOKEN`) with `.data/` local dev fallback
- **Testing**: Vitest

---

## Getting Started

### 1. Install dependencies

```sh
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```sh
cp .env.example .env.local
```

Generate a 32-byte base64url encryption key:

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("base64url"))'
```

Fill in `.env.local`:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Canonical origin (e.g. `http://localhost:3000` or your Vercel URL) |
| `GITHUB_CLIENT_ID` | GitHub OAuth App / GitHub App Client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App / GitHub App Client Secret |
| `TOKEN_ENCRYPTION_KEY` | 32-byte base64url key for OAuth state & session cookie encryption |
| `SHARE_KV_REST_API_URL` | Upstash Redis REST URL for durable share links & rate limiting |
| `SHARE_KV_REST_API_TOKEN` | Upstash Redis REST token |
| `CODEWRAPPED_DATA_DIR` | Optional local fallback directory (default `.data` in development) |

In your GitHub OAuth App / GitHub App settings, set the **Callback URL** to:

```text
<NEXT_PUBLIC_APP_URL>/api/auth/github/callback
```

### 3. Run locally

```sh
npm run dev
```

- **App**: `http://localhost:3000`
- **UI Preview Gallery**: `http://localhost:3000/preview`

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests |

---

## Project Structure

```text
app/            Next.js App Router pages & API routes (/api/auth/*, /api/github/*, /api/shares/*)
components/     UI components, story player, 3D scenes, export & poster renderers
server/         GitHub OAuth, data collection, analytics engine, story generator, Redis/file stores
shared/         Shared TypeScript types, presentation helpers, and preview fixtures
tests/          Vitest unit tests
```

---

## Privacy & Data Scope

- Collects your GitHub contribution calendar, public owned repository metadata/languages, and bounded public authored activity.
- Private repository metadata and source code are excluded.
- **Disconnect** clears your local session and cached collection; **Delete my data** removes your share links, clears cached data, attempts to revoke the OAuth grant, and clears the session cookie.
