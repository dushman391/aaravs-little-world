#!/usr/bin/env python3
"""Automated audio regression verifier for Aru Valley voice packs.

Uses only Python 3.9+ standard library plus ffmpeg/ffprobe (zero pip installs).
Never commits or stores audio in git; downloads go to a local cache directory
keyed by object key, ETag, Content-Length, and SHA-256.
"""

from __future__ import annotations

import argparse
import array
import concurrent.futures
import dataclasses
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple

SAMPLE_RATE = 16000
FRAME_MS = 10
FRAME_SAMPLES = SAMPLE_RATE * FRAME_MS // 1000  # 160 samples per 10ms frame
FRAME_SEC = FRAME_MS / 1000.0
DECODER_VERSION = 1

DEFAULT_MANIFEST_URL = (
    "https://aaravs-little-world.aaravs-little-world.workers.dev/api/voice-pack/manifest"
)


@dataclasses.dataclass(frozen=True)
class Thresholds:
    min_rms_db: float = -38.0
    min_peak_db: float = -18.0
    silence_frame_db: float = -42.0
    boundary_max_db: float = -36.0
    min_active_fraction_rhyme: float = 0.25
    min_active_fraction_clip: float = 0.25
    max_leading_silence_rhyme: float = 0.22
    max_trailing_silence_rhyme: float = 0.28
    max_leading_silence_clip: float = 0.18
    max_trailing_silence_clip: float = 0.22
    offset_tolerance_sec: float = 0.12
    sprite_tail_tolerance_sec: float = 0.25
    max_edge_search_sec: float = 0.60


@dataclasses.dataclass
class SegmentResult:
    group: str
    item_id: str
    declared_start: float
    declared_dur: float
    measured_start: Optional[float]
    measured_end: Optional[float]
    rms_db: Optional[float]
    peak_db: Optional[float]
    active_fraction: Optional[float]
    lead_silence_sec: Optional[float]
    trail_silence_sec: Optional[float]
    before_boundary_db: Optional[float]
    after_boundary_db: Optional[float]
    http_status: Optional[int]
    range_status: Optional[int]
    cache_hit: bool
    ok: bool
    reasons: List[str] = dataclasses.field(default_factory=list)


@dataclasses.dataclass
class ObjectCheckResult:
    object_key: str
    logical_id: str
    role: str
    http_status: Optional[int]
    range_status: Optional[int]
    size_bytes: Optional[int]
    duration_sec: Optional[float]
    cache_hit: bool
    ok: bool
    path: Optional[Path] = None
    reasons: List[str] = dataclasses.field(default_factory=list)


def amp_to_db(amp: float) -> float:
    return 20.0 * math.log10(max(amp, 1e-12))


def compute_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def safe_cache_relpath(object_key: str) -> Path:
    parts = [p for p in object_key.split("/") if p]
    if not parts or any(p in (".", "..") for p in parts) or "\\" in object_key:
        raise ValueError(f"Unsafe object key for cache path: {object_key!r}")
    return Path(*parts)


def duration_range_for_p1_clip(clip_id: str) -> Tuple[float, float]:
    if clip_id.startswith("num-"):
        return (0.15, 1.50)
    if clip_id.startswith("color-"):
        return (0.15, 1.50)
    if clip_id.startswith("cheer-") or clip_id in ("welldone", "yay"):
        return (0.20, 2.50)
    if clip_id in ("goodnight", "shh", "byebye"):
        return (0.40, 3.00)
    if clip_id.startswith("card-"):
        return (0.15, 2.00)
    return (0.15, 5.00)


def run_ffprobe(path: Path) -> Dict[str, Any]:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe failed ({proc.returncode}): {proc.stderr.strip()}")
    data = json.loads(proc.stdout)
    streams = data.get("streams") or []
    audio_streams = [s for s in streams if s.get("codec_type") == "audio"]
    if not audio_streams:
        raise RuntimeError("No audio stream found by ffprobe")
    fmt = data.get("format") or {}
    raw_dur = fmt.get("duration") or audio_streams[0].get("duration")
    if raw_dur is None:
        raise RuntimeError("Missing audio duration in ffprobe output")
    duration = float(raw_dur)
    if not math.isfinite(duration) or duration <= 0:
        raise RuntimeError(f"Invalid audio duration from ffprobe: {raw_dur!r}")
    return {
        "duration": duration,
        "codec": audio_streams[0].get("codec_name", ""),
        "sample_rate": int(audio_streams[0].get("sample_rate") or 0),
        "channels": int(audio_streams[0].get("channels") or 0),
    }


def decode_pcm16_mono(path: Path, sample_rate: int = SAMPLE_RATE) -> array.array:
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(path),
        "-vn",
        "-ac",
        "1",
        "-ar",
        str(sample_rate),
        "-f",
        "s16le",
        "pipe:1",
    ]
    proc = subprocess.run(cmd, capture_output=True, check=False)
    if proc.returncode != 0:
        stderr = proc.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"ffmpeg decode failed ({proc.returncode}): {stderr}")
    raw = proc.stdout
    even_len = len(raw) - (len(raw) % 2)
    if even_len == 0:
        raise RuntimeError("ffmpeg produced empty PCM stream")
    samples = array.array("h")
    samples.frombytes(raw[:even_len])
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def compute_frame_rms_db(samples: array.array, frame_samples: int = FRAME_SAMPLES) -> List[float]:
    total = len(samples)
    if total == 0:
        return []
    out: List[float] = []
    for offset in range(0, total, frame_samples):
        chunk = samples[offset : offset + frame_samples]
        if not chunk:
            continue
        sq = 0
        for s in chunk:
            sq += s * s
        rms = math.sqrt(sq / len(chunk)) / 32768.0
        out.append(amp_to_db(rms))
    return out


def window_rms_peak_db(
    samples: array.array,
    start_sec: float,
    end_sec: float,
    sample_rate: int = SAMPLE_RATE,
) -> Tuple[float, float]:
    total = len(samples)
    i0 = max(0, min(total, int(round(start_sec * sample_rate))))
    i1 = max(i0, min(total, int(round(end_sec * sample_rate))))
    if i1 <= i0:
        return (-240.0, -240.0)
    sq = 0
    peak = 0
    for s in samples[i0:i1]:
        sq += s * s
        a = abs(s)
        if a > peak:
            peak = a
    n = i1 - i0
    rms = math.sqrt(sq / n) / 32768.0
    return (amp_to_db(rms), amp_to_db(peak / 32768.0))


