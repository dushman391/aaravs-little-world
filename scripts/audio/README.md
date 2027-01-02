# Automated Audio Regression Suite (`scripts/audio`)

Browser E2E tests cannot hear audio; this suite decodes the actual voice pack
with `ffmpeg`/`ffprobe` and verifies every allowlisted object, sprite segment,
and P1 clip for audibility, trimming, silence-gap boundaries, and exact timing.

Zero audio files are committed to git. Runtime unit-test fixtures are generated
synthetically inside a temporary directory.

## Smart CI Trigger Matrix (`.github/workflows/audio-regression.yml`)

| Trigger | Mode | What runs |
| --- | --- | --- |
| PR touching voice-pack paths (`packages/shared/src/contentPack.ts`, `packages/shared/src/index.ts`, `workers/api/src/voicePack.ts`, `workers/api/src/index.ts`, `apps/web/src/content/**`, `apps/web/src/places/nursery-rhymes/rhymeAudioController.ts`, `scripts/audio/**`, `.github/workflows/audio-regression.yml`) | `full` | Python unit tests (incl. shifted-offset, silence, bleed, overlap, Range 206, cache hit) + all 65 allowlisted objects + 12 rhymes + 24 name clips + 63 P1 clips + animals SFX |
| Ordinary code PR (outside voice-pack paths) | `smoke` | Manifest shape (all 65 keys/URLs) + Range 206 + `twinkle` + `head` + `num-1` decode (cached) |
| Docs-only PR (`*.md`, `docs/**`) | `skip` | Explicit skipped status job (zero `ffmpeg` install or downloads) |
| Push to `main` touching voice-pack paths | `full` | Full suite against production manifest |
| Nightly cron (`0 11 * * *` UTC) | `full` | Full suite against production manifest |
| Manual `workflow_dispatch` | `full` or `smoke` | Configurable `manifest_url`, `mode`, `force_refresh` |

## Caching & Parallelism

- Downloaded objects are stored in `.audio-cache/` (gitignored locally; persisted
  in CI via `actions/cache@v4`, never uploaded as artifacts).
- Cache validity checks `ETag`, `Content-Length`, and `SHA-256` per object key:
  unchanged objects are never re-downloaded, and P1 clips reuse cached decoded
  metrics when decoder version and silence threshold are unchanged.
- Sprite offsets are always re-verified against cached audio when `contentPack.ts`
  changes.
- Per-object checks run in parallel (`--workers 8`).

## Optional STT Spot-Check (`--stt`)

Passing `--stt` runs an offline `faster-whisper` (`tiny.en`) check verifying the
`twinkle` segment transcribes containing `"twinkle"` **only if** `faster-whisper`
is already installed locally. It is skipped by default in CI because installing
Whisper + downloading its model would add ~500 MB–1 GB and exceed the <2 min
target.

## Local Usage

```bash
# Unit tests (synthetic runtime fixtures; proves shifted offset fails)
python3 -m unittest discover -s scripts/audio -v

# Export contract JSON directly from packages/shared/src/contentPack.ts
node --experimental-strip-types scripts/audio/export_contract.mjs > /tmp/voice-contract.json

# Verify live production voice pack (cached in .audio-cache/)
python3 scripts/audio/verify_audio_pack.py \
  --contract /tmp/voice-contract.json \
  --manifest-url https://aaravs-little-world.aaravs-little-world.workers.dev/api/voice-pack/manifest \
  --mode full \
  --cache-dir .audio-cache \
  --workers 8
```
