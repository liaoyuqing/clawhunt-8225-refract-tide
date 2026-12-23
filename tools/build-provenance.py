#!/usr/bin/env python3
"""Rebuild 05-license/asset-register.csv and sha256.txt from the actual files.

Run from the repository root after final source/docs/screenshots are in place.
Volatile run output (06-proof/logs, Playwright results/artifacts, dist, node_modules) is excluded.
"""
from __future__ import annotations

import csv
import hashlib
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_SHA = ROOT / "05-license" / "sha256.txt"
OUT_CSV = ROOT / "05-license" / "asset-register.csv"
EXCLUDED_DIRS = {".git", "node_modules", "dist", "__pycache__", ".vite", "playwright-artifacts", "test-results", "playwright-report"}
EXCLUDED_FILES = {"05-license/sha256.txt", "05-license/asset-register.csv", "06-proof/playwright-results.json", "06-proof/rating-witness.json"}
EXCLUDED_PREFIXES = ("06-proof/logs/", "06-proof/playwright-artifacts/")


def sha256(rel: str) -> str:
    h = hashlib.sha256()
    with (ROOT / rel).open("rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def included(rel: str) -> bool:
    if rel in EXCLUDED_FILES or rel.startswith(EXCLUDED_PREFIXES):
        return False
    parts = rel.split("/")
    if any(part in EXCLUDED_DIRS for part in parts):
        return False
    return (ROOT / rel).is_file()


def write_manifest() -> int:
    rels = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDED_DIRS)
        for name in sorted(filenames):
            rel = Path(dirpath, name).relative_to(ROOT).as_posix()
            if included(rel):
                rels.append(rel)
    rels = sorted(set(rels))
    OUT_SHA.parent.mkdir(parents=True, exist_ok=True)
    OUT_SHA.write_text("".join(f"{sha256(rel)}  {rel}\n" for rel in rels), encoding="utf-8", newline="\n")
    return len(rels)


def hash_pair(*rels: str) -> str:
    return ";".join(sha256(rel) for rel in rels)