def analyze_segment_in_pcm(
    *,
    group: str,
    item_id: str,
    samples: array.array,
    frame_db: Sequence[float],
    declared_start: float,
    declared_dur: float,
    is_sprite: bool,
    thresholds: Thresholds,
    duration_bounds: Optional[Tuple[float, float]] = None,
    http_status: Optional[int] = None,
    range_status: Optional[int] = None,
    cache_hit: bool = False,
) -> SegmentResult:
    reasons: List[str] = []
    total_dur = len(samples) / SAMPLE_RATE
    declared_end = declared_start + declared_dur

    if declared_start < 0 or declared_dur <= 0:
        reasons.append(f"invalid declared bounds ({declared_start:.3f}, {declared_dur:.3f})")
        return SegmentResult(
            group=group,
            item_id=item_id,
            declared_start=declared_start,
            declared_dur=declared_dur,
            measured_start=None,
            measured_end=None,
            rms_db=None,
            peak_db=None,
            active_fraction=None,
            lead_silence_sec=None,
            trail_silence_sec=None,
            before_boundary_db=None,
            after_boundary_db=None,
            http_status=http_status,
            range_status=range_status,
            cache_hit=cache_hit,
            ok=False,
            reasons=reasons,
        )

    if declared_end > total_dur + 0.05:
        reasons.append(
            f"segment exceeds audio duration ({declared_end:.2f}s > {total_dur:.2f}s)"
        )

    if duration_bounds is not None:
        min_d, max_d = duration_bounds
        if total_dur < min_d or total_dur > max_d:
            reasons.append(
                f"duration {total_dur:.2f}s outside expected range [{min_d:.2f}, {max_d:.2f}]s"
            )

    clamped_start = max(0.0, min(total_dur, declared_start))
    clamped_end = max(clamped_start, min(total_dur, declared_end))
    rms_db, peak_db = window_rms_peak_db(samples, clamped_start, clamped_end)

    f0 = max(0, min(len(frame_db), int(round(clamped_start / FRAME_SEC))))
    f1 = max(f0, min(len(frame_db), int(round(clamped_end / FRAME_SEC))))
    seg_frames = frame_db[f0:f1]

    if not seg_frames:
        reasons.append("empty frame range")
        active_fraction = 0.0
        lead_silence = clamped_end - clamped_start
        trail_silence = clamped_end - clamped_start
        first_active = None
        last_active = None
    else:
        active_indices = [
            idx for idx, val in enumerate(seg_frames) if val >= thresholds.silence_frame_db
        ]
        active_fraction = len(active_indices) / len(seg_frames)
        if not active_indices:
            first_active = None
            last_active = None
            lead_silence = len(seg_frames) * FRAME_SEC
            trail_silence = len(seg_frames) * FRAME_SEC
        else:
            first_active = active_indices[0]
            last_active = active_indices[-1]
            lead_silence = first_active * FRAME_SEC
            trail_silence = (len(seg_frames) - 1 - last_active) * FRAME_SEC

    if rms_db < thresholds.min_rms_db:
        reasons.append(f"rms {rms_db:.1f} dBFS < {thresholds.min_rms_db:.1f}")
    if peak_db < thresholds.min_peak_db:
        reasons.append(f"peak {peak_db:.1f} dBFS < {thresholds.min_peak_db:.1f}")

    is_rhyme = group == "rhyme"
    min_active = (
        thresholds.min_active_fraction_rhyme if is_rhyme else thresholds.min_active_fraction_clip
    )
    max_lead = (
        thresholds.max_leading_silence_rhyme if is_rhyme else thresholds.max_leading_silence_clip
    )
    max_trail = (
        thresholds.max_trailing_silence_rhyme if is_rhyme else thresholds.max_trailing_silence_clip
    )

    if active_fraction < min_active:
        reasons.append(f"active fraction {active_fraction:.2f} < {min_active:.2f}")
    if lead_silence > max_lead:
        reasons.append(f"leading silence {lead_silence:.2f}s > {max_lead:.2f}s")
    if trail_silence > max_trail:
        reasons.append(f"trailing silence {trail_silence:.2f}s > {max_trail:.2f}s")

    before_db: Optional[float] = None
    after_db: Optional[float] = None
    measured_start: Optional[float] = None
    measured_end: Optional[float] = None

    if first_active is not None and last_active is not None:
        measured_start = (f0 + first_active) * FRAME_SEC
        measured_end = (f0 + last_active + 1) * FRAME_SEC

    if is_sprite:
        max_search_frames = max(1, int(round(thresholds.max_edge_search_sec / FRAME_SEC)))

        # Boundary silence immediately outside declared start (unless at file origin)
        if declared_start >= 0.02:
            before_db, _ = window_rms_peak_db(
                samples, max(0.0, declared_start - 0.08), max(0.0, declared_start - 0.005)
            )
            if before_db > thresholds.boundary_max_db:
                reasons.append(
                    f"pre-start bleed / clipped start ({before_db:.1f} dBFS > "
                    f"{thresholds.boundary_max_db:.1f})"
                )

            # Expand left across contiguous active audio to detect clipped/shifted start
            if f0 > 0 and frame_db[f0 - 1] >= thresholds.silence_frame_db:
                walk = f0 - 1
                limit = max(0, f0 - max_search_frames)
                while walk > limit and frame_db[walk - 1] >= thresholds.silence_frame_db:
                    walk -= 1
                measured_start = walk * FRAME_SEC

        # Boundary silence immediately outside declared end (unless at EOF)
        if declared_end <= total_dur - 0.03:
            after_db, _ = window_rms_peak_db(
                samples, min(total_dur, declared_end + 0.005), min(total_dur, declared_end + 0.08)
            )
            if after_db > thresholds.boundary_max_db:
                reasons.append(
                    f"post-end bleed / clipped end ({after_db:.1f} dBFS > "
                    f"{thresholds.boundary_max_db:.1f})"
                )

            # Expand right across contiguous active audio to detect clipped/shifted end
            if f1 < len(frame_db) and frame_db[f1] >= thresholds.silence_frame_db:
                walk = f1
                limit = min(len(frame_db), f1 + max_search_frames)
                while walk < limit and frame_db[walk] >= thresholds.silence_frame_db:
                    walk += 1
                measured_end = walk * FRAME_SEC

        if measured_start is not None:
            delta_start = measured_start - declared_start
            if abs(delta_start) > thresholds.offset_tolerance_sec:
                reasons.append(
                    f"start offset delta {delta_start:+.2f}s exceeds "
                    f"±{thresholds.offset_tolerance_sec:.2f}s"
                )
        if measured_end is not None:
            delta_end = measured_end - declared_end
            if abs(delta_end) > thresholds.offset_tolerance_sec:
                reasons.append(
                    f"end offset delta {delta_end:+.2f}s exceeds "
                    f"±{thresholds.offset_tolerance_sec:.2f}s"
                )

    return SegmentResult(
        group=group,
        item_id=item_id,
        declared_start=declared_start,
        declared_dur=declared_dur,
        measured_start=measured_start,
        measured_end=measured_end,
        rms_db=rms_db,
        peak_db=peak_db,
        active_fraction=active_fraction,
        lead_silence_sec=lead_silence,
        trail_silence_sec=trail_silence,
        before_boundary_db=before_db,
        after_boundary_db=after_db,
        http_status=http_status,
        range_status=range_status,
        cache_hit=cache_hit,
        ok=len(reasons) == 0,
        reasons=reasons,
    )


