# Aru Valley — V1 Spec

## Finish line
Top 10 places running on Cloudflare as installable PWA, child profile onboarded, events flowing to parent dashboard, one update shipped merge->iPad untouched.

## Requirements
1. Seamless updates: merge to main deploys via Cloudflare; service worker swaps version between sessions; content packs versioned in R2 update without code deploy.
2. Learning: skill graph (academia: phonics, numeracy, memory, spatial; real life: routine builder generalising School Day), adaptive difficulty, spaced repetition, mastery per child.
3. Side project: public repo, MIT engine, private content, architecture docs/ADRs.
4. Observability: own batched event pipeline Worker->D1, parent dashboard (opens, time, taps, attempts, success, mastery). No third-party SDKs.
5. Customisable: parent onboarding (passkey/magic link), child profile (name, age, language), device pairing QR/code, name-templated voice, private photos in R2 signed URLs.

## Auth
Public landing + waitlist. Parent account only login. Kid device paired token, revocable. Invite-only beta.

## Phases
P0 scaffold+CI+deploy. P1 PWA shell/offline + 3 games. P2 auth/profiles/pairing. P3 events/dashboard. P4 remaining games + routine builder. P5 Capacitor/App Store ($99/yr) when second family wants it.
