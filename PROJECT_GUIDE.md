# Read Later — Project Guide

**Folder:** `C:\vibe_coding_projects\read-later`  
**Product:** Read Later (save for later, read, watch, or listen when time is available)  
**Updated:** 15 December 2026

> Product direction and MVP scope: [docs/PRODUCT_DECISIONS.md](docs/PRODUCT_DECISIONS.md). This guide describes what is currently implemented; the product decision doc defines what to keep in the focused MVP and what to defer.

## What we are building

Read Later is a personal queue for useful things people find while using YouTube, LinkedIn, X, Chrome, and other apps. A user saves a link now, then chooses a suitable time to read, watch, or listen later. It is designed to work on phones, tablets, and desktop browsers, with installable PWA support.

The app should make it easy to answer: “I have a little time now—what saved item fits?” The focused MVP uses a time picker, active queue, and simple completion tracking across signed-in devices.

## User journeys

1. **Sign in or create an account.** Email and password and Google sign-in are provided through Supabase Auth. New email accounts may need to confirm their email before signing in.
2. **Enter the app.** There is no preference onboarding; signing in takes the user directly to Home.
3. **Save something.** Add a link, edit its title, choose Read, Watch, or Listen, set an estimated duration, and optionally add a topic or note.
4. **Choose what fits.** Home accepts any available time, filters by content type, sorts fitting items best-fit first, and shows a weekly completion count.
5. **Manage the queue.** Queue searches and filters active/completed items. Profile shows identity, password reset, install help, and sign out.
6. **Install.** First authenticated opening shows an install prompt; Profile keeps install help available. Native prompt or device instructions depend on browser support.

## Current implementation

| Area | Implemented now | Still to build or confirm |
| --- | --- | --- |
| Authentication | Supabase email/password, Google OAuth, password reset, email confirmation messaging | Verify provider settings and redirect URLs in Supabase for each deployed domain |
| Authentication | Supabase email/password and Google sign-in; direct Home entry without onboarding | Verify production redirect URLs; add reset-password completion handling if needed |
| Saved items | Supabase save and duplicate handling; optional topic/note; estimated duration and content type | Apply migration 0003 to add completion timestamp and optional topic; add share-target capture and metadata enrichment later |
| Home | Custom available-time input, quick choices, type filter, best-fit suggestions, done action, weekly count, first-open install prompt | Refine empty states and add unit/component/browser coverage |
| Queue | Active/completed views, title/source search, type filter, mark done/reopen, open original source | Add queue pagination only if item volume requires it |
| Profile | Identity, email/password reset email, install help, sign out | Make device-specific install flow more complete |
| Responsive shell | Desktop sidebar, touch bottom navigation, centered Add action, modal/sheet save form, saved confirmation | Verify real-device share-target and touch layouts |
| PWA | Manifest share target, service worker POST receiver, one-time IndexedDB handoff, install popup/help, and app shell cache | Incoming sharing still needs real installed-device verification; support varies by OS/browser |

The app opens source links on their original platforms. It does not host an article reader, video player, or audio player. The saved time estimate and content type help the user choose what to open elsewhere.

The current title suggestion is derived from the URL path. The app does not fetch a page to verify that it exists or extract Open Graph metadata. Duplicate detection checks the normalized URL for the signed-in user in Supabase.

## Technology

- **Frontend:** React 19, TypeScript, Vite 7
- **Authentication and database:** Supabase Auth and Postgres via `@supabase/supabase-js`
- **Styles:** CSS files in `src/`
- **PWA:** Web App Manifest and a small custom service worker; no PWA plugin is used
- **Hosting requirement for installation:** HTTPS on a deployed site. A phone connecting to a development server by a plain HTTP LAN IP cannot use the native PWA install prompt.

## Data and privacy model

### `saved_items`

Each row belongs to one Supabase Auth user and stores:

- URL and title
- Category and content type (`read`, `watch`, or `listen`)
- Estimated minutes and optional note
- Optional reminder timestamp
- Creation timestamp
- Optional completion timestamp (`completed_at`); null means active

The database has a unique constraint on `(user_id, url)` and row-level security policies so users can manage their own rows.

### `user_settings`

One row per user stores free-time slots, categories, the push-enabled preference, and the last update time. Row-level security limits access to that user's own row. These settings sync between devices when the user signs in.

### Device-local values

The PWA install/dismissal state is stored in that browser's local storage. It is device-specific and does not sync. Older onboarding values may also be read from local storage for migration into `user_settings`.

