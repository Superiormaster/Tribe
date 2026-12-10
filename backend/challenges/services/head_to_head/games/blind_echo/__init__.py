"""
Blind Echo game package.

Genre:
    Exploration / Memory / Puzzle

Core mechanic:
    Players navigate a hidden maze using sonar pulses
    to temporarily reveal nearby walls.

Supported modes:
    - Head-to-Head
    - Season
    - Practice

The package uses Tribe's existing match infrastructure.
"""
from .engine import BlindEchoGame

GAME_TYPE = "blind_echo"

ACTIONS = (
    "move",
    "sonar",
    "submit",
)

DIFFICULTIES = (
    "easy",
    "medium",
    "hard",
)

__all__ = [
    "GAME_TYPE",
    "ACTIONS",
    "DIFFICULTIES",
    "BlindEchoGame",
]