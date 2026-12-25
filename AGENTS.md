# AGENTS.md — Aarav's Little World

Shared contract for all agents (Baymax, Antigravity, humans). The repo is the shared brain.

## Product
Explorable learning world for toddlers: real-life routines + early academia.
Top 10 proven places (usage data, Dec 2026): Nursery Rhymes, Go Fishing, School Day (routine builder), Memory Match, Spinning Globe, Sleepy Stars, Write Letters, Sink or Float, Picture Puzzle, Read Words.
New features graduate from experiments only with usage evidence.

## Stack (free tier first)
TypeScript + Vite + React PWA. Cloudflare Pages/Workers, Hono API, D1, R2, KV. GitHub Actions CI/CD.
No new paid service without Manoj's approval.

## Rules
- Engine open source (MIT). Content packs, family photos/voices, child data: NEVER in this repo.
- No secrets in git. .env.example shows shape only.
- Child privacy: parent account owns data, COPPA consent at onboarding, no third-party analytics/ads SDKs, own event pipeline only, deletion + retention limits.
- Kid UX: no scores/timers/losing, no background/ambient music, real recorded voice over robotic TTS, voice sequencing (name finishes, then sound alone), leaving a place stops all its audio, full-screen landscape, minimal on-screen text.
- Updates swap between sessions, never mid-game. Offline-first: full app usable in airplane mode after first load.

## Collaboration
Baymax: architecture, product/learning design, specs, tickets, PR review, usage analysis.
Antigravity: implementation, tests, local run, Cloudflare provisioning via its connection.
Manoj: product gates (scope, auth/privacy, schema migrations, costs, licensing, releases to other families). Not a merge bottleneck.
- Work from GitHub issues labelled ready. One agent per branch/file area.
- No direct pushes to main, no force-push. Branch + PR always.
- Merge: regression suite green + other-agent review approval. Either agent may merge (squash). No self-approval.
- Regression suite: typecheck, lint, unit, Playwright E2E per game, offline/service-worker test, audio-sequencing contract tests, analytics/content schema validation, visual snapshots, bundle budget, preview smoke test.
- Every bug found by a real kid becomes a regression test.
