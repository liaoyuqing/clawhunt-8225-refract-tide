#!/usr/bin/env python3
"""Provenance/originality signal audit for the Refract Tide task package.

This is an internal consistency audit, not a global legal search. reused=0 means that no
third-party creative media, levels or runtime network resources are detected in the package.
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / "03-game"


def main() -> int:
    errors: list[str] = []
    pack = json.loads((GAME / "src" / "data" / "levels.json").read_text(encoding="utf-8"))
    levels = pack.get("levels", [])
    if pack.get("title") != "折光潮汐" or pack.get("version") != 1:
        errors.append("unexpected pack title/version")
    if len(pack.get("chapters", [])) != 3 or len(levels) != 12:
        errors.append("expected exactly 3 chapters and 12 levels")
    signatures = {"|".join([str(l.get("size")), str(sorted((s["c"], s["r"], s["color"], s["dir"]) for s in l.get("sources", []))), str(sorted((b["c"], b["r"], b["color"]) for b in l.get("beacons", []))), str(sorted(tuple(r) for r in l.get("rocks", []))), str(sorted((o["c"], o["r"], o["type"], o["initial"]) for o in l.get("optics", [])))]) for l in levels}
    if len(signatures) != 12:
        errors.append("level layouts are not all unique")
    html = (GAME / "index.html").read_text(encoding="utf-8")
    runtime_files = [GAME / "index.html", GAME / "public" / "favicon.svg"] + [p for p in (GAME / "src").rglob("*") if p.suffix in {".js", ".css"} and "assets/fonts" not in p.as_posix()]
    runtime_texts = {p.relative_to(ROOT).as_posix(): p.read_text(encoding="utf-8") for p in runtime_files}
    main_js = runtime_texts["03-game/src/main.js"]
    engine_js = runtime_texts["03-game/src/game/engine.js"]
    audio_js = runtime_texts["03-game/src/ui/audio.js"]
    scoring_js = runtime_texts["03-game/src/game/scoring.js"]
    signals = {
        "canvas_2d": ("getContext" in main_js and "'2d'" in main_js and "<canvas" in html),
        "procedural_renderer": ("requestAnimationFrame" in main_js and "fillRect" in runtime_texts["03-game/src/ui/renderer.js"]),
        "rules_and_optics": all(k in engine_js for k in ("branchDir", "reflectDir", "COLORS", "beacons")),
        "win_lose_scoring": ("failed" in runtime_texts["03-game/src/game/session.js"] and "won" in runtime_texts["03-game/src/game/session.js"] and "liveScore" in scoring_js),
        "procedural_audio": ("createOscillator" in audio_js and "<audio" not in html and "new Audio" not in main_js),
        "local_storage": ("localStorage" in runtime_texts["03-game/src/game/storage.js"] and "refract-tide:v1" in runtime_texts["03-game/src/game/storage.js"]),
    }
    for name, present in signals.items():
        if not present:
            errors.append(f"missing game signal: {name}")
    # No runtime network calls or remote subresources.
    for rel, text in runtime_texts.items():
        if rel == "03-game/public/favicon.svg":
            # The SVG xmlns identifier is local and is never fetched.
            continue
        if re.search(r"https?://", text):
            errors.append(f"remote URL literal in runtime file: {rel}")
        if rel.endswith(".js") and re.search(r"\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(", text):
            errors.append(f"network API in runtime JS: {rel}")
    for m in re.finditer(r"(?:src|href)\s*=\s*[\"\']([^\"\']+)[\"\']", html):
        url = m.group(1)
        if url.startswith(("http://", "https://", "//")):
            errors.append(f"remote subresource in index.html: {url}")
    # Runtime media: only local fonts + favicon; no third-party artwork/audio files.
    media_ext = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp3", ".wav", ".ogg", ".m4a", ".mp4", ".webm"}
    media = [p.relative_to(ROOT).as_posix() for p in GAME.rglob("*") if p.is_file() and p.suffix.lower() in media_ext and "node_modules" not in p.parts]
    if media:
        errors.append("unexpected binary media in game directory: " + ", ".join(media))
    fonts = sorted(p.name for p in (GAME / "src" / "assets" / "fonts").glob("*.woff2"))
    if len(fonts) != 7:
        errors.append(f"expected 7 bundled woff2 subsets, found {len(fonts)}")
    mats = sorted((ROOT / "02-materials").glob("*"))
    pngs = [p for p in mats if p.suffix == ".png"]
    svgs = [p for p in mats if p.suffix == ".svg"]
    if len(pngs) != 6 or len(svgs) != 6:
        errors.append(f"expected six paired reference images, found {len(pngs)} PNG and {len(svgs)} SVG")
    # Registered original grant and no third-party creative asset.
    with (ROOT / "05-license" / "asset-register.csv").open(encoding="utf-8", newline="") as fh:
        rows = list(csv.DictReader(fh))
    original = [r for r in rows if r.get("license") == "CC-BY-4.0"]
    if len(original) < 10:
        errors.append("expected at least 10 original CC-BY-4.0 asset records")
    creative_third_party = [r for r in rows if r.get("type") in {"reference-image", "game-data", "audio-synthesis-code", "source-code"} and r.get("license") != "CC-BY-4.0"]
    if creative_third_party:
        errors.append("third-party creative assets registered: " + ", ".join(r["asset_id"] for r in creative_third_party))
    grant = (ROOT / "05-license" / "ORIGINAL-WORK-STATEMENT.md").read_text(encoding="utf-8")
    if "原创" not in grant or "CC-BY-4.0" not in grant or "训练" not in grant:
        errors.append("original work statement lacks original/CC-BY/training wording")
    if not (ROOT / "06-proof" / "screenshots").is_dir() or len(list((ROOT / "06-proof" / "screenshots").glob("*.png"))) < 5:
        errors.append("expected at least five real screenshots in 06-proof/screenshots")
    if errors:
        for e in errors:
            print("ERROR " + e)
        print(f"ORIGIN-FAILED errors={len(errors)}")
        return 1
    print("signals=" + ",".join(k for k, v in signals.items() if v))
    print(f"pack=title_present chapters=3 levels={len(levels)} unique_layouts={len(signatures)}")
    print("runtime_external_urls=0 runtime_binary_media=0 third_party_creative_assets=0")
    print(f"original_cc_by_records={len(original)} bundled_fonts={len(fonts)} reference_images=6")
    print("genre=web_game levels=12 reused=0")
    return 0


if __name__ == "__main__":
    sys.exit(main())