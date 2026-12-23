#!/usr/bin/env python3
"""Audit the 30-item binary rubric in 04-rubric/checklist.md.

Checks unique IDs/counts, aspect labels, a non-empty criterion, an explicit yes/no frame,
a yes self-assessment, and that every backticked evidence path exists in the repository.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHECKLIST = ROOT / "04-rubric" / "checklist.md"
EXPECTED = {f"V{i:02d}": "视觉" for i in range(1, 11)} | {f"F{i:02d}": "功能" for i in range(1, 13)} | {f"Q{i:02d}": "定量" for i in range(1, 9)}


def split_row(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def main() -> int:
    text = CHECKLIST.read_text(encoding="utf-8")
    errors: list[str] = []
    rows: dict[str, list[str]] = {}
    for line in text.splitlines():
        if not line.startswith("| "):
            continue
        cells = split_row(line)
        if len(cells) != 5:
            errors.append(f"row has {len(cells)} columns, expected 5: {line[:60]}")
            continue
        rid = cells[0]
        if not re.fullmatch(r"[VFQ]\d{2}", rid):
            continue
        if rid in rows:
            errors.append(f"duplicate rubric id {rid}")
        rows[rid] = cells
    missing = sorted(set(EXPECTED) - set(rows))
    extra = sorted(set(rows) - set(EXPECTED))
    if missing:
        errors.append("missing ids: " + ", ".join(missing))
    if extra:
        errors.append("unexpected ids: " + ", ".join(extra))
    for rid in sorted(rows):
        cells = rows[rid]
        _, aspect, criterion, evidence, verdict = cells
        if EXPECTED.get(rid) != aspect:
            errors.append(f"{rid}: aspect {aspect!r} does not match expected {EXPECTED.get(rid)!r}")
        if len(criterion) < 24:
            errors.append(f"{rid}: criterion too short to be checkable")
        if verdict != "是":
            errors.append(f"{rid}: self-assessment is {verdict!r}, expected 是")
        paths = re.findall(r"`([^`]+)`", evidence)
        if not paths:
            errors.append(f"{rid}: no backticked evidence path")
        for rel in paths:
            target = (ROOT / rel).resolve()
            try:
                target.relative_to(ROOT)
            except ValueError:
                errors.append(f"{rid}: evidence path escapes repository: {rel}")
                continue
            if not target.exists():
                errors.append(f"{rid}: evidence path missing: {rel}")
    if "| 编号 | 方面 | 判定为“是”的条件（否则为“否”） |" not in text:
        errors.append("checklist header with explicit 是/否 rule is missing")
    if errors:
        for e in errors:
            print("ERROR " + e)
        print(f"BINARY-FAILED errors={len(errors)}")
        return 1
    n_v = sum(1 for k in rows if k.startswith("V"))
    n_f = sum(1 for k in rows if k.startswith("F"))
    n_q = sum(1 for k in rows if k.startswith("Q"))
    print(f"ids: V={n_v} F={n_f} Q={n_q} total={len(rows)}")
    print("all rows: binary criterion present; evidence paths exist; self-assessment yes")
    print("BINARY-OK 30")
    return 0


if __name__ == "__main__":
    sys.exit(main())