def validate_segment_layout_no_overlap(
    segments: Sequence[Tuple[str, float, float]],
) -> List[str]:
    ordered = sorted(segments, key=lambda item: item[1])
    errors: List[str] = []
    for i in range(1, len(ordered)):
        prev_id, prev_start, prev_dur = ordered[i - 1]
        cur_id, cur_start, _ = ordered[i]
        prev_end = prev_start + prev_dur
        if prev_end > cur_start + 0.01:
            errors.append(
                f"overlap between {prev_id} (ends {prev_end:.2f}s) and "
                f"{cur_id} (starts {cur_start:.2f}s)"
            )
    return errors


def validate_manifest_against_contract(
    manifest: Dict[str, Any],
    contract: Dict[str, Any],
) -> Tuple[List[str], Dict[str, str]]:
    errors: List[str] = []
    key_to_url: Dict[str, str] = {}

    if not isinstance(manifest, dict):
        return (["manifest must be a JSON object"], key_to_url)

    expected_rhymes_key = contract["objectKeys"]["rhymesSprite"]
    expected_animals_key = contract["objectKeys"]["animalsSprite"]
    expected_prefix = contract["objectKeys"]["p1ClipsPrefix"]
    expected_p1: Dict[str, str] = contract["p1ClipKeys"]
    expected_allowed = set(contract["allowedObjectKeys"])

    rhymes = manifest.get("rhymesSprite")
    if not isinstance(rhymes, dict):
        errors.append("manifest.rhymesSprite missing or not an object")
    else:
        r_key = rhymes.get("objectKey")
        r_url = rhymes.get("url")
        if r_key != expected_rhymes_key:
            errors.append(
                f"rhymesSprite.objectKey mismatch: got {r_key!r}, expected {expected_rhymes_key!r}"
            )
        if not isinstance(r_url, str) or not r_url.startswith(("https://", "http://")):
            errors.append("rhymesSprite.url missing or not http(s)")
        elif isinstance(r_key, str):
            key_to_url[r_key] = r_url

    animals = manifest.get("animalsSprite")
    if not isinstance(animals, dict):
        errors.append("manifest.animalsSprite missing or not an object")
    else:
        a_key = animals.get("objectKey")
        a_url = animals.get("url")
        if a_key != expected_animals_key:
            errors.append(
                f"animalsSprite.objectKey mismatch: got {a_key!r}, expected {expected_animals_key!r}"
            )
        if not isinstance(a_url, str) or not a_url.startswith(("https://", "http://")):
            errors.append("animalsSprite.url missing or not http(s)")
        elif isinstance(a_key, str):
            key_to_url[a_key] = a_url

    if manifest.get("p1ClipsPrefix") != expected_prefix:
        errors.append(
            f"p1ClipsPrefix mismatch: got {manifest.get('p1ClipsPrefix')!r}, expected {expected_prefix!r}"
        )

    p1_keys = manifest.get("p1ClipKeys")
    p1_urls = manifest.get("p1ClipUrls")
    if not isinstance(p1_keys, dict):
        errors.append("manifest.p1ClipKeys missing or not an object")
    else:
        missing_p1 = sorted(set(expected_p1.keys()) - set(p1_keys.keys()))
        extra_p1 = sorted(set(p1_keys.keys()) - set(expected_p1.keys()))
        if missing_p1:
            errors.append(f"p1ClipKeys missing {len(missing_p1)} key(s): {missing_p1[:5]}")
        if extra_p1:
            errors.append(f"p1ClipKeys has {len(extra_p1)} unexpected key(s): {extra_p1[:5]}")
        for clip_id, exp_key in expected_p1.items():
            if clip_id in p1_keys and p1_keys[clip_id] != exp_key:
                errors.append(
                    f"p1ClipKeys[{clip_id}] mismatch: got {p1_keys[clip_id]!r}, expected {exp_key!r}"
                )

    if not isinstance(p1_urls, dict):
        errors.append("manifest.p1ClipUrls missing or not an object")
    else:
        for clip_id, exp_key in expected_p1.items():
            url = p1_urls.get(clip_id)
            if not isinstance(url, str) or not url.startswith(("https://", "http://")):
                errors.append(f"p1ClipUrls[{clip_id}] missing or not http(s)")
            else:
                key_to_url[exp_key] = url

    missing_allowed = sorted(expected_allowed - set(key_to_url.keys()))
    if missing_allowed:
        errors.append(
            f"manifest missing {len(missing_allowed)}/{len(expected_allowed)} allowlisted URLs: "
            f"{missing_allowed[:5]}"
        )

    return (errors, key_to_url)


