#!/usr/bin/env python3
"""Offline WCAG 2.2 Color Contrast Checker for CI/CD (Python 3.9+, stdlib only).

Usage:
  python3 python/contrast_checker.py --fg "#64748b" --bg "#ffffff"
  python3 python/contrast_checker.py --csv samples/sample-palette.csv --fail-on-error
"""

from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path
from typing import Tuple


def parse_hex(color: str) -> Tuple[int, int, int]:
    clean = color.strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(ch * 2 for ch in clean)
    if len(clean) != 6:
        raise ValueError(f"Invalid hex color: {color}")
    return int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16)


def relative_luminance(rgb: Tuple[int, int, int]) -> float:
    def linearize(channel: int) -> float:
        c = channel / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)


def contrast_ratio(fg: str, bg: str) -> float:
    l1 = relative_luminance(parse_hex(fg))
    l2 = relative_luminance(parse_hex(bg))
    lighter, darker = max(l1, l2), min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)


def main() -> int:
    parser = argparse.ArgumentParser(description="Check WCAG 2.2 AA/AAA contrast ratios offline.")
    parser.add_argument("--fg", help="Foreground hex color (e.g. #475569)")
    parser.add_argument("--bg", help="Background hex color (e.g. #ffffff)")
    parser.add_argument("--target", type=float, default=4.5, help="Minimum target ratio (default 4.5)")
    parser.add_argument("--csv", dest="csv_path", help="Batch CSV file with columns: label,fg,bg,target")
    parser.add_argument("--fail-on-error", action="store_true", help="Exit 1 if any pair fails target")
    args = parser.parse_args()

    pairs = []
    if args.csv_path:
        with Path(args.csv_path).open("r", encoding="utf-8", newline="") as fh:
            reader = csv.DictReader(fh)
            for row in reader:
                target = float(row.get("target") or args.target)
                pairs.append((row.get("label", "Pair"), row["fg"], row["bg"], target))
    elif args.fg and args.bg:
        pairs.append(("Pair", args.fg, args.bg, args.target))
    else:
        parser.print_help()
        return 1

    failures = 0
    for label, fg, bg, target in pairs:
        ratio = contrast_ratio(fg, bg)
        passed = ratio >= target
        if not passed:
            failures += 1
        status = "PASS" if passed else "FAIL"
        print(f"[{status}] {label}: {fg} on {bg} -> {ratio:.2f}:1 (target >= {target:.1f}:1)")

    if args.fail_on_error and failures > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
