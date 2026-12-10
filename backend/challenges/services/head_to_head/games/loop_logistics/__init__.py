"""
Loop Logistics game package.

A strategy and optimization game built around:
- Connecting transport stations.
- Creating delivery routes.
- Managing resources.
- Completing delivery objectives.
- Optimizing network efficiency.

The game uses Tribe's existing match infrastructure.
"""

from .engine import LoopLogisticsGame

GAME_TYPE = "loop_logistics"

ACTIONS = (
    "connect",
    "disconnect",
    "assign_route",
    "dispatch",
    "submit",
)

__all__ = [
    "GAME_TYPE",
    "ACTIONS",
    "LoopLogisticsGame",
]