class PackCache:
    """Thread-safe local object cache indexed by objectKey + ETag + size + sha256."""

    def __init__(self, cache_dir: Optional[Path]) -> None:
        self.cache_dir = cache_dir
        self.lock = threading.Lock()
        self.index_path = cache_dir / "index.json" if cache_dir else None
        self.entries: Dict[str, Dict[str, Any]] = {}
        if self.cache_dir and self.index_path and self.index_path.is_file():
            try:
                loaded = json.loads(self.index_path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict) and isinstance(loaded.get("entries"), dict):
                    self.entries = loaded["entries"]
            except Exception:
                self.entries = {}

    def lookup(
        self,
        object_key: str,
        *,
        etag: str,
        content_length: Optional[int],
    ) -> Optional[Tuple[Path, Dict[str, Any]]]:
        if not self.cache_dir:
            return None
        with self.lock:
            entry = self.entries.get(object_key)
        if not entry:
            return None
        file_path = self.cache_dir / safe_cache_relpath(object_key)
        if not file_path.is_file():
            return None
        actual_size = file_path.stat().st_size
        if content_length is not None and actual_size != content_length:
            return None
        if entry.get("size") != actual_size:
            return None
        if etag and entry.get("etag") and entry["etag"] != etag:
            return None
        if not etag and not content_length:
            return None
        sha = compute_sha256(file_path)
        if entry.get("sha256") != sha:
            return None
        return (file_path, dict(entry))

    def store(
        self,
        object_key: str,
        data: bytes,
        *,
        etag: str,
        duration_sec: Optional[float] = None,
        metrics: Optional[Dict[str, Any]] = None,
    ) -> Path:
        if not self.cache_dir:
            raise RuntimeError("Cache directory is not configured")
        dest = self.cache_dir / safe_cache_relpath(object_key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + f".tmp.{os.getpid()}.{threading.get_ident()}")
        tmp.write_bytes(data)
        tmp.replace(dest)
        sha = hashlib.sha256(data).hexdigest()
        with self.lock:
            self.entries[object_key] = {
                "sha256": sha,
                "size": len(data),
                "etag": etag,
                "duration_sec": duration_sec,
                "decoder_version": DECODER_VERSION,
                "metrics": metrics,
            }
        return dest

    def update_metadata(
        self,
        object_key: str,
        *,
        duration_sec: float,
        metrics: Optional[Dict[str, Any]] = None,
    ) -> None:
        if not self.cache_dir:
            return
        with self.lock:
            if object_key in self.entries:
                self.entries[object_key]["duration_sec"] = duration_sec
                self.entries[object_key]["decoder_version"] = DECODER_VERSION
                if metrics is not None:
                    self.entries[object_key]["metrics"] = metrics

    def save(self) -> None:
        if not self.cache_dir or not self.index_path:
            return
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        with self.lock:
            payload = {"schemaVersion": 1, "entries": self.entries}
            tmp = self.index_path.with_suffix(".json.tmp")
            tmp.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
            tmp.replace(self.index_path)


