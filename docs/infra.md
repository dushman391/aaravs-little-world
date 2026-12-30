# Aru Valley — Infra (desired state — Antigravity provisions via its Cloudflare connection)
- Cloudflare Pages/Workers project: aaravs-little-world (production from main, previews from PRs)
- D1 database: aaravs-little-world (events, profiles)
- R2 bucket: aaravs-little-world-content (private; content packs, photos via signed URLs)
- KV namespace: aaravs-little-world-config (content version, feature flags)
Report resource IDs in PR (IDs are not secrets). Tokens/secrets never in repo.
Free tier targets: Workers 100k req/day, D1 5GB/100k writes/day, R2 10GB zero egress.
Note: repository and Cloudflare resource names stay `aaravs-little-world*` for now to avoid breaking deploys/bindings; track any rename as a separate follow-up migration.
