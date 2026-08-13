#!/usr/bin/env python3
"""List Farey fractions together with their rhythm strings.

Reconstructed from the Farey-sequence cell embedded in Carlo M. Russian's 2024
MSc thesis, "Mathematical Puzzles in Music". The deliberately direct algorithm
mirrors the thesis: construct reduced fractions with bounded denominator, remove
duplicates through ``Fraction``, then sort them.
"""

from __future__ import annotations

import argparse
from fractions import Fraction
from pathlib import Path
import sys

# Permit direct execution from this directory without installing a package.
CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

from rhythm_strings import polyrhythm_string  # noqa: E402


def farey_sequence(order: int) -> list[Fraction]:
    """Return the Farey sequence of the requested positive order."""

    if isinstance(order, bool) or not isinstance(order, int):
        raise TypeError("The Farey order must be an integer.")
    if order < 1:
        raise ValueError("The Farey order must be at least 1.")

    fractions = {Fraction(0, 1), Fraction(1, 1)}
    for denominator in range(2, order + 1):
        for numerator in range(1, denominator):
            fractions.add(Fraction(numerator, denominator))
    return sorted(fractions)


def formatted_dictionary(order: int) -> list[str]:
    """Return display lines for the thesis's 'polyrhythm dictionary'."""

    lines: list[str] = []
    for fraction in farey_sequence(order):
        a, b = fraction.numerator, fraction.denominator
        if a == 0:
            lines.append("0:1")
        else:
            lines.append(f"{a}:{b} {polyrhythm_string(a, b)}")
    return lines


def are_farey_neighbours(left: Fraction, right: Fraction) -> bool:
    """Return whether two reduced fractions satisfy the Farey-neighbour criterion."""

    return abs(left.numerator * right.denominator - left.denominator * right.numerator) == 1


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Print a Farey sequence and the corresponding rhythm strings."
    )
    parser.add_argument("order", type=int, help="Farey-sequence order")
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    try:
        lines = formatted_dictionary(args.order)
    except (TypeError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
