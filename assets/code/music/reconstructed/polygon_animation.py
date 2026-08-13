#!/usr/bin/env python3
"""Run the rotating-polygon visualisation described in the MSc thesis.

Reconstructed from the Pygame cell embedded in Carlo M. Russian's 2024 thesis,
"Mathematical Puzzles in Music". Press Space to pause or resume and Escape to
quit. The web portfolio contains a small browser port of the same geometry so the
animation can be inspected without installing Pygame.
"""

from __future__ import annotations

import argparse

import numpy as np
import pygame


NOTE_NAMES = ["C", "F", "Bb", "Eb", "Ab", "Db", "F#", "B", "E", "A", "D", "G"]


def run_animation(num_sides: int = 5, clockwise: bool = True) -> None:
    if num_sides < 2:
        raise ValueError("num_sides must be at least 2.")

    width, height = 800, 600
    center = (width // 2, height // 2)
    radius = 250
    label_radius = radius + 24
    font_size = 30
    tolerance = 10

    circle_angles = np.linspace(np.pi / 2, np.pi / 2 + 2 * np.pi, 12, endpoint=False)
    circle_points = np.vstack(
        (
            center[0] + radius * np.cos(circle_angles),
            center[1] + radius * np.sin(circle_angles),
        )
    ).T
    polygon_angles = np.linspace(
        np.pi / 2, np.pi / 2 + 2 * np.pi, num_sides, endpoint=False
    )
    polygon_points = np.vstack(
        (
            center[0] + radius * np.cos(polygon_angles),
            center[1] + radius * np.sin(polygon_angles),
        )
    ).T

    pygame.init()
    screen = pygame.display.set_mode((width, height))
    pygame.display.set_caption("Rotating polygons on the circle of fifths")
    clock = pygame.time.Clock()
    font = pygame.font.Font(None, font_size)

    black = (18, 18, 18)
    white = (238, 238, 236)
    green = (89, 167, 103)
    red = (199, 75, 52)

    running = True
    paused = False
    while running:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_SPACE:
                    paused = not paused
                elif event.key == pygame.K_ESCAPE:
                    running = False

        screen.fill(black)
        if not paused:
            polygon_angles += np.pi / 1800 * (-1 if clockwise else 1)
            polygon_points[:, 0] = center[0] + radius * np.cos(polygon_angles)
            polygon_points[:, 1] = center[1] + radius * np.sin(polygon_angles)

        pygame.draw.circle(screen, white, center, radius, 1)
        for index, point in enumerate(circle_points):
            distances = np.linalg.norm(polygon_points - point, axis=1)
            close = bool(np.any(distances < tolerance))
            colour = red if close else white
            pygame.draw.circle(screen, colour, point.astype(int), 5)
            label_position = center + label_radius * np.array(
                [np.cos(circle_angles[index]), np.sin(circle_angles[index])]
            )
            label_surface = font.render(NOTE_NAMES[index], True, colour)
            label_rect = label_surface.get_rect(center=label_position.astype(int))
            screen.blit(label_surface, label_rect)

        pygame.draw.polygon(screen, green, polygon_points, 2)
        pygame.display.flip()
        clock.tick(60)

    pygame.quit()


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run the reconstructed Pygame animation.")
    parser.add_argument("--sides", type=int, default=5)
    parser.add_argument(
        "--anti-clockwise",
        action="store_true",
        help="Rotate anti-clockwise instead of the thesis cell's clockwise default.",
    )
    return parser


def main() -> int:
    args = _build_parser().parse_args()
    try:
        run_animation(args.sides, clockwise=not args.anti_clockwise)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
