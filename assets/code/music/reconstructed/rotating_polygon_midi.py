#!/usr/bin/env python3
"""Generate MIDI events from a regular polygon rotating on the circle of fifths.

This is a compatibility reconstruction of the Python cell embedded in Carlo M.
Russian's 2024 MSc thesis, "Mathematical Puzzles in Music". The geometric loop,
0.1-degree angular increments, circle-of-fifths pitch order, matching tolerance,
and note timing follow the submitted source. MIDI writing uses ``mido`` instead of
MIDIUtil.

The originating rotating-polygon setup is attributed in the thesis to AlgoMotion;
the thesis identifies the subsequent code and mathematical analysis as the
author's work.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import math
from pathlib import Path

from mido import Message, MetaMessage, MidiFile, MidiTrack, bpm2tempo
import numpy as np


TICKS_PER_BEAT = 960
CIRCLE_OF_FIFTHS_PITCHES = [60, 67, 62, 69, 64, 71, 66, 61, 68, 63, 70, 65]
NOTE_NAMES = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"]


@dataclass(frozen=True)
class PolygonNoteEvent:
    step: int
    time_beats: float
    pitch: int
    note_name: str


def polygon_note_events(
    num_sides: int,
    *,
    clockwise: bool = False,
    steps: int = 3600,
    tolerance: float = 1e-3,
) -> list[PolygonNoteEvent]:
    """Return events detected by the thesis's discretised geometric loop."""

    if isinstance(num_sides, bool) or not isinstance(num_sides, int):
        raise TypeError("num_sides must be an integer.")
    if num_sides < 2:
        raise ValueError("num_sides must be at least 2.")
    if steps <= 0:
        raise ValueError("steps must be positive.")
    if tolerance <= 0:
        raise ValueError("tolerance must be positive.")

    circle_angles = np.linspace(
        np.pi / 2,
        np.pi / 2 + 2 * np.pi,
        len(CIRCLE_OF_FIFTHS_PITCHES),
        endpoint=False,
    )
    circle_points = np.vstack((np.cos(circle_angles), np.sin(circle_angles))).T

    polygon_angles = np.linspace(
        np.pi / 2, np.pi / 2 + 2 * np.pi, num_sides, endpoint=False
    )
    polygon_points = np.vstack((np.cos(polygon_angles), np.sin(polygon_angles))).T

    increment = np.pi / 1800 * (-1 if clockwise else 1)
    events: list[PolygonNoteEvent] = []

    for step in range(steps):
        for polygon_point in polygon_points:
            for index, circle_point in enumerate(circle_points):
                if np.linalg.norm(polygon_point - circle_point) < tolerance:
                    events.append(
                        PolygonNoteEvent(
                            step=step,
                            time_beats=step * 0.005,
                            pitch=CIRCLE_OF_FIFTHS_PITCHES[index],
                            note_name=NOTE_NAMES[index],
                        )
                    )
        polygon_angles = polygon_angles + increment
        polygon_points = np.vstack((np.cos(polygon_angles), np.sin(polygon_angles))).T

    return events


def write_rotating_polygon_midi(
    num_sides: int,
    output_path: str | Path,
    *,
    clockwise: bool = False,
    bpm: int = 60,
    duration_beats: float = 0.5,
    velocity: int = 100,
) -> Path:
    """Write the detected polygon/circle intersections to a MIDI file."""

    if bpm <= 0:
        raise ValueError("bpm must be positive.")
    if duration_beats <= 0:
        raise ValueError("duration_beats must be positive.")
    if not 1 <= velocity <= 127:
        raise ValueError("velocity must lie between 1 and 127.")

    events = polygon_note_events(num_sides, clockwise=clockwise)
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)

    midi = MidiFile(type=0, ticks_per_beat=TICKS_PER_BEAT)
    track = MidiTrack()
    midi.tracks.append(track)
    direction = "clockwise" if clockwise else "anti-clockwise"
    track.append(
        MetaMessage(
            "track_name", name=f"{num_sides}-gon, {direction}", time=0
        )
    )
    track.append(MetaMessage("set_tempo", tempo=bpm2tempo(bpm), time=0))

    absolute_events: list[tuple[int, int, Message]] = []
    for event in events:
        start_tick = round(event.time_beats * TICKS_PER_BEAT)
        end_tick = round((event.time_beats + duration_beats) * TICKS_PER_BEAT)
        absolute_events.append(
            (start_tick, 1, Message("note_on", note=event.pitch, velocity=velocity, channel=0))
        )
        absolute_events.append(
            (end_tick, 0, Message("note_off", note=event.pitch, velocity=0, channel=0))
        )

    last_tick = 0
    for absolute_tick, _priority, message in sorted(
        absolute_events, key=lambda item: (item[0], item[1])
    ):
        message.time = absolute_tick - last_tick
        track.append(message)
        last_tick = absolute_tick
    track.append(MetaMessage("end_of_track", time=0))
    midi.save(output)
    return output


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate a rotating-polygon circle-of-fifths MIDI file."
    )
    parser.add_argument("num_sides", type=int)
    parser.add_argument("output", type=Path)
    parser.add_argument("--clockwise", action="store_true")
    parser.add_argument("--bpm", type=int, default=60)
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    try:
        output = write_rotating_polygon_midi(
            args.num_sides, args.output, clockwise=args.clockwise, bpm=args.bpm
        )
    except (TypeError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
    print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