No API secrets belong in the frontend. `.env` is ignored by Git; `.env.example` documents the variable names only.

## Supabase setup

Set these values in the project-root `.env` file:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Apply the SQL migrations in order using the Supabase SQL editor or migration tooling:

1. `supabase/migrations/0001_saved_items.sql`
2. `supabase/migrations/0002_user_settings.sql`
3. `supabase/migrations/0003_mvp_item_lifecycle.sql`

Migration 0003 adds `completed_at`, makes the topic/category optional, and adds the queue/completion index. The project owner confirmed this migration is already applied to the configured Supabase project.

The second migration drops and recreates its settings policy so it can be rerun if that policy already exists. The first migration creates its saved-items policy without a preceding drop; if rerunning it reports that the policy already exists, keep the existing correct policy or make the migration idempotent before rerunning.

Email sending is configured in Supabase Auth. The project owner reported that custom Gmail SMTP is configured; credentials are not recorded here. Email sign-up now passes `https://readlater-dusky.vercel.app/` as its confirmation redirect. In Supabase Auth → URL Configuration, set the Site URL to this production URL and include it in the Redirect URLs allow list. The confirmation email template should use Supabase's `{{ .ConfirmationURL }}` variable so the configured redirect is honored. Google sign-in additionally needs Google OAuth credentials and matching Supabase redirect URLs.

## Run and build

From PowerShell in the project folder:

```powershell
npm install
npm run dev
npm run build
npm test
npm run preview
```

`npm run build` runs TypeScript checks and creates the production bundle. `npm test` runs the built-in Node test suite for picker and weekly-count rules.

## Project file guide

### Root

- `package.json` — dependencies and `dev`, `build`, and `preview` commands.
- `package-lock.json` — pinned dependency resolution.
- `index.html` — browser entry document, app title, theme color, manifest, and Apple home-screen icon declaration.
- `vite.config.ts` — Vite and React plugin setup.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` — TypeScript compiler configuration.
- `.env` — local Supabase settings; private and Git-ignored.
- `.env.example` — safe template showing required environment variable names.
- `.gitignore` — excludes dependencies, build output, environment files, and TypeScript build info.

### `src/`

- `main.tsx` — React entry point, global styles, deferred native install-prompt capture, and service-worker registration.
- `App.tsx` — authentication screens and session restoration; sends signed-in users to the app.
- `Dashboard.tsx` — shared shell, page routing, saved-item CRUD, queue filters, completion, and save modal.
- `HomeWorkspace.tsx` — time picker, fitting recommendations, weekly count, and first-open install prompt.
- `ProfileWorkspace.tsx` — identity, password reset, install help, and sign out.
- `utils/supabase.ts` — Supabase client created from the two Vite environment variables.
- `styles.css` — base and sign-in/onboarding styles.
- `review.css` — saved-link review and form styles.
- `dashboard.css` — shared dashboard, sidebar, queue, and modal styles.
- `dashboard-overrides.css` — interaction, Home, responsive, and install-banner styles.
- `state.css` — loading, empty, offline, and error-state styles.
- `vite-env.d.ts` — Vite types and the deferred PWA install event type.

### `public/`

- `manifest.webmanifest` — PWA name, start URL, display mode, colors, icons, and incoming share target.
- `sw.js` — service worker that caches the app shell and same-origin assets and receives share-target POSTs.
- `icons/icon-192.png` and `icons/icon-512.png` — install icons.
- `icons/apple-touch-icon.png` — iOS home-screen icon.

Offline caching does not make Supabase-backed sign-in, settings, or queue updates work without a connection. There is no offline write queue yet.

### `supabase/migrations/`

- `0001_saved_items.sql` — saved-items table, uniqueness, and row-level security.
- `0002_user_settings.sql` — per-user settings table and row-level security.

### Generated/ignored folders

- `node_modules/` — installed packages; recreate with `npm install`.
- `dist/` — production build output; recreate with `npm run build`.

## Known product gaps and next build steps

1. Verify responsive layout, save lifecycle, and first-open install prompt in a browser/device matrix.
2. Test incoming share target on an installed Android PWA and supported desktop Chromium; verify manual paste fallback on iOS.
3. Add component and end-to-end coverage where needed; current `npm test` covers picker and weekly-count rules.
4. Add metadata extraction only after core flow validation. Follow [docs/BUILD_BACKLOG.md](docs/BUILD_BACKLOG.md) for remaining tasks.

