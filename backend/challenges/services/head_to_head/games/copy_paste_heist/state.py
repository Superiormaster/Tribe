"""
Copy-Paste Heist game state.

The level definition is shared and immutable during a match.
Each player's runtime environment is independent.
"""

from copy import deepcopy


STATE_VERSION = 1

PHASE_WAITING = "waiting"
PHASE_PLAYING = "playing"
PHASE_COMPLETED = "completed"


class HeistState:
    """
    Creates and manages the initial Copy-Paste Heist state.
    """

    @staticmethod
    def create(level, player_one_id, player_two_id):
        if not isinstance(level, dict):
            raise ValueError("Level must be a dictionary.")

        if not player_one_id or not player_two_id:
            raise ValueError("Both player IDs are required.")

        if player_one_id == player_two_id:
            raise ValueError("Players must have different IDs.")

        required_fields = (
            "width",
            "height",
            "player_start",
            "exit",
            "objects",
            "hazards",
            "switches",
            "doors",
        )

        for field in required_fields:
            if field not in level:
                raise ValueError(
                    f"Level is missing required field: {field}"
                )

        player_start = deepcopy(level["player_start"])

        return {
            "version": STATE_VERSION,
            "phase": PHASE_PLAYING,

            # Shared level definition.
            "level": deepcopy(level),

            # Independent runtime state for each player.
            "players": {
                str(player_one_id): HeistState._create_player_state(
                    level,
                    player_start,
                ),
                str(player_two_id): HeistState._create_player_state(
                    level,
                    player_start,
                ),
            },

            "winner_id": None,
            "completed_at": None,
            "completion_reason": None,
        }

    @staticmethod
    def _create_player_state(level, player_start):
        return {
            "position": deepcopy(player_start),

            # Object positions and states are independent per player.
            "objects": deepcopy(level["objects"]),

            "switches": deepcopy(level["switches"]),
            "doors": deepcopy(level["doors"]),

            # The player can hold one copied object at a time.
            "clipboard": None,

            "moves": 0,
            "actions_taken": 0,
            "score": 0,

            "completed": False,
            "completed_at": None,
            "submitted": False,
        }

    @staticmethod
    def get_player_state(state, player_id):
        if not isinstance(state, dict):
            raise ValueError("Invalid game state.")

        players = state.get("players", {})
        player_key = str(player_id)

        if player_key not in players:
            raise ValueError("Player is not part of this match.")

        return players[player_key]

    @staticmethod
    def get_level(state):
        if not isinstance(state, dict):
            raise ValueError("Invalid game state.")

        level = state.get("level")

        if not isinstance(level, dict):
            raise ValueError("Game level is missing.")

        return level