def register_rows() -> list[dict]:
    original_author = "Refract Tide original authors (order 8225)"
    created = "2026-12-23"
    own_source = "Created for this package; no third-party source"
    common = {"created": created, "ai_train": "yes", "remix": "yes"}
    rows = []
    materials = [
        ("A001", "M01 mood ocean tide reference", "01-mood-ocean-tide", "Original SVG mood board and its Chromium-rendered PNG."),
        ("A002", "M02 palette typography reference", "02-palette-typography", "Original palette and type hierarchy reference."),
        ("A003", "M03 symbol system reference", "03-symbol-system", "Original colour/shape legend; red circle, green triangle, blue diamond."),
        ("A004", "M04 HUD wireframe reference", "04-hud-wireframe", "Original desktop wireframe, proportions not pixel-final."),
        ("A005", "M05 level 1-1 anatomy reference", "05-level-1-1-anatomy", "Original annotated board anatomy drawing."),
        ("A006", "M06 level progression reference", "06-level-progression", "Original three-chapter progression plate."),
    ]
    for aid, title, stem, note in materials:
        paths = [f"02-materials/{stem}.svg", f"02-materials/{stem}.png"]
        rows.append({"asset_id": aid, "title": title, "type": "reference-image", "path": ";".join(paths), "author": original_author, "source": own_source + " (tools/build-materials.mjs)", "license": "CC-BY-4.0", "sha256": hash_pair(*paths), "notes": note, **common})
    levels = ["02-materials/levels.json", "03-game/src/data/levels.json"]
    rows.append({"asset_id": "A007", "title": "Level set v1: 12 levels, 3 chapters", "type": "game-data", "path": ";".join(levels), "author": original_author, "source": "Authored constraints + seeded search + BFS, tools/author-levels.mjs", "license": "CC-BY-4.0", "sha256": hash_pair(*levels), "notes": "Both copies must be byte-identical; original level design data, no real-world dataset.", **common})
    rows.append({"asset_id": "A008", "title": "Runtime game source (HTML/CSS/JS, Canvas renderer, solver, storage)", "type": "source-code", "path": "03-game/index.html;03-game/public/favicon.svg;03-game/src/main.js;03-game/src/styles.css;03-game/src/game;03-game/src/ui;03-game/src/data", "author": original_author, "source": own_source, "license": "CC-BY-4.0", "sha256": "manifest:05-license/sha256.txt", "notes": "Original game implementation; Web Audio separately registered as A010; bundled third-party fonts are A011/A012 and not claimed here.", **common})
    rows.append({"asset_id": "A009", "title": "Task brief, rubric, tests, audit/content tools and evidence documents", "type": "task-package-text-and-code", "path": "README.md;01-brief;04-rubric;tests;tools;06-proof/README.md;06-proof/ac1-task-package.md;06-proof/ac2-runnable.md;06-proof/ac3-rubric.md;06-proof/ac4-license.md;06-proof/ac5-original.md;05-license/ORIGINAL-WORK-STATEMENT.md;05-license/THIRD-PARTY-NOTICES.md", "author": original_author, "source": own_source, "license": "CC-BY-4.0", "sha256": "manifest:05-license/sha256.txt", "notes": "Original prose, test code and scripts; runtime logs and Playwright JSON are reproducible evidence excluded from the manifest.", **common})
    rows.append({"asset_id": "A010", "title": "Web Audio procedural sound design", "type": "audio-synthesis-code", "path": "03-game/src/ui/audio.js", "author": original_author, "source": own_source + " (OscillatorNode synthesis, no samples)", "license": "CC-BY-4.0", "sha256": sha256("03-game/src/ui/audio.js"), "notes": "No third-party audio samples or recordings; all tones generated at runtime.", **common})
    fraunces = [f"03-game/src/assets/fonts/fraunces-latin-{w}-normal.woff2" for w in (400, 600, 700)] + ["03-game/src/assets/fonts/Fraunces-OFL.txt"]
    rows.append({"asset_id": "A011", "title": "Fraunces latin woff2 subsets (400/600/700) and OFL text", "type": "font", "path": ";".join(fraunces), "author": "The Fraunces Project Authors", "source": "@fontsource/fraunces@5.3.2 on npm; upstream github.com/undercasetype/Fraunces", "license": "OFL-1.1", "sha256": hash_pair(*fraunces), "notes": "Unmodified latin woff2 files from the npm package; SIL OFL 1.1 permits use, embedding, copying and modification. License terms govern derivatives; no separate AI addendum.", **common})
    outfit = [f"03-game/src/assets/fonts/outfit-latin-{w}-normal.woff2" for w in (400, 500, 600, 700)] + ["03-game/src/assets/fonts/Outfit-OFL.txt"]
    rows.append({"asset_id": "A012", "title": "Outfit latin woff2 subsets (400/500/600/700) and OFL text", "type": "font", "path": ";".join(outfit), "author": "The Outfit Project Authors", "source": "@fontsource/outfit@5.3.1 on npm; upstream github.com/Outfitio/Outfit-Fonts", "license": "OFL-1.1", "sha256": hash_pair(*outfit), "notes": "Unmodified latin woff2 files from the npm package; SIL OFL 1.1 permits use, embedding, copying and modification. License terms govern derivatives; no separate AI addendum.", **common})
    tools = [
        ("A013", "Vite 6.4.1 license text (dev dependency, not embedded)", "05-license/licenses/vite-LICENSE.md", "Vite contributors", "npm vite@6.4.1", "MIT"),
        ("A014", "Vitest 3.2.4 license text (dev dependency, not embedded)", "05-license/licenses/vitest-LICENSE.md", "Vitest contributors", "npm vitest@3.2.4", "MIT"),
        ("A015", "Playwright 1.66.1 license text (dev dependency, not embedded)", "05-license/licenses/playwright-LICENSE.txt", "Microsoft Corporation", "npm @playwright/test@1.66.1 / playwright-core@1.66.1", "Apache-2.0"),
    ]
    for aid, title, rel, author, source, lic in tools:
        rows.append({"asset_id": aid, "title": title, "type": "tool-license-record", "path": rel, "author": author, "source": source, "license": lic, "sha256": sha256(rel), "notes": "Build/test tool only; versions pinned in package-lock.json; license text retained in 05-license/licenses. License permits use/copy/modify; no separate AI addendum.", **common})
    return rows


def write_register() -> int:
    rows = register_rows()
    fields = ["asset_id", "title", "type", "path", "author", "created", "source", "license", "ai_train", "remix", "sha256", "notes"]
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUT_CSV.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    return len(rows)


if __name__ == "__main__":
    n_rows = write_register()
    n_files = write_manifest()
    print(f"PROVENANCE-BUILT assets={n_rows} manifest_files={n_files}")