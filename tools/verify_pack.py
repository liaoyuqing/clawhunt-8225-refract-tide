#!/usr/bin/env python3
"""End-to-end static completeness/cross-consistency check for the Refract Tide package."""
from __future__ import annotations

import csv
import hashlib
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ERRORS: list[str] = []


def require(cond: bool, message: str) -> None:
    if not cond:
        ERRORS.append(message)


def read(rel: str) -> str:
    path = ROOT / rel
    if not path.is_file():
        ERRORS.append("missing file: " + rel)
        return ""
    return path.read_text(encoding="utf-8")


def png_size(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    require(data[:8] == b"\x89PNG\r\n\x1a\n", f"not a PNG: {path.name}")
    width, height = struct.unpack(">II", data[16:24])
    return width, height


def main() -> int:
    required = [
        ".gitignore", ".nvmrc", "README.md", "package.json", "package-lock.json",
        "vite.config.js", "vitest.config.js", "playwright.config.js",
        "01-brief/原始委托.md", "01-brief/变更单-01-三色与分束.md", "01-brief/变更单-02-十二关三章.md", "01-brief/变更单-03-评级续玩与无障碍.md", "01-brief/req-map.csv",
        "02-materials/README.md", "02-materials/levels.json",
        "03-game/README.md", "03-game/index.html", "03-game/public/favicon.svg", "03-game/src/main.js", "03-game/src/styles.css",
        "03-game/src/game/engine.js", "03-game/src/game/solver.js", "03-game/src/game/scoring.js", "03-game/src/game/session.js", "03-game/src/game/storage.js", "03-game/src/game/witness.js",
        "03-game/src/ui/renderer.js", "03-game/src/ui/audio.js", "03-game/src/data/levels.json",
        "04-rubric/checklist.md", "05-license/ORIGINAL-WORK-STATEMENT.md", "05-license/THIRD-PARTY-NOTICES.md", "05-license/asset-register.csv", "05-license/sha256.txt",
        "05-license/licenses/vite-LICENSE.md", "05-license/licenses/vitest-LICENSE.md", "05-license/licenses/playwright-LICENSE.txt",
        "06-proof/README.md", "06-proof/ac1-task-package.md", "06-proof/ac2-runnable.md", "06-proof/ac3-rubric.md", "06-proof/ac4-license.md", "06-proof/ac5-original.md", "06-proof/playwright-results.json",
        "tools/author-levels.mjs", "tools/build-materials.mjs", "tools/rating-witness.mjs", "tools/build-provenance.py", "tools/verify_pack.py", "tools/audit_rubric.py", "tools/audit_license.py", "tools/audit_origin.py",
    ]
    for rel in required:
        require((ROOT / rel).is_file(), "missing required file: " + rel)
    require(read(".nvmrc").strip() == "20", ".nvmrc must pin Node 20")
    pkg = json.loads(read("package.json") or "{}")
    require(pkg.get("engines", {}).get("node") == ">=20", "package.json engines.node must be >=20")
    require(set(pkg.get("scripts", {})) >= {"dev", "build", "preview", "serve", "test", "unit", "test:e2e", "play", "levels:check"}, "package.json scripts incomplete")
    require("dependencies" not in pkg, "runtime npm dependencies must be empty")
    require(pkg.get("devDependencies", {}) == {"@playwright/test": "1.66.1", "vite": "6.4.1", "vitest": "3.2.4"}, "devDependencies must match pinned versions")
    # Brief and requirement map.
    with (ROOT / "01-brief" / "req-map.csv").open(encoding="utf-8-sig", newline="") as fh:
        reqs = list(csv.DictReader(fh))
    ids = [r.get("需求ID") for r in reqs]
    require(ids == [f"R{i:02d}" for i in range(1, 21)], f"req-map ids are not exactly R01..R20: {ids[:3]}...{ids[-3:]}")
    # Materials: six SVG/PNG pairs at 1200x800, plus byte-identical levels data.
    for stem in ["01-mood-ocean-tide", "02-palette-typography", "03-symbol-system", "04-hud-wireframe", "05-level-1-1-anatomy", "06-level-progression"]:
        svg = ROOT / "02-materials" / (stem + ".svg")
        png = ROOT / "02-materials" / (stem + ".png")
        require(svg.is_file() and svg.read_text(encoding="utf-8").lstrip().startswith("<svg"), f"missing/invalid SVG {stem}")
        require(png.is_file(), f"missing PNG {stem}")
        if png.is_file():
            require(png_size(png) == (1200, 800), f"PNG {stem} is not 1200x800")
    level_a = (ROOT / "02-materials" / "levels.json").read_bytes() if (ROOT / "02-materials" / "levels.json").is_file() else b"a"
    level_b = (ROOT / "03-game" / "src" / "data" / "levels.json").read_bytes() if (ROOT / "03-game" / "src" / "data" / "levels.json").is_file() else b"b"
    require(level_a == level_b and len(level_a) > 1000, "materials and runtime levels.json differ or are empty")
    require(hashlib.sha256(level_a).hexdigest() == hashlib.sha256(level_b).hexdigest(), "levels hashes differ")
    levels = json.loads(level_a.decode("utf-8"))
    require(len(levels.get("levels", [])) == 12 and len(levels.get("chapters", [])) == 3, "level dataset must have 3 chapters and 12 levels")
    sizes = [l.get("size") for l in levels.get("levels", [])]
    require(sizes == [9] * 4 + [10] * 4 + [11] * 4, "level sizes are not 4x9, 4x10, 4x11")
    # Bundled fonts: seven WOFF2 subsets plus two OFL texts.
    fonts = ROOT / "03-game" / "src" / "assets" / "fonts"
    require(len(list(fonts.glob("*.woff2"))) == 7, "expected 7 bundled woff2 font subsets")
    for lic in ["Fraunces-OFL.txt", "Outfit-OFL.txt"]:
        require((fonts / lic).is_file() and "SIL Open Font License, Version 1.1" in (fonts / lic).read_text(encoding="utf-8"), f"missing OFL text {lic}")
    # Rubric: 30 unique ids with self-assessment yes.
    checklist = read("04-rubric/checklist.md")
    rub_ids = re.findall(r"^\| ([VFQ]\d{2}) \|", checklist, flags=re.M)
    expected_ids = [f"V{i:02d}" for i in range(1, 11)] + [f"F{i:02d}" for i in range(1, 13)] + [f"Q{i:02d}" for i in range(1, 9)]
    require(rub_ids == expected_ids, "rubric ids/count/order mismatch")
    # Register and manifest consistency (full hash audit is done by audit_license.py).
    with (ROOT / "05-license" / "asset-register.csv").open(encoding="utf-8", newline="") as fh:
        assets = list(csv.DictReader(fh))
    require(len(assets) == 15, f"expected 15 asset rows, found {len(assets)}")
    require(all(r.get("ai_train") == "yes" and r.get("remix") == "yes" for r in assets), "every asset must allow training and remixing")
    manifest_lines = [l for l in read("05-license/sha256.txt").splitlines() if l.strip()]
    require(len(manifest_lines) >= 40 and all(re.fullmatch(r"[0-9a-f]{64}  .+", l) for l in manifest_lines), "malformed or short sha256 manifest")
    # Proof records and actual artifacts.
    screenshots = {
        "01-desktop-start.png": (1440, None), "02-win-s-rank.png": (1440, None), "03-level-map.png": (1440, None),
        "04-chapter-3-finale.png": (1440, None), "05-mobile-375.png": (375, None),
    }
    shot_paths = sorted((ROOT / "06-proof" / "screenshots").glob("*.png"))
    require(len(shot_paths) == 5, f"expected 5 screenshot PNGs, found {len(shot_paths)}")
    for name, (width, _) in screenshots.items():
        p = ROOT / "06-proof" / "screenshots" / name
        require(p.is_file(), "missing screenshot: " + name)
        if p.is_file() and p.stat().st_size > 20000:
            w, h = png_size(p)
            require(w == width, f"{name} width is {w}, expected {width}")
            require(h > 800, f"{name} height unexpectedly small: {h}")
        else:
            require(False, "screenshot missing or too small: " + name)
    try:
        results = json.loads(read("06-proof/playwright-results.json") or "{}")
        stats = results.get("stats", {})
        require(stats.get("expected") == 6 and stats.get("unexpected") == 0 and stats.get("skipped") == 0 and stats.get("flaky") == 0, f"Playwright JSON stats do not show 6 clean passes: {stats}")
        require(stats.get("duration", 0) > 0, "Playwright JSON lacks a real duration")
    except json.JSONDecodeError as exc:
        ERRORS.append("playwright-results.json is not valid JSON: " + str(exc))
    logs = {
        "npm-ci.log": ["added"],
        "build.log": ["built in"],
        "unit.log": ["34 passed"],
        "e2e.log": ["6 passed"],
        "levels-check.log": ["pinned levels match deterministic authoring"],
        "rating-witness.log": ["all rating tiers reachable"],
        "audit-rubric.log": ["BINARY-OK 30"],
        "audit-license.log": ["LICENSE-OK train=true remix=true rows=15"],
        "audit-origin.log": ["genre=web_game levels=12 reused=0"],
    }
    for name, needles in logs.items():
        text = read("06-proof/logs/" + name)
        for needle in needles:
            require(needle in text, f"log {name} lacks expected successful result: {needle}")
    if ERRORS:
        for e in ERRORS:
            print("ERROR " + e)
        print(f"PACK-INCOMPLETE errors={len(ERRORS)}")
        return 1
    print("sections=4 brief_changes=3 req_ids=20 materials=6 image_pairs levels=12 fonts=7 screenshots=5")
    print("rubric=30 (V10/F12/Q8) assets=15 manifest_files=" + str(len(manifest_lines)))
    print("levels_copies_identical=true playwright_expected=6 unexpected=0")
    print("PACK-COMPLETE")
    return 0


if __name__ == "__main__":
    sys.exit(main())