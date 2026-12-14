# Read Later

Read Later is a personal queue for links you want to read, watch, or listen to when you have time. Enter the minutes available and the app surfaces saved items that fit.

## MVP features

- Save links with a title, content type, estimated time, and optional topic or note.
- Find a best-fit item for any available time.
- Search and filter an active/completed queue; mark items done and reopen them.
- Sync saved items across signed-in devices with Supabase.
- Install as a PWA and receive shared links on supported platforms.

## Run locally

Requirements: Node.js and an existing Supabase project.

1. Copy `.env.example` to `.env` and set the Supabase project URL and publishable key.
2. Apply the SQL files under `supabase/migrations/` to the Supabase project in order.
3. Install dependencies and start Vite:

```powershell
npm install
npm run dev
```

The app uses Supabase Auth for email/password and Google sign-in. Configure the production and local redirect URLs in Supabase Auth.

## Build and tests

```powershell
npm test
npm run build
```

`npm test` runs the Node built-in tests for picker ranking and weekly completion calculations. `npm run build` runs TypeScript checks and creates the Vite production bundle.

## PWA notes

PWA installation requires HTTPS in production. Incoming share-sheet support depends on the device/browser and requires installation. On platforms without PWA share-target support, paste a link into the app.

See [PROJECT_GUIDE.md](PROJECT_GUIDE.md), [docs/PRODUCT_DECISIONS.md](docs/PRODUCT_DECISIONS.md), and [docs/BUILD_BACKLOG.md](docs/BUILD_BACKLOG.md) for implementation and product details.