def http_request(
    url: str,
    *,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    timeout: float = 30.0,
) -> Tuple[int, Dict[str, str], bytes]:
    req_headers = {"User-Agent": "AruValley-AudioRegression/1.0"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, method=method, headers=req_headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status = int(resp.status)
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            body = b"" if method == "HEAD" else resp.read()
            return (status, resp_headers, body)
    except urllib.error.HTTPError as err:
        resp_headers = {k.lower(): v for k, v in err.headers.items()} if err.headers else {}
        body = err.read() if err.fp is not None and method != "HEAD" else b""
        return (int(err.code), resp_headers, body)


def fetch_json_manifest(manifest_url: str, timeout: float = 20.0) -> Dict[str, Any]:
    status, _, body = http_request(manifest_url, method="GET", timeout=timeout)
    if status != 200:
        raise RuntimeError(f"GET {manifest_url} returned HTTP {status}: {body[:200]!r}")
    return json.loads(body.decode("utf-8"))


def fetch_or_get_object(
    *,
    object_key: str,
    url: Optional[str],
    objects_dir: Optional[Path],
    cache: PackCache,
    use_cache: bool,
    check_range: bool,
    timeout: float,
    temp_dir: Path,
) -> Tuple[Path, Optional[int], Optional[int], bool, Optional[Dict[str, Any]]]:
    """Returns (local_path, http_status, range_status, cache_hit, cached_entry)."""
    if objects_dir is not None:
        local_path = objects_dir / safe_cache_relpath(object_key)
        if not local_path.is_file():
            raise FileNotFoundError(f"Fixture object missing: {local_path}")
        return (local_path, 200, None, True, None)

    if not url:
        raise ValueError(f"Missing signed URL for {object_key}")

    head_status, head_headers, _ = http_request(url, method="HEAD", timeout=timeout)
    if head_status != 200:
        raise RuntimeError(f"HEAD failed with HTTP {head_status}")

    etag = head_headers.get("etag", "").strip()
    raw_len = head_headers.get("content-length", "").strip()
    content_length = int(raw_len) if raw_len.isdigit() else None

    range_status: Optional[int] = None
    if check_range:
        r_status, r_headers, r_body = http_request(
            url, method="GET", headers={"Range": "bytes=0-63"}, timeout=timeout
        )
        range_status = r_status
        if r_status != 206:
            raise RuntimeError(
                f"Range probe expected HTTP 206, got HTTP {r_status} "
                f"(Accept-Ranges={head_headers.get('accept-ranges')!r})"
            )
        if "content-range" not in r_headers or len(r_body) == 0:
            raise RuntimeError("Range 206 response missing Content-Range or body")

    if use_cache:
        hit = cache.lookup(object_key, etag=etag, content_length=content_length)
        if hit is not None:
            path, entry = hit
            return (path, 200, range_status, True, entry)

    get_status, get_headers, body = http_request(url, method="GET", timeout=timeout)
    if get_status != 200:
        raise RuntimeError(f"GET failed with HTTP {get_status}")
    if len(body) == 0:
        raise RuntimeError("GET returned empty audio payload")
    actual_etag = get_headers.get("etag", etag).strip()

    if cache.cache_dir is not None:
        dest = cache.store(object_key, body, etag=actual_etag)
    else:
        dest = temp_dir / safe_cache_relpath(object_key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(body)

    return (dest, get_status, range_status, False, None)


def maybe_run_stt_twinkle(
    rhymes_path: Path,
    twinkle_seg: Dict[str, Any],
    temp_dir: Path,
) -> Dict[str, Any]:
    """Optional offline faster-whisper spot-check for Twinkle."""
    try:
        from faster_whisper import WhisperModel  # type: ignore
    except ImportError:
        return {
            "status": "skipped",
            "reason": "faster-whisper not installed (skipped in CI to stay fast & offline)",
        }

    clip_path = temp_dir / "twinkle_stt.wav"
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(rhymes_path),
        "-ss",
        str(twinkle_seg["start"]),
        "-t",
        str(twinkle_seg["dur"]),
        "-ac",
        "1",
        "-ar",
        "16000",
        str(clip_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        return {"status": "failed", "reason": f"ffmpeg extract failed: {proc.stderr.strip()}"}

    model = WhisperModel("tiny.en", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(str(clip_path), language="en")
    text = " ".join(s.text.strip() for s in segments).strip()
    ok = "twinkle" in text.lower()
    return {
        "status": "passed" if ok else "failed",
        "transcript": text,
        "reason": "" if ok else f"transcript did not contain 'twinkle': {text!r}",
    }


def metrics_from_cached_entry(
    entry: Optional[Dict[str, Any]],
    *,
    object_key: str,
    logical_id: str,
    thresholds: Thresholds,
    duration_bounds: Tuple[float, float],
) -> Optional[SegmentResult]:
    if not entry or entry.get("decoder_version") != DECODER_VERSION:
        return None
    m = entry.get("metrics")
    if not isinstance(m, dict):
        return None
    dur = float(m.get("duration_sec", 0.0))
    rms_db = float(m.get("rms_db", -240.0))
    peak_db = float(m.get("peak_db", -240.0))
    active_frac = float(m.get("active_fraction", 0.0))
    lead = float(m.get("lead_silence_sec", dur))
    trail = float(m.get("trail_silence_sec", dur))
    if m.get("silence_frame_db") != thresholds.silence_frame_db:
        return None

    reasons: List[str] = []
    min_d, max_d = duration_bounds
    if dur < min_d or dur > max_d:
        reasons.append(f"duration {dur:.2f}s outside expected range [{min_d:.2f}, {max_d:.2f}]s")
    if rms_db < thresholds.min_rms_db:
        reasons.append(f"rms {rms_db:.1f} dBFS < {thresholds.min_rms_db:.1f}")
    if peak_db < thresholds.min_peak_db:
        reasons.append(f"peak {peak_db:.1f} dBFS < {thresholds.min_peak_db:.1f}")
    if active_frac < thresholds.min_active_fraction_clip:
        reasons.append(
            f"active fraction {active_frac:.2f} < {thresholds.min_active_fraction_clip:.2f}"
        )
    if lead > thresholds.max_leading_silence_clip:
        reasons.append(
            f"leading silence {lead:.2f}s > {thresholds.max_leading_silence_clip:.2f}s"
        )
    if trail > thresholds.max_trailing_silence_clip:
        reasons.append(
            f"trailing silence {trail:.2f}s > {thresholds.max_trailing_silence_clip:.2f}s"
        )

    return SegmentResult(
        group="p1",
        item_id=logical_id,
        declared_start=0.0,
        declared_dur=dur,
        measured_start=lead,
        measured_end=max(lead, dur - trail),
        rms_db=rms_db,
        peak_db=peak_db,
        active_fraction=active_frac,
        lead_silence_sec=lead,
        trail_silence_sec=trail,
        before_boundary_db=None,
        after_boundary_db=None,
        http_status=200,
        range_status=None,
        cache_hit=True,
        ok=len(reasons) == 0,
        reasons=reasons,
    )


def verify_pack(
    *,
    contract: Dict[str, Any],
    manifest: Dict[str, Any],
    mode: str = "full",
    objects_dir: Optional[Path] = None,
    cache_dir: Optional[Path] = None,
    use_cache: bool = True,
    workers: int = 8,
    timeout: float = 30.0,
    thresholds: Thresholds = Thresholds(),
    run_stt: bool = False,
    range_all: bool = False,
) -> Dict[str, Any]:
    start_time = time.monotonic()
    temp_dir = Path(tempfile.mkdtemp(prefix="alw-audio-"))
    cache = PackCache(cache_dir if use_cache else None)

    manifest_errors, key_to_url = validate_manifest_against_contract(manifest, contract)
    object_results: List[ObjectCheckResult] = []
    segment_results: List[SegmentResult] = []
    layout_errors: List[str] = []
    stt_result: Dict[str, Any] = {"status": "skipped", "reason": "not requested (--stt not passed)"}

    rhymes_key: str = contract["objectKeys"]["rhymesSprite"]
    animals_key: str = contract["objectKeys"]["animalsSprite"]
    p1_clip_keys: Dict[str, str] = contract["p1ClipKeys"]
    rhyme_segments: List[Dict[str, Any]] = contract["rhymeSegments"]
    name_clips: Dict[str, Dict[str, float]] = contract["nameClips"]

    if manifest_errors:
        elapsed = time.monotonic() - start_time
        return {
            "ok": False,
            "mode": mode,
            "elapsedSec": round(elapsed, 2),
            "manifestErrors": manifest_errors,
            "layoutErrors": [],
            "objects": [],
            "segments": [],
            "stt": stt_result,
            "cacheHits": 0,
            "cacheMisses": 0,
        }

    # Determine which objects and segments to check for the chosen mode
    if mode == "smoke":
        selected_p1 = ["num-1"] if "num-1" in p1_clip_keys else sorted(p1_clip_keys.keys())[:1]
        selected_rhymes = [r for r in rhyme_segments if r["id"] == "twinkle"] or rhyme_segments[:1]
        selected_names = {k: name_clips[k] for k in ["head"] if k in name_clips}
        check_animals = False
    else:
        selected_p1 = sorted(p1_clip_keys.keys())
        selected_rhymes = list(rhyme_segments)
        selected_names = dict(name_clips)
        check_animals = True

    def check_rhymes_sprite() -> Tuple[ObjectCheckResult, List[SegmentResult], List[str], Dict[str, Any]]:
        local_layout_errors: List[str] = []
        local_segs: List[SegmentResult] = []
        local_stt: Dict[str, Any] = stt_result
        try:
            path, http_status, range_status, hit, _ = fetch_or_get_object(
                object_key=rhymes_key,
                url=key_to_url.get(rhymes_key),
                objects_dir=objects_dir,
                cache=cache,
                use_cache=use_cache,
                check_range=(objects_dir is None),
                timeout=timeout,
                temp_dir=temp_dir,
            )
            probe = run_ffprobe(path)
            samples = decode_pcm16_mono(path)
            frame_db = compute_frame_rms_db(samples)
            size_bytes = path.stat().st_size
            cache.update_metadata(rhymes_key, duration_sec=probe["duration"])

            if mode == "full":
                all_declared = [
                    (f"rhyme:{r['id']}", float(r["start"]), float(r["dur"])) for r in rhyme_segments
                ] + [
                    (f"name:{cid}", float(seg["start"]), float(seg["dur"]))
                    for cid, seg in name_clips.items()
                ]
                local_layout_errors.extend(validate_segment_layout_no_overlap(all_declared))
                max_end = max(s + d for _, s, d in all_declared)
                if abs(probe["duration"] - max_end) > thresholds.sprite_tail_tolerance_sec:
                    local_layout_errors.append(
                        f"rhymes sprite duration {probe['duration']:.2f}s differs from declared "
                        f"layout end {max_end:.2f}s by more than "
                        f"±{thresholds.sprite_tail_tolerance_sec:.2f}s"
                    )

            for r in selected_rhymes:
                local_segs.append(
                    analyze_segment_in_pcm(
                        group="rhyme",
                        item_id=str(r["id"]),
                        samples=samples,
                        frame_db=frame_db,
                        declared_start=float(r["start"]),
                        declared_dur=float(r["dur"]),
                        is_sprite=True,
                        thresholds=thresholds,
                        http_status=http_status,
                        range_status=range_status,
                        cache_hit=hit,
                    )
                )

            for cid in sorted(selected_names.keys()):
                seg = selected_names[cid]
                local_segs.append(
                    analyze_segment_in_pcm(
                        group="name",
                        item_id=cid,
                        samples=samples,
                        frame_db=frame_db,
                        declared_start=float(seg["start"]),
                        declared_dur=float(seg["dur"]),
                        is_sprite=True,
                        thresholds=thresholds,
                        http_status=http_status,
                        range_status=range_status,
                        cache_hit=hit,
                    )
                )

            if run_stt and selected_rhymes:
                twinkle = next(
                    (r for r in rhyme_segments if r["id"] == "twinkle"), selected_rhymes[0]
                )
                local_stt = maybe_run_stt_twinkle(path, twinkle, temp_dir)

            obj_ok = len(local_layout_errors) == 0 and all(s.ok for s in local_segs)
            obj_reasons = list(local_layout_errors)
            failed_segs = sum(1 for s in local_segs if not s.ok)
            if failed_segs:
                obj_reasons.append(f"{failed_segs} segment(s) failed")
            return (
                ObjectCheckResult(
                    object_key=rhymes_key,
                    logical_id="rhymesSprite",
                    role="sprite",
                    http_status=http_status,
                    range_status=range_status,
                    size_bytes=size_bytes,
                    duration_sec=probe["duration"],
                    cache_hit=hit,
                    ok=obj_ok,
                    path=path,
                    reasons=obj_reasons,
                ),
                local_segs,
                local_layout_errors,
                local_stt,
            )
        except Exception as exc:
            return (
                ObjectCheckResult(
                    object_key=rhymes_key,
                    logical_id="rhymesSprite",
                    role="sprite",
                    http_status=None,
                    range_status=None,
                    size_bytes=None,
                    duration_sec=None,
                    cache_hit=False,
                    ok=False,
                    reasons=[str(exc)],
                ),
                local_segs,
                local_layout_errors,
                local_stt,
            )

    def check_animals_sprite() -> Tuple[ObjectCheckResult, List[SegmentResult]]:
        local_segs: List[SegmentResult] = []
        try:
            path, http_status, range_status, hit, _ = fetch_or_get_object(
                object_key=animals_key,
                url=key_to_url.get(animals_key),
                objects_dir=objects_dir,
                cache=cache,
                use_cache=use_cache,
                check_range=(objects_dir is None),
                timeout=timeout,
                temp_dir=temp_dir,
            )
            probe = run_ffprobe(path)
            size_bytes = path.stat().st_size
            clips = (manifest.get("animalsSprite") or {}).get("clips")
            if isinstance(clips, dict) and clips:
                samples = decode_pcm16_mono(path)
                frame_db = compute_frame_rms_db(samples)
                for animal_id in sorted(clips.keys()):
                    seg = clips[animal_id]
                    local_segs.append(
                        analyze_segment_in_pcm(
                            group="animal",
                            item_id=animal_id,
                            samples=samples,
                            frame_db=frame_db,
                            declared_start=float(seg["start"]),
                            declared_dur=float(seg["dur"]),
                            is_sprite=True,
                            thresholds=thresholds,
                            http_status=http_status,
                            range_status=range_status,
                            cache_hit=hit,
                        )
                    )
            else:
                # Decode a short slice to prove the sprite is valid audio even without KV clip map
                _ = decode_pcm16_mono(path)
            cache.update_metadata(animals_key, duration_sec=probe["duration"])
            obj_ok = all(s.ok for s in local_segs)
            return (
                ObjectCheckResult(
                    object_key=animals_key,
                    logical_id="animalsSprite",
                    role="sfx_sprite",
                    http_status=http_status,
                    range_status=range_status,
                    size_bytes=size_bytes,
                    duration_sec=probe["duration"],
                    cache_hit=hit,
                    ok=obj_ok,
                    path=path,
                    reasons=[] if obj_ok else ["one or more animal clip segments failed"],
                ),
                local_segs,
            )
        except Exception as exc:
            return (
                ObjectCheckResult(
                    object_key=animals_key,
                    logical_id="animalsSprite",
                    role="sfx_sprite",
                    http_status=None,
                    range_status=None,
                    size_bytes=None,
                    duration_sec=None,
                    cache_hit=False,
                    ok=False,
                    reasons=[str(exc)],
                ),
                local_segs,
            )

    def check_one_p1_clip(clip_id: str, idx: int) -> Tuple[ObjectCheckResult, SegmentResult]:
        object_key = p1_clip_keys[clip_id]
        bounds = duration_range_for_p1_clip(clip_id)
        should_check_range = objects_dir is None and (range_all or idx == 0 or mode == "smoke")
        try:
            path, http_status, range_status, hit, cached_entry = fetch_or_get_object(
                object_key=object_key,
                url=key_to_url.get(object_key),
                objects_dir=objects_dir,
                cache=cache,
                use_cache=use_cache,
                check_range=should_check_range,
                timeout=timeout,
                temp_dir=temp_dir,
            )
            size_bytes = path.stat().st_size

            # Reuse decoded metrics when audio SHA+ETag+size & decoder config are unchanged
            if hit and use_cache and cached_entry is not None:
                cached_seg = metrics_from_cached_entry(
                    cached_entry,
                    object_key=object_key,
                    logical_id=clip_id,
                    thresholds=thresholds,
                    duration_bounds=bounds,
                )
                if cached_seg is not None:
                    cached_seg.range_status = range_status
                    return (
                        ObjectCheckResult(
                            object_key=object_key,
                            logical_id=clip_id,
                            role="p1_clip",
                            http_status=http_status,
                            range_status=range_status,
                            size_bytes=size_bytes,
                            duration_sec=cached_seg.declared_dur,
                            cache_hit=True,
                            ok=cached_seg.ok,
                            path=path,
                            reasons=list(cached_seg.reasons),
                        ),
                        cached_seg,
                    )

            probe = run_ffprobe(path)
            samples = decode_pcm16_mono(path)
            frame_db = compute_frame_rms_db(samples)
            seg = analyze_segment_in_pcm(
                group="p1",
                item_id=clip_id,
                samples=samples,
                frame_db=frame_db,
                declared_start=0.0,
                declared_dur=probe["duration"],
                is_sprite=False,
                thresholds=thresholds,
                duration_bounds=bounds,
                http_status=http_status,
                range_status=range_status,
                cache_hit=hit,
            )
            cache.update_metadata(
                object_key,
                duration_sec=probe["duration"],
                metrics={
                    "duration_sec": probe["duration"],
                    "rms_db": seg.rms_db,
                    "peak_db": seg.peak_db,
                    "active_fraction": seg.active_fraction,
                    "lead_silence_sec": seg.lead_silence_sec,
                    "trail_silence_sec": seg.trail_silence_sec,
                    "silence_frame_db": thresholds.silence_frame_db,
                },
            )
            return (
                ObjectCheckResult(
                    object_key=object_key,
                    logical_id=clip_id,
                    role="p1_clip",
                    http_status=http_status,
                    range_status=range_status,
                    size_bytes=size_bytes,
                    duration_sec=probe["duration"],
                    cache_hit=hit,
                    ok=seg.ok,
                    path=path,
                    reasons=list(seg.reasons),
                ),
                seg,
            )
        except Exception as exc:
            err_msg = str(exc)
            return (
                ObjectCheckResult(
                    object_key=object_key,
                    logical_id=clip_id,
                    role="p1_clip",
                    http_status=None,
                    range_status=None,
                    size_bytes=None,
                    duration_sec=None,
                    cache_hit=False,
                    ok=False,
                    reasons=[err_msg],
                ),
                SegmentResult(
                    group="p1",
                    item_id=clip_id,
                    declared_start=0.0,
                    declared_dur=0.0,
                    measured_start=None,
                    measured_end=None,
                    rms_db=None,
                    peak_db=None,
                    active_fraction=None,
                    lead_silence_sec=None,
                    trail_silence_sec=None,
                    before_boundary_db=None,
                    after_boundary_db=None,
                    http_status=None,
                    range_status=None,
                    cache_hit=False,
                    ok=False,
                    reasons=[err_msg],
                ),
            )

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
            rhymes_future = pool.submit(check_rhymes_sprite)
            animals_future = pool.submit(check_animals_sprite) if check_animals else None
            p1_futures = [
                pool.submit(check_one_p1_clip, clip_id, idx)
                for idx, clip_id in enumerate(selected_p1)
            ]

            r_obj, r_segs, r_layout_errs, r_stt = rhymes_future.result()
            object_results.append(r_obj)
            segment_results.extend(r_segs)
            layout_errors.extend(r_layout_errs)
            stt_result = r_stt

            if animals_future is not None:
                a_obj, a_segs = animals_future.result()
                object_results.append(a_obj)
                segment_results.extend(a_segs)

            for fut in p1_futures:
                p_obj, p_seg = fut.result()
                object_results.append(p_obj)
                segment_results.append(p_seg)

        if use_cache:
            cache.save()
    finally:
        if temp_dir.exists():
            shutil.rmtree(temp_dir, ignore_errors=True)

    elapsed = time.monotonic() - start_time
    cache_hits = sum(1 for o in object_results if o.cache_hit)
    cache_misses = len(object_results) - cache_hits
    all_ok = (
        len(manifest_errors) == 0
        and len(layout_errors) == 0
        and all(o.ok for o in object_results)
        and all(s.ok for s in segment_results)
        and stt_result.get("status") != "failed"
    )

    return {
        "ok": all_ok,
        "mode": mode,
        "elapsedSec": round(elapsed, 2),
        "manifestErrors": manifest_errors,
        "layoutErrors": layout_errors,
        "cacheHits": cache_hits,
        "cacheMisses": cache_misses,
        "objects": [
            {
                "objectKey": o.object_key,
                "logicalId": o.logical_id,
                "role": o.role,
                "httpStatus": o.http_status,
                "rangeStatus": o.range_status,
                "sizeBytes": o.size_bytes,
                "durationSec": round(o.duration_sec, 3) if o.duration_sec is not None else None,
                "cacheHit": o.cache_hit,
                "ok": o.ok,
                "reasons": o.reasons,
            }
            for o in object_results
        ],
        "segments": [dataclasses.asdict(s) for s in segment_results],
        "stt": stt_result,
    }


def _fmt_num(val: Optional[float], suffix: str = "") -> str:
    return "-" if val is None else f"{val:.2f}{suffix}"


def _fmt_db(val: Optional[float]) -> str:
    return "-" if val is None else f"{val:.1f}"


def render_markdown_report(report: Dict[str, Any]) -> str:
    lines: List[str] = []
    status_label = "PASS" if report["ok"] else "FAIL"
    objects = report["objects"]
    segments = report["segments"]
    obj_pass = sum(1 for o in objects if o["ok"])
    seg_pass = sum(1 for s in segments if s["ok"])

    lines.append(f"## Audio Regression Report — {status_label} (`mode={report['mode']}`)")
    lines.append("")
    lines.append(
        f"- **Objects:** {obj_pass}/{len(objects)} passed "
        f"(cache hits: {report['cacheHits']}, downloads: {report['cacheMisses']})"
    )
    lines.append(f"- **Segments:** {seg_pass}/{len(segments)} passed")
    lines.append(f"- **Elapsed:** {report['elapsedSec']:.2f}s")
    stt = report.get("stt") or {}
    lines.append(f"- **STT spot-check (Twinkle):** `{stt.get('status', 'skipped')}`" + (
        f" — {stt['reason']}" if stt.get("reason") else (
            f" (`{stt['transcript']}`)" if stt.get("transcript") else ""
        )
    ))
    lines.append("")

    if report["manifestErrors"]:
        lines.append("### Manifest Errors")
        for err in report["manifestErrors"]:
            lines.append(f"- {err}")
        lines.append("")

    if report["layoutErrors"]:
        lines.append("### Sprite Layout Errors")
        for err in report["layoutErrors"]:
            lines.append(f"- {err}")
        lines.append("")

    for group, heading in (
        ("rhyme", "Rhyme Sprite Segments"),
        ("name", "Tap-Name Sprite Clips"),
        ("animal", "Animal SFX Sprite Clips"),
        ("p1", "P1 Individual Voice Clips"),
    ):
        rows = [s for s in segments if s["group"] == group]
        if not rows:
            continue
        lines.append(f"### {heading} ({sum(1 for r in rows if r['ok'])}/{len(rows)} passed)")
        lines.append("")
        lines.append(
            "| ID | Declared (s) | Measured (s) | RMS (dBFS) | Peak (dBFS) | "
            "Act | Lead/Trail (s) | Edge Out (dBFS) | Status | Notes |"
        )
        lines.append("| --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |")
        for s in rows:
            dec_end = s["declared_start"] + s["declared_dur"]
            declared = f"{s['declared_start']:.2f}-{dec_end:.2f}"
            measured = (
                "-"
                if s["measured_start"] is None or s["measured_end"] is None
                else f"{s['measured_start']:.2f}-{s['measured_end']:.2f}"
            )
            lead_trail = f"{_fmt_num(s['lead_silence_sec'])}/{_fmt_num(s['trail_silence_sec'])}"
            edge = f"{_fmt_db(s['before_boundary_db'])}/{_fmt_db(s['after_boundary_db'])}"
            notes = "; ".join(s["reasons"]) if s["reasons"] else ""
            lines.append(
                f"| `{s['item_id']}` | {declared} | {measured} | "
                f"{_fmt_db(s['rms_db'])} | {_fmt_db(s['peak_db'])} | "
                f"{_fmt_num(s['active_fraction'])} | {lead_trail} | {edge} | "
                f"{'PASS' if s['ok'] else 'FAIL'} | {notes} |"
            )
        lines.append("")

    return "\n".join(lines)


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Verify Aru Valley voice pack audio & timing.")
    parser.add_argument("--contract", required=True, type=Path, help="Contract JSON from export_contract.mjs")
    parser.add_argument("--manifest-url", default=DEFAULT_MANIFEST_URL, help="Live voice-pack manifest URL")
    parser.add_argument("--manifest-file", type=Path, help="Local manifest JSON fixture (skips HTTP)")
    parser.add_argument("--objects-dir", type=Path, help="Local directory containing fixture audio files")
    parser.add_argument("--mode", choices=["full", "smoke"], default="full")
    parser.add_argument("--cache-dir", type=Path, default=Path(".audio-cache"))
    parser.add_argument("--no-cache", action="store_true")
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--timeout", type=float, default=30.0)
    parser.add_argument("--range-all", action="store_true", help="Send Range 206 probe for every P1 clip")
    parser.add_argument("--stt", action="store_true", help="Run optional offline faster-whisper Twinkle check")
    parser.add_argument("--report-json", type=Path, help="Write JSON report to path")
    parser.add_argument("--step-summary", action="store_true", help="Append Markdown report to GITHUB_STEP_SUMMARY")
    parser.add_argument("--offset-tolerance", type=float, default=Thresholds.offset_tolerance_sec)
    parser.add_argument("--min-rms-db", type=float, default=Thresholds.min_rms_db)
    parser.add_argument("--min-peak-db", type=float, default=Thresholds.min_peak_db)
    parser.add_argument("--silence-frame-db", type=float, default=Thresholds.silence_frame_db)
    parser.add_argument("--boundary-max-db", type=float, default=Thresholds.boundary_max_db)
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        print("ERROR: ffmpeg and ffprobe are required on PATH.", file=sys.stderr)
        return 2

    contract = json.loads(args.contract.read_text(encoding="utf-8"))
    if args.manifest_file:
        manifest = json.loads(args.manifest_file.read_text(encoding="utf-8"))
    else:
        manifest = fetch_json_manifest(args.manifest_url, timeout=args.timeout)

    thresholds = Thresholds(
        min_rms_db=args.min_rms_db,
        min_peak_db=args.min_peak_db,
        silence_frame_db=args.silence_frame_db,
        boundary_max_db=args.boundary_max_db,
        offset_tolerance_sec=args.offset_tolerance,
    )

    report = verify_pack(
        contract=contract,
        manifest=manifest,
        mode=args.mode,
        objects_dir=args.objects_dir,
        cache_dir=None if args.no_cache else args.cache_dir,
        use_cache=not args.no_cache,
        workers=args.workers,
        timeout=args.timeout,
        thresholds=thresholds,
        run_stt=args.stt,
        range_all=args.range_all,
    )

    markdown = render_markdown_report(report)
    print(markdown)

    if args.report_json:
        args.report_json.parent.mkdir(parents=True, exist_ok=True)
        args.report_json.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    if args.step_summary:
        summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary_path:
            with Path(summary_path).open("a", encoding="utf-8") as f:
                f.write(markdown + "\n")

    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
