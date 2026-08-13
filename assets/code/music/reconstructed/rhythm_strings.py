#!/usr/bin/env python3
"""Generate the rhythm string associated with a two-part polyrhythm.

Reconstructed from Python code embedded in Carlo M. Russian's 2024 MSc thesis,
"Mathematical Puzzles in Music". The implementation keeps the thesis's integer
least-common-multiple grid: ``1`` marks a tick of the first rhythm, ``0`` a tick
of the second, and ``*`` a simultaneous tick.

The thesis works with positive ratios in lowest terms. This module validates that
convention rather than silently changing the input.
"""

from __future__ import annotations

import argparse
import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Ratio:
    """A positive, coprime rhythm ratio."""

    a: int
    b: int

    def __post_init__(self) -> None:
        if isinstance(self.a, bool) or isinstance(self.b, bool):
            raise TypeError("Ratio entries must be integers, not booleans.")
        if not isinstance(self.a, int) or not isinstance(self.b, int):
            raise TypeError("Ratio entries must be integers.")
        if self.a <= 0 or self.b <= 0:
            raise ValueError("Ratio entries must be positive.")
        if math.gcd(self.a, self.b) != 1:
            raise ValueError(
                f"The thesis uses ratios in lowest terms; reduce {self.a}:{self.b} first."
            )

    @property
    def expected_string_length(self) -> int:
        """Length including the initial simultaneous-tick symbol."""

        return self.a + self.b - 1


def polyrhythm_string(a: int, b: int) -> str:
    """Return the thesis rhythm string for the reduced ratio ``a:b``.

    Event times are represented exactly on an integer grid whose size is the
    least common multiple of ``a`` and ``b``. No floating-point comparison is
    used.
    """

    ratio = Ratio(a, b)
    grid_size = math.lcm(ratio.a, ratio.b)
    ticks_a = {(grid_size // ratio.a) * i for i in range(ratio.a)}
    ticks_b = {(grid_size // ratio.b) * i for i in range(ratio.b)}

    symbols: list[str] = []
    for position in range(grid_size):
        in_a = position in ticks_a
        in_b = position in ticks_b
        if in_a and in_b:
            symbols.append("*")
        elif in_a:
            symbols.append("1")
        elif in_b:
            symbols.append("0")

    result = "".join(symbols)
    if len(result) != ratio.expected_string_length:
        raise RuntimeError(
            "Unexpected rhythm-string length; the input or implementation is inconsistent."
        )
    return result


def common_prefix(left: str, right: str) -> str:
    """Return the common prefix of two strings."""

    end = 0
    for left_symbol, right_symbol in zip(left, right):
        if left_symbol != right_symbol:
            break
        end += 1
    return left[:end]


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate a rhythm string using the thesis integer-grid convention."
    )
    parser.add_argument("a", type=int, help="Number of ticks in the first rhythm")
    parser.add_argument("b", type=int, help="Number of ticks in the second rhythm")
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    try:
        result = polyrhythm_string(args.a, args.b)
    except (TypeError, ValueError, RuntimeError) as exc:
        raise SystemExit(str(exc)) from exc
    print(f"{args.a}:{args.b} | {result}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
