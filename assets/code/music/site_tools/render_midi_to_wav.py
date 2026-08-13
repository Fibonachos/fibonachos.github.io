#!/usr/bin/env python3
"""Render a MIDI file to a small browser-ready source WAV.

This utility was written for the portfolio conversion workflow. It is not part of
the original thesis implementation. It uses a deliberately simple additive
synthesizer so that the public audio can be regenerated without a proprietary
sound library or an undocumented SoundFont.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path
import wave

from mido import MidiFile, merge_tracks, tick2second
import numpy as np


@dataclass
class Note:
    start: float
    end: float
    pitch: int
    velocity: int
    channel: int


def read_notes(path: str | Path) -> list[Note]:
    midi = MidiFile(path)
    tempo = 500_000
    absolute_seconds = 0.0
    active: dict[tuple[int, int], list[tuple[float, int]]] = {}
    notes: list[Note] = []

    for message in merge_tracks(midi.tracks):
        absolute_seconds += tick2second(message.time, midi.ticks_per_beat, tempo)
        if message.type == "set_tempo":
            tempo = message.tempo
            continue
        if message.type == "note_on" and message.velocity > 0:
            active.setdefault((message.channel, message.note), []).append(
                (absolute_seconds, message.velocity)
            )
        elif message.type in {"note_off", "note_on"}:
            key = (message.channel, message.note)
            starts = active.get(key)
            if starts:
                start, velocity = starts.pop(0)
                notes.append(
                    Note(
                        start=start,
                        end=max(absolute_seconds, start + 0.02),
                        pitch=message.note,
                        velocity=velocity,
                        channel=message.channel,
                    )
                )

    final_time = absolute_seconds
    for (channel, pitch), starts in active.items():
        for start, velocity in starts:
            notes.append(
                Note(
                    start=start,
                    end=max(final_time, start + 0.1),
                    pitch=pitch,
                    velocity=velocity,
                    channel=channel,
                )
            )
    return notes


def midi_pitch_frequency(pitch: int) -> float:
    return 440.0 * 2.0 ** ((pitch - 69) / 12.0)


def _envelope(length: int, sample_rate: int) -> np.ndarray:
    attack = max(1, min(length, int(0.008 * sample_rate)))
    release = max(1, min(length, int(0.08 * sample_rate)))
    sustain_end = max(attack, length - release)
    envelope = np.ones(length, dtype=np.float64)
    envelope[:attack] = np.linspace(0.0, 1.0, attack, endpoint=False)
    if sustain_end < length:
        envelope[sustain_end:] = np.linspace(1.0, 0.0, length - sustain_end)
    return envelope


def synthesize(notes: list[Note], sample_rate: int = 44_100) -> np.ndarray:
    if not notes:
        raise ValueError("The MIDI file contains no note events.")

    duration = max(note.end for note in notes) + 0.25
    sample_count = int(np.ceil(duration * sample_rate))
    stereo = np.zeros((sample_count, 2), dtype=np.float64)

    for note in notes:
        start_index = max(0, int(round(note.start * sample_rate)))
        end_index = min(sample_count, int(round(note.end * sample_rate)))
        if end_index <= start_index:
            continue
        length = end_index - start_index
        t = np.arange(length, dtype=np.float64) / sample_rate
        frequency = midi_pitch_frequency(note.pitch)

        # A restrained two-part tone: fundamental plus quiet second harmonic.
        signal = np.sin(2 * np.pi * frequency * t)
        signal += 0.22 * np.sin(2 * np.pi * 2 * frequency * t)
        signal *= _envelope(length, sample_rate)
        signal *= 0.18 * (note.velocity / 127.0)

        # Separate the two polyrhythm parts slightly in the stereo field.
        pan = -0.28 if note.channel % 2 == 0 else 0.28
        left_gain = np.sqrt((1.0 - pan) / 2.0)
        right_gain = np.sqrt((1.0 + pan) / 2.0)
        stereo[start_index:end_index, 0] += signal * left_gain
        stereo[start_index:end_index, 1] += signal * right_gain

    peak = float(np.max(np.abs(stereo)))
    if peak > 0:
        stereo *= min(1.0, 0.88 / peak)
    return stereo


def write_wav(samples: np.ndarray, output_path: str | Path, sample_rate: int) -> Path:
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(samples, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype("<i2")
    with wave.open(str(output), "wb") as handle:
        handle.setnchannels(2)
        handle.setsampwidth(2)
        handle.setframerate(sample_rate)
        handle.writeframes(pcm.tobytes())
    return output


def render_midi(path: str | Path, output_path: str | Path, sample_rate: int = 44_100) -> Path:
    return write_wav(synthesize(read_notes(path), sample_rate), output_path, sample_rate)


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Render MIDI to WAV with a simple synthesizer.")
    parser.add_argument("midi", type=Path)
    parser.add_argument("wav", type=Path)
    parser.add_argument("--sample-rate", type=int, default=44_100)
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    if args.sample_rate < 8_000:
        raise SystemExit("sample-rate must be at least 8000 Hz")
    output = render_midi(args.midi, args.wav, args.sample_rate)
    print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
