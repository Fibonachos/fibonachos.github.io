#!/usr/bin/env python3
"""Generate a two-track MIDI file for a two-part polyrhythm.

The timing follows the Python cell embedded in Carlo M. Russian's 2024 MSc
thesis, "Mathematical Puzzles in Music": the two rhythms complete each cycle in
``sqrt(a*b)`` MIDI beats, and the example repeats for five cycles by default.

The thesis used MIDIUtil. This reconstruction uses ``mido`` only as a compatible
MIDI writer; the event times, pitches, durations, tempo, and cycle structure are
preserved.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path

from mido import Message, MetaMessage, MidiFile, MidiTrack, bpm2tempo


TICKS_PER_BEAT = 960


def _validate_positive_int(value: int, label: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{label} must be an integer.")
    if value <= 0:
        raise ValueError(f"{label} must be positive.")


def _absolute_note_events(
    count: int,
    cycle_count: int,
    cycle_length_beats: float,
    pitch: int,
    channel: int,
    velocity: int,
) -> list[tuple[int, int, Message]]:
    """Create sortable absolute-tick note-on and note-off events."""

    events: list[tuple[int, int, Message]] = []
    step_beats = cycle_length_beats / count
    duration_beats = 1 / count
    note_total = cycle_count * count

    for index in range(note_total):
        start_tick = round(index * step_beats * TICKS_PER_BEAT)
        end_tick = round((index * step_beats + duration_beats) * TICKS_PER_BEAT)
        events.append(
            (start_tick, 1, Message("note_on", note=pitch, velocity=velocity, channel=channel))
        )
        events.append(
            (end_tick, 0, Message("note_off", note=pitch, velocity=0, channel=channel))
        )
    return events


def _track_from_events(name: str, events: list[tuple[int, int, Message]]) -> MidiTrack:
    track = MidiTrack()
    track.append(MetaMessage("track_name", name=name, time=0))
    last_tick = 0
    for absolute_tick, _priority, message in sorted(events, key=lambda item: (item[0], item[1])):
        message.time = absolute_tick - last_tick
        track.append(message)
        last_tick = absolute_tick
    track.append(MetaMessage("end_of_track", time=0))
    return track


def write_polyrhythm_midi(
    a: int,
    b: int,
    output_path: str | Path,
    *,
    bpm: int = 80,
    pitch_a: int = 60,
    pitch_b: int = 64,
    cycles: int = 5,
    velocity: int = 100,
) -> Path:
    """Write a MIDI rendering of the thesis polyrhythm model."""

    for value, label in ((a, "a"), (b, "b"), (bpm, "bpm"), (cycles, "cycles")):
        _validate_positive_int(value, label)
    if not 0 <= pitch_a <= 127 or not 0 <= pitch_b <= 127:
        raise ValueError("MIDI pitches must lie between 0 and 127.")
    if not 1 <= velocity <= 127:
        raise ValueError("MIDI velocity must lie between 1 and 127.")

    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)

    cycle_length_beats = math.sqrt(a * b)
    midi = MidiFile(type=1, ticks_per_beat=TICKS_PER_BEAT)

    conductor = MidiTrack()
    conductor.append(MetaMessage("track_name", name=f"{a}:{b} polyrhythm", time=0))
    conductor.append(MetaMessage("set_tempo", tempo=bpm2tempo(bpm), time=0))
    conductor.append(MetaMessage("time_signature", numerator=4, denominator=4, time=0))
    conductor.append(MetaMessage("end_of_track", time=0))
    midi.tracks.append(conductor)

    events_a = _absolute_note_events(
        a, cycles, cycle_length_beats, pitch_a, channel=0, velocity=velocity
    )
    events_b = _absolute_note_events(
        b, cycles, cycle_length_beats, pitch_b, channel=1, velocity=velocity
    )
    midi.tracks.append(_track_from_events(f"Rhythm {a}", events_a))
    midi.tracks.append(_track_from_events(f"Rhythm {b}", events_b))
    midi.save(output)
    return output


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Generate a two-track polyrhythm MIDI file.")
    parser.add_argument("a", type=int, help="Number of ticks in the first rhythm")
    parser.add_argument("b", type=int, help="Number of ticks in the second rhythm")
    parser.add_argument("output", type=Path, help="Output .mid path")
    parser.add_argument("--bpm", type=int, default=80)
    parser.add_argument("--pitch-a", type=int, default=60)
    parser.add_argument("--pitch-b", type=int, default=64)
    parser.add_argument("--cycles", type=int, default=5)
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    try:
        output = write_polyrhythm_midi(
            args.a,
            args.b,
            args.output,
            bpm=args.bpm,
            pitch_a=args.pitch_a,
            pitch_b=args.pitch_b,
            cycles=args.cycles,
        )
    except (TypeError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
    print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
