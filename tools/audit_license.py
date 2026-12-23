#!/usr/bin/env python3
"""Audit license/provenance coverage in 05-license and the assets it registers."""
from __future__ import annotations

import csv
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTER = ROOT / "05-license" / "asset-register.csv"
MANIFEST = ROOT / "05-license" / "sha256.txt"
REQUIRED = ["asset_id", "title", "type", "path", "author", "created", "source", "license", "ai_train", "remix", "sha256", "notes"]
ALLOWED = {"CC-BY-4.0", "OFL-1.1", "MIT", "Apache-2.0"}


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def parse_manifest() -> dict[str, str]:
    entries: dict[str, str] = {}
    for lineno, line in enumerate(MANIFEST.read_text(encoding="utf-8").splitlines(), 1):
        m = re.fullmatch(r"([0-9a-f]{64})  (.+)", line)
        if not m:
            raise ValueError(f"malformed manifest line {lineno}")
        entries[m.group(2)] = m.group(1)
    return entries


def main() -> int:
    errors: list[str] = []
    if not REGISTER.is_file() or not MANIFEST.is_file():
        print("LICENSE-FAILED missing register or manifest")
        return 1
    manifest = parse_manifest()
    if len(manifest) < 40:
        errors.append(f"manifest unexpectedly small: {len(manifest)} files")
    with REGISTER.open(encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        if reader.fieldnames != REQUIRED:
            errors.append(f"CSV columns are {reader.fieldnames}, expected {REQUIRED}")
            rows = []
        else:
            rows = list(reader)
    if len(rows) < 15:
        errors.append(f"expected at least 15 registered assets, found {len(rows)}")
    seen: set[str] = set()
    registered_paths: set[str] = set()
    licenses_seen: set[str] = set()
    train_all_yes = bool(rows)
    remix_all_yes = bool(rows)
    for row in rows:
        aid = row.get("asset_id", "?")
        if aid in seen:
            errors.append(f"{aid}: duplicate asset id")
        seen.add(aid)
        for field in ("title", "type", "path", "author", "created", "source", "license", "sha256"):
            if not (row.get(field) or "").strip():
                errors.append(f"{aid}: empty field {field}")
        if row.get("ai_train") != "yes":
            train_all_yes = False
            errors.append(f"{aid}: ai_train is not yes")
        if row.get("remix") != "yes":
            remix_all_yes = False
            errors.append(f"{aid}: remix is not yes")
        lic = row.get("license", "")
        licenses_seen.add(lic)
        if lic not in ALLOWED:
            errors.append(f"{aid}: license {lic!r} is not in the reviewed allow-list")
        paths = [p for p in (row.get("path") or "").split(";") if p]
        registered_paths.update(paths)
        shas = (row.get("sha256") or "").split(";")
        if shas and shas[0].startswith("manifest:"):
            manifest_rel = shas[0].split(":", 1)[1]
            if manifest_rel != "05-license/sha256.txt":
                errors.append(f"{aid}: manifest references unexpected file {manifest_rel}")
            for rel in paths:
                prefix = rel.rstrip("/") + "/"
                covered = rel in manifest or any(name.startswith(prefix) for name in manifest)
                if not covered:
                    errors.append(f"{aid}: path not covered by manifest: {rel}")
            continue
        if len(paths) != len(shas):
            errors.append(f"{aid}: {len(paths)} paths but {len(shas)} hashes")
            continue
        for rel, expected in zip(paths, shas):
            target = (ROOT / rel).resolve()
            try:
                target.relative_to(ROOT)
            except ValueError:
                errors.append(f"{aid}: path escapes repository: {rel}")
                continue
            if not target.is_file():
                errors.append(f"{aid}: registered file missing: {rel}")
                continue
            if not re.fullmatch(r"[0-9a-f]{64}", expected):
                errors.append(f"{aid}: malformed SHA-256 for {rel}")
                continue
            if digest(target) != expected:
                errors.append(f"{aid}: SHA-256 mismatch for {rel}")
    # Coverage of the six paired reference images and both level data copies.
    for stem in ["01-mood-ocean-tide", "02-palette-typography", "03-symbol-system", "04-hud-wireframe", "05-level-1-1-anatomy", "06-level-progression"]:
        for ext in (".svg", ".png"):
            rel = f"02-materials/{stem}{ext}"
            if rel not in registered_paths:
                errors.append(f"material not registered: {rel}")
    for rel in ["02-materials/levels.json", "03-game/src/data/levels.json", "03-game/src/ui/audio.js"]:
        if rel not in registered_paths:
            errors.append(f"asset not registered: {rel}")
    # Original grant wording must explicitly cover training, evaluation and adaptation.
    grant = (ROOT / "05-license" / "ORIGINAL-WORK-STATEMENT.md").read_text(encoding="utf-8")
    for needle in ("训练", "评测", "改编", "CC-BY-4.0"):
        if needle not in grant:
            errors.append(f"original-work grant lacks required authorization wording: {needle}")
    notices = ROOT / "05-license" / "THIRD-PARTY-NOTICES.md"
    if not notices.is_file():
        errors.append("third-party notices missing")
    # Lightweight license-text checks for the registered third-party rows.
    for row in rows:
        lic = row.get("license")
        if lic not in {"MIT", "Apache-2.0"}:
            continue
        for rel in (row.get("path") or "").split(";"):
            p = ROOT / rel
            if not p.is_file():
                continue
            txt = p.read_text(encoding="utf-8", errors="replace")
            if lic == "MIT" and "MIT License" not in txt:
                errors.append(f"{row.get('asset_id')}: MIT text lacks expected heading in {rel}")
            if lic == "Apache-2.0" and ("Apache License" not in txt or "Version 2.0" not in txt):
                errors.append(f"{row.get('asset_id')}: Apache text lacks expected heading in {rel}")
    if errors:
        for e in errors:
            print("ERROR " + e)
        print(f"LICENSE-FAILED errors={len(errors)}")
        return 1
    cc = sum(1 for r in rows if r["license"] == "CC-BY-4.0")
    license_list = ",".join(sorted(licenses_seen))
    print(f"rows={len(rows)} original_cc_by_4={cc} licenses={license_list}")
    print(f"manifest_files={len(manifest)} verified_hashes_and_manifest_coverage=true")
    print(f"LICENSE-OK train={str(train_all_yes).lower()} remix={str(remix_all_yes).lower()} rows={len(rows)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())