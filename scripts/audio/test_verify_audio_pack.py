#!/usr/bin/env python3
"""Unit tests for verify_audio_pack.py using synthetic runtime fixtures.

Zero audio files are committed to git; WAV/MP3 fixtures are generated in a
temporary directory during test execution.
"""

from __future__ import annotations

import array
import json
import math
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
import wave
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import verify_audio_pack as vap  # noqa: E402

SAMPLE_RATE = 16000


def make_tone_pcm(duration_sec: float, freq_hz: float = 320.0, amp: float = 0.25) -> List[int]:
    """Generate a smooth audible speech-like tone burst with short fade-in/out."""
    n = int(round(duration_sec * SAMPLE_RATE))
    fade = min(int(0.015 * SAMPLE_RATE), max(1, n // 10))
    samples: List[int] = []
    for i in range(n):
        env = 1.0
        if i < fade:
            env = i / fade
        elif i >= n - fade:
            env = (n - 1 - i) / fade
        # Mix fundamental + harmonic so RMS/peak resemble voiced speech
        val = (
            0.7 * math.sin(2.0 * math.pi * freq_hz * i / SAMPLE_RATE)
            + 0.3 * math.sin(2.0 * math.pi * (freq_hz * 2.1) * i / SAMPLE_RATE)
        )
        samples.append(int(max(-32767, min(32767, val * amp * env * 32767))))
    return samples


def make_silence_pcm(duration_sec: float) -> List[int]:
    return [0] * int(round(duration_sec * SAMPLE_RATE))


def write_wav(path: Path, samples: List[int]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    arr = array.array("h", samples)
    if sys.byteorder != "little":
        arr.byteswap()
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(arr.tobytes())


def build_synthetic_pack(root: Path, *, silent_clip: str = "") -> Tuple[Dict, Dict]:
    """Build a small fixture pack mimicking rhymes sprite + animals + 2 P1 clips."""
    rhymes_key = "assets/voice/test/rhymes.mp3"
    animals_key = "assets/sfx/animals.mp3"
    p1_keys = {
        "num-1": "assets/voice/test/p1/num-1.mp3",
        "goodnight": "assets/voice/test/p1/goodnight.mp3",
    }

    # Layout: twinkle (0.00..1.20), gap 0.50, humpty (1.70..2.60), gap 0.50, head (3.10..3.50)
    sprite_pcm = (
        make_tone_pcm(1.20, 260.0)
        + make_silence_pcm(0.50)
        + make_tone_pcm(0.90, 310.0)
        + make_silence_pcm(0.50)
        + make_tone_pcm(0.40, 360.0)
    )
    write_wav(root / rhymes_key, sprite_pcm)
    write_wav(root / animals_key, make_tone_pcm(0.80, 440.0))

    if silent_clip == "num-1":
        write_wav(root / p1_keys["num-1"], make_silence_pcm(0.45))
    else:
        write_wav(root / p1_keys["num-1"], make_tone_pcm(0.45, 340.0))
    write_wav(root / p1_keys["goodnight"], make_tone_pcm(0.95, 290.0))

    contract = {
        "versionPrefix": "assets/voice/test/",
        "objectKeys": {
            "rhymesSprite": rhymes_key,
            "animalsSprite": animals_key,
            "p1ClipsPrefix": "assets/voice/test/p1/",
        },
        "allowedObjectKeys": [rhymes_key, animals_key, *p1_keys.values()],
        "p1ClipKeys": p1_keys,
        "rhymeSegments": [
            {"id": "twinkle", "label": "Twinkle", "start": 0.0, "dur": 1.20},
            {"id": "humpty", "label": "Humpty", "start": 1.70, "dur": 0.90},
        ],
        "nameClips": {
            "head": {"start": 3.10, "dur": 0.40},
        },
    }
    manifest = {
        "rhymesSprite": {"objectKey": rhymes_key, "url": f"http://127.0.0.1/{rhymes_key}"},
        "animalsSprite": {"objectKey": animals_key, "url": f"http://127.0.0.1/{animals_key}"},
        "p1ClipsPrefix": "assets/voice/test/p1/",
        "p1ClipKeys": p1_keys,
        "p1ClipUrls": {k: f"http://127.0.0.1/{v}" for k, v in p1_keys.items()},
    }
    return (contract, manifest)


def make_mock_http(
    root: Path,
    etag_overrides: Optional[Dict[str, str]] = None,
    force_range_status: Optional[int] = None,
):
    counts: Dict[str, int] = {}
    lock = threading.Lock()
    overrides = etag_overrides or {}

    def fake_http(
        url: str,
        *,
        method: str = "GET",
        headers: Optional[Dict[str, str]] = None,
        timeout: float = 30.0,
    ) -> Tuple[int, Dict[str, str], bytes]:
        del timeout
        key = url.split("://", 1)[1].split("/", 1)[1].split("?", 1)[0]
        path = root / key
        if not path.is_file():
            return (404, {}, b"")
        data = path.read_bytes()
        etag = overrides.get(key, f'"etag-{len(data)}"')
        range_hdr = (headers or {}).get("Range")
        if method == "HEAD":
            with lock:
                counts[f"HEAD:{key}"] = counts.get(f"HEAD:{key}", 0) + 1
            return (
                200,
                {
                    "content-type": "audio/wav",
                    "accept-ranges": "bytes",
                    "content-length": str(len(data)),
                    "etag": etag,
                },
                b"",
            )
        if range_hdr and range_hdr.startswith("bytes="):
            with lock:
                counts[f"RANGE:{key}"] = counts.get(f"RANGE:{key}", 0) + 1
            if force_range_status is not None:
                return (force_range_status, {}, b"bad")
            start_s, end_s = range_hdr[6:].split("-", 1)
            start = int(start_s)
            end = min(int(end_s) if end_s else len(data) - 1, len(data) - 1)
            chunk = data[start : end + 1]
            return (
                206,
                {
                    "content-type": "audio/wav",
                    "accept-ranges": "bytes",
                    "content-range": f"bytes {start}-{end}/{len(data)}",
                    "content-length": str(len(chunk)),
                    "etag": etag,
                },
                chunk,
            )
        with lock:
            counts[f"GET:{key}"] = counts.get(f"GET:{key}", 0) + 1
        return (
            200,
            {
                "content-type": "audio/wav",
                "accept-ranges": "bytes",
                "content-length": str(len(data)),
                "etag": etag,
            },
            data,
        )

    return (fake_http, counts)


@unittest.skipUnless(
    shutil.which("ffmpeg") and shutil.which("ffprobe"),
    "ffmpeg/ffprobe required for audio regression unit tests",
)
class AudioPackVerifierTests(unittest.TestCase):
    def test_valid_fixture_pack_passes_full_and_renders_table(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertTrue(report["ok"], vap.render_markdown_report(report))
            self.assertEqual(len(report["objects"]), 4)
            self.assertEqual(len(report["segments"]), 5)
            md = vap.render_markdown_report(report)
            self.assertIn("PASS", md)
            self.assertIn("`twinkle`", md)
            self.assertIn("`humpty`", md)
            self.assertIn("`head`", md)
            self.assertIn("`num-1`", md)

    def test_shifted_offset_fails_timing_and_boundary_checks(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            # Deliberately shift `humpty` forward by +0.25s into speech/post-gap
            contract["rhymeSegments"][1]["start"] = 1.95
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertFalse(report["ok"])
            humpty = next(s for s in report["segments"] if s["item_id"] == "humpty")
            self.assertFalse(humpty["ok"])
            joined = " ".join(humpty["reasons"])
            self.assertTrue(
                "boundary not in silence" in joined
                or "start offset delta" in joined
                or "pre-start bleed" in joined,
                f"unexpected failure reasons: {humpty['reasons']}",
            )

    def test_shifted_offset_into_silence_gap_fails(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            # Deliberately shift `head` earlier by -0.28s into preceding silence gap
            contract["nameClips"]["head"]["start"] = 2.82
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertFalse(report["ok"])
            head = next(s for s in report["segments"] if s["item_id"] == "head")
            self.assertFalse(head["ok"])
            joined = " ".join(head["reasons"])
            self.assertIn("leading silence", joined)

    def test_silent_p1_clip_fails(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root, silent_clip="num-1")
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertFalse(report["ok"])
            num1 = next(s for s in report["segments"] if s["item_id"] == "num-1")
            self.assertFalse(num1["ok"])
            self.assertTrue(any("rms" in r for r in num1["reasons"]))

    def test_overlapping_segments_fail_layout(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            contract["rhymeSegments"][0]["dur"] = 1.90  # overlaps humpty at 1.70
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertFalse(report["ok"])
            self.assertTrue(any("overlap" in err for err in report["layoutErrors"]))

    def test_missing_manifest_key_fails(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            del manifest["p1ClipUrls"]["goodnight"]
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="full",
                objects_dir=root,
                use_cache=False,
            )
            self.assertFalse(report["ok"])
            self.assertTrue(any("goodnight" in e for e in report["manifestErrors"]))

    def test_http_range_206_cache_reuse_and_etag_invalidation(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / "pack"
            cache_dir = Path(td) / "cache"
            contract, manifest = build_synthetic_pack(root)
            fake_http, counts = make_mock_http(root)

            with mock.patch.object(vap, "http_request", side_effect=fake_http):
                first = vap.verify_pack(
                    contract=contract,
                    manifest=manifest,
                    mode="full",
                    cache_dir=cache_dir,
                    use_cache=True,
                )
                self.assertTrue(first["ok"], vap.render_markdown_report(first))
                self.assertEqual(first["cacheHits"], 0)
                self.assertEqual(first["cacheMisses"], 4)
                rhymes_obj = next(o for o in first["objects"] if o["logicalId"] == "rhymesSprite")
                self.assertEqual(rhymes_obj["rangeStatus"], 206)

                # Second run must reuse cached downloads (zero additional GETs)
                counts.clear()
                second = vap.verify_pack(
                    contract=contract,
                    manifest=manifest,
                    mode="full",
                    cache_dir=cache_dir,
                    use_cache=True,
                )
                self.assertTrue(second["ok"], vap.render_markdown_report(second))
                self.assertEqual(second["cacheHits"], 4)
                self.assertEqual(second["cacheMisses"], 0)
                get_calls = [k for k in counts if k.startswith("GET:")]
                self.assertEqual(get_calls, [], f"expected zero GETs on cache hit, got {get_calls}")

            # Changing ETag on one object invalidates only that object's cache entry
            num1_key = contract["p1ClipKeys"]["num-1"]
            fake_http_v2, counts_v2 = make_mock_http(root, etag_overrides={num1_key: '"etag-v2"'})
            with mock.patch.object(vap, "http_request", side_effect=fake_http_v2):
                third = vap.verify_pack(
                    contract=contract,
                    manifest=manifest,
                    mode="full",
                    cache_dir=cache_dir,
                    use_cache=True,
                )
                self.assertTrue(third["ok"], vap.render_markdown_report(third))
                self.assertEqual(third["cacheHits"], 3)
                self.assertEqual(third["cacheMisses"], 1)
                self.assertEqual(
                    [k for k in counts_v2 if k.startswith("GET:")],
                    [f"GET:{num1_key}"],
                )

    def test_range_non_206_fails(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / "pack"
            contract, manifest = build_synthetic_pack(root)
            fake_http, _ = make_mock_http(root, force_range_status=200)
            with mock.patch.object(vap, "http_request", side_effect=fake_http):
                report = vap.verify_pack(
                    contract=contract,
                    manifest=manifest,
                    mode="smoke",
                    use_cache=False,
                )
                self.assertFalse(report["ok"])
                self.assertTrue(
                    any("expected HTTP 206" in r for o in report["objects"] for r in o["reasons"])
                )

    def test_smoke_mode_checks_only_subset(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            contract, manifest = build_synthetic_pack(root)
            report = vap.verify_pack(
                contract=contract,
                manifest=manifest,
                mode="smoke",
                objects_dir=root,
                use_cache=False,
            )
            self.assertTrue(report["ok"], vap.render_markdown_report(report))
            self.assertEqual(len(report["objects"]), 2)
            ids = {s["item_id"] for s in report["segments"]}
            self.assertEqual(ids, {"twinkle", "head", "num-1"})

    def test_export_contract_matches_shared_content_pack(self) -> None:
        repo_root = Path(__file__).resolve().parents[2]
        proc = subprocess.run(
            ["node", "--experimental-strip-types", str(repo_root / "scripts/audio/export_contract.mjs")],
            capture_output=True,
            text=True,
            check=True,
        )
        data = json.loads(proc.stdout)
        self.assertEqual(len(data["allowedObjectKeys"]), 65)
        self.assertEqual(len(data["p1ClipKeys"]), 63)
        self.assertEqual(len(data["rhymeSegments"]), 12)
        self.assertEqual(len(data["nameClips"]), 24)


if __name__ == "__main__":
    unittest.main()
