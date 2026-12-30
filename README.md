# Aru Valley

An explorable, offline-first learning world for toddlers — real-life routines + early academia. Built with my kid; every feature earns its place with real usage evidence.

Engine is open source (**MIT**). Content packs, family photos/voices, child data, and secrets are **never** stored in this repository.

## Architecture Summary

```
aaravs-little-world/
├── apps/web/         # Vite + React + TypeScript offline-first PWA shell
├── workers/api/      # Cloudflare Worker (Hono API + Static Assets hosting)
├── packages/shared/  # Shared TypeScript types & canonical Top-10 place definitions
└── docs/             # Product spec (spec-v1.md) & Cloudflare infra (infra.md)
```

- **Unified Cloudflare Worker + Static Assets (`aaravs-little-world`)**: Serves the built PWA (`apps/web/dist`) directly from Cloudflare's edge with SPA fallback (`not_found_handling: "single-page-application"`) and routes `/api/*` to the Hono Worker (`workers/api`). Same-origin eliminates CORS overhead and keeps free-tier usage minimal.
- **Data bindings (Cloudflare Free Tier)** — repository and Cloudflare resource names (`aaravs-little-world*`) remain unchanged for now to avoid breaking deploys/bindings (follow-up if a repo rename is wanted):
  - `DB` (D1 `aaravs-little-world`): child profiles and batched events (P2/P3)
  - `CONTENT_BUCKET` (R2 `aaravs-little-world-content`): private content packs & signed family media (never in git)
  - `CONFIG_KV` (KV `aaravs-little-world-config`): content versions & feature flags
- **Offline-first PWA & Between-Session Updates**:
  - Production builds emit `/sw.js` with a content-hashed precache list of the entire app shell.
  - Navigation and shell assets are served cache-first from the active version's cache, so airplane-mode reloads work instantaneously after the first load.
  - Updates **never** swap mid-game: a newly deployed Service Worker precaches in the background and waits quietly until the session closes (`pagehide` / app exit), automatically serving the new version on the next launch with zero manual action.
- **Kid UX & Child Privacy (COPPA by design)**:
  - No scores, timers, losing states, or background/ambient music.
  - Full-screen landscape dock with minimal text.
  - Zero third-party analytics or ad SDKs.

## Local Development

### Prerequisites

- Node.js `>= 22`
- pnpm `12.x` (`corepack enable && corepack prepare pnpm@12.30.1 --activate`)

### Setup & Run

```bash
pnpm install
cp .env.example .env

# Run web dev server (http://localhost:5173) and API Worker (http://127.0.0.1:8787) together
pnpm dev
```

### Verification Commands

```bash
pnpm typecheck   # TypeScript strict check across shared, web (app + SW), and api
pnpm lint        # ESLint flat config
pnpm test:unit   # Vitest unit tests across all workspaces
pnpm build       # Production build (apps/web + SW generation + wrangler dry-run bundle)
pnpm budget      # Gzipped JS/CSS/shell bundle-size budget check
pnpm test:e2e    # Playwright Chromium: home load, installability, offline reload, between-session update
```

## Deployment (Cloudflare)

### Automated (GitHub Actions)

Configure two repository secrets in GitHub (`Settings -> Secrets and variables -> Actions`):

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` (scoped to Workers Scripts Edit, D1 Edit, R2 Edit, KV Edit)

Once configured:
- **Pull requests** deploy a Cloudflare Workers Preview (`wrangler preview --name pr-<number>`) and smoke-check `/api/health`.
- **Merges to `main`** deploy production (`wrangler deploy`) automatically.

### Manual Deploy

```bash
pnpm build
pnpm --filter @alw/api deploy
```

## Contributing & Agent Workflow

See [AGENTS.md](./AGENTS.md) and [CONTRIBUTING.md](./CONTRIBUTING.md).
