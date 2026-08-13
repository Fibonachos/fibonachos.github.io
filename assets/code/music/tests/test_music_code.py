#!/usr/bin/env python3
"""Regression tests for the reconstructed thesis code."""

from __future__ import annotations

from fractions import Fraction
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
RECONSTRUCTED = ROOT / "reconstructed"
if str(RECONSTRUCTED) not in sys.path:
    sys.path.insert(0, str(RECONSTRUCTED))

from farey_polyrhythms import are_farey_neighbours, farey_sequence  # noqa: E402
from polyrhythm_midi import write_polyrhythm_midi  # noqa: E402
from rhythm_strings import common_prefix, polyrhythm_string  # noqa: E402
from rotating_polygon_midi import polygon_note_events  # noqa: E402


class RhythmStringTests(unittest.TestCase):
    def test_examples_printed_in_the_thesis(self) -> None:
        self.assertEqual(polyrhythm_string(3, 2), "*101")
        self.assertEqual(
            polyrhythm_string(21, 13),
            "*10110101101101011010110110101101",
        )

    def test_expected_length(self) -> None:
        for a, b in ((1, 7), (2, 3), (3, 7), (5, 8), (13, 21)):
            self.assertEqual(len(polyrhythm_string(a, b)), a + b - 1)

    def test_non_fibonacci_farey_neighbour_example(self) -> None:
        left = Fraction(3, 7)
        right = Fraction(4, 9)
        self.assertTrue(are_farey_neighbours(left, right))
        left_string = polyrhythm_string(3, 7)
        right_string = polyrhythm_string(4, 9)
        self.assertEqual(left_string, "*00100100")
        self.assertEqual(right_string, "*00100100100")
        self.assertEqual(common_prefix(left_string, right_string), left_string)

    def test_rejects_unreduced_ratio(self) -> None:
        with self.assertRaises(ValueError):
            polyrhythm_string(4, 6)


class FareyTests(unittest.TestCase):
    def test_order_four(self) -> None:
        self.assertEqual(
            farey_sequence(4),
            [
                Fraction(0, 1),
                Fraction(1, 4),
                Fraction(1, 3),
                Fraction(1, 2),
                Fraction(2, 3),
                Fraction(3, 4),
                Fraction(1, 1),
            ],
        )


class MediaTests(unittest.TestCase):
    def test_midi_file_is_written(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            output = Path(temp_dir) / "three-against-two.mid"
            write_polyrhythm_midi(3, 2, output)
            self.assertTrue(output.exists())
            self.assertGreater(output.stat().st_size, 100)

    def test_pentagon_detects_repeated_chromatic_cycles(self) -> None:
        events = polygon_note_events(5, clockwise=False)
        pitches = [event.pitch for event in events]
        self.assertEqual(len(pitches), 60)
        self.assertEqual(len(set(pitches)), 12)
        self.assertEqual(pitches[:12], pitches[12:24])
        self.assertEqual(len({event.step for event in events}), len(events))


if __name__ == "__main__":
    unittest.main()
