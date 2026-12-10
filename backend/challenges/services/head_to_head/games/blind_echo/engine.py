"""
Blind Echo authoritative game engine.

Supports Tribe's existing:
- Head-to-Head matches.
- Season fixtures.
- Practice matches.

Responsibilities:
- Initialize the shared maze challenge.
- Maintain independent player exploration states.
- Expose player-specific visibility.
- Validate movement and sonar actions.
- Process player actions.
- Track explored walkable cells.
- Calculate gameplay scores.
- Determine completion and results.

Does not implement:
- Matchmaking.
- Season management or season points.
- Bot decision-making.
- TRBC or reputation.
- Wallet transactions.
- Financial settlement.

Security:
- The complete maze remains server-side.
- Players receive only their currently visible cells and walls.
- All movement is validated against the authoritative maze.
"""

from copy import deepcopy
from datetime import timedelta

from django.utils import timezone as django_timezone

from ...state import HeadToHeadState

from .maze_generator import generate_maze
from .maze_validator import ensure_valid_maze
from .movement import move_player, is_at_exit
from .visibility import build_player_view
from .sonar import (
    DEFAULT_SONAR_CHARGES,
    DEFAULT_SONAR_RADIUS,
    activate_sonar,
    remove_expired_reveals,
)
from . import scoring as BlindEchoScoring


class BlindEchoGame:

    GAME_TYPE = "blind_echo"

    ACTIONS = (
        "move",
        "sonar",
        "submit",
    )

    ROUND_DURATIONS = {
        "easy": 180,
        "medium": 240,
        "hard": 300,
    }

    MAZE_DIMENSIONS = {
        "easy": (8, 8),
        "medium": (12, 12),
        "hard": (16, 16),
    }

    INITIAL_SONAR_CHARGES = DEFAULT_SONAR_CHARGES

    # ---------------------------------------------------------
    # GAME INITIALIZATION
    # ---------------------------------------------------------

    @classmethod
    def start(cls, round_obj, *, seed=None):
        """
        Initialize a Blind Echo round.

        Both players receive the same maze challenge.
        Their positions, exploration, sonar charges and
        gameplay statistics remain independent.
        """

        match = round_obj.match

        player_one_id = match.player_one_id
        player_two_id = match.player_two_id

        if not player_one_id or not player_two_id:
            raise ValueError(
                "Both players are required."
            )

        if player_one_id == player_two_id:
            raise ValueError(
                "Players must be different."
            )

        difficulty = cls._get_difficulty(match)

        duration = cls.ROUND_DURATIONS[difficulty]

        width, height = cls.MAZE_DIMENSIONS[difficulty]

        started_at = django_timezone.now()

        ends_at = started_at + timedelta(
            seconds=duration
        )

        maze = generate_maze(
            width=width,
            height=height,
            seed=seed,
        )

        ensure_valid_maze(maze)

        players = {}

        for player_id in (
            player_one_id,
            player_two_id,
        ):
            player = cls._create_player_state(maze)

            cls._observe_player(
                maze,
                player,
            )

            players[str(player_id)] = player

        state = {
            "version": 1,
            "game": cls.GAME_TYPE,
            "phase": "playing",

            "difficulty": difficulty,
            "seed": seed,

            # Full maze is server-side only.
            "maze": maze,

            "players": players,

            "started_at": started_at.isoformat(),
            "ends_at": ends_at.isoformat(),

            "winner_id": None,
            "completed_at": None,
            "completion_reason": None,
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "state": state,
            "ends_at": ends_at,
        }

    # ---------------------------------------------------------
    # PLAYER VIEW
    # ---------------------------------------------------------

    @classmethod
    def get_player_view(cls, round_obj, user_id):
        """
        Return only the information visible to one player.

        The complete maze, hidden walls and undiscovered
        exit position are never returned.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            raise ValueError(
                "Blind Echo state does not exist."
            )

        player = cls._get_player_state(
            state,
            user_id,
        )

        player_view = build_player_view(
            maze=state["maze"],
            position=player["position"],
            sonar_reveals=player["sonar_reveals"],
            turn_number=player["turn_number"],
        )

        return {
            "game": cls.GAME_TYPE,
            "phase": state["phase"],
            "difficulty": state["difficulty"],

            "maze": player_view,

            "position": deepcopy(
                player["position"]
            ),

            "sonar_charges": player["sonar_charges"],

            "stats": deepcopy(
                player["stats"]
            ),

            "score": player["score"],

            "score_breakdown": deepcopy(
                player["score_breakdown"]
            ),

            "score_statistics": deepcopy(
                player["score_statistics"]
            ),

            "exit_discovered": player["exit_discovered"],

            "completed": player["completed"],

            "submitted": player["submitted"],

            "winner_id": state["winner_id"],

            "started_at": state["started_at"],
            "ends_at": state["ends_at"],
        }

    # ---------------------------------------------------------
    # ACTION VALIDATION
    # ---------------------------------------------------------

    @classmethod
    def validate_action(
        cls,
        round_obj,
        user,
        action,
        value,
    ):
        """
        Validate an action without modifying game state.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False, "Game state does not exist."

        if state.get("phase") != "playing":
            return False, "This game is no longer active."

        if not cls._is_participant(
            round_obj.match,
            user.id,
        ):
            return False, "You are not part of this match."

        if cls.is_expired(round_obj):
            return False, "The game has expired."

        player = cls._get_player_state(
            state,
            user.id,
        )

        if player["submitted"]:
            return False, "You have already submitted."

        if player["completed"]:
            return False, (
                "You have already reached the exit."
            )

        if action not in cls.ACTIONS:
            return False, "Unsupported action."

        if not isinstance(value, dict):
            return False, "Action value must be an object."

        if action == "move":
            return cls._validate_move(
                state["maze"],
                player,
                value,
            )

        if action == "sonar":
            return cls._validate_sonar(
                state["maze"],
                player,
                value,
            )

        if action == "submit":
            return cls._validate_submit(player)

        return False, "Invalid action."

    @staticmethod
    def _validate_move(maze, player, value):

        direction = value.get("direction")

        if not isinstance(direction, str):
            return False, "A movement direction is required."

        valid, destination, error = move_player(
            maze,
            player["position"],
            direction.lower(),
        )

        if not valid:
            return False, error

        return True, None

    @classmethod
    def _validate_sonar(cls, maze, player, value):

        radius = value.get(
            "radius",
            DEFAULT_SONAR_RADIUS,
        )

        if (
            isinstance(radius, bool)
            or not isinstance(radius, int)
        ):
            return False, (
                "Sonar radius must be an integer."
            )

        return cls._check_sonar(
            maze,
            player,
            radius,
        )

    @staticmethod
    def _check_sonar(maze, player, radius):

        from .sonar import validate_sonar_action

        return validate_sonar_action(
            maze=maze,
            position=player["position"],
            charges=player["sonar_charges"],
            turn_number=player["turn_number"],
            radius=radius,
        )

    @staticmethod
    def _validate_submit(player):

        if not player["completed"]:
            return False, (
                "You must reach the exit before submitting."
            )

        return True, None

    # ---------------------------------------------------------
    # ACTION PROCESSING
    # ---------------------------------------------------------

    @classmethod
    def score_action(
        cls,
        round_obj,
        user,
        action,
        value,
    ):
        """
        Process an accepted player action.

        All movement, visibility and scoring updates
        are controlled by the server.
        """

        valid, error = cls.validate_action(
            round_obj,
            user,
            action,
            value,
        )

        if not valid:
            raise ValueError(error)

        state = HeadToHeadState.get(round_obj)

        player = cls._get_player_state(
            state,
            user.id,
        )

        if action == "move":
            cls._process_move(
                state["maze"],
                player,
                value,
            )

        elif action == "sonar":
            cls._process_sonar(
                state["maze"],
                player,
                value,
            )

        elif action == "submit":
            player["submitted"] = True

        player["stats"]["actions_taken"] += 1

        cls._update_player_score(
            player,
            state["maze"],
        )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "success": True,
            "action": action,
            "player_view": cls.get_player_view(
                round_obj,
                user.id,
            ),
        }

    @classmethod
    def _process_move(cls, maze, player, value):

        direction = value["direction"].lower()

        success, destination, error = move_player(
            maze,
            player["position"],
            direction,
        )

        if not success:
            raise ValueError(error)

        player["position"] = destination

        player["turn_number"] += 1

        player["stats"]["movement_count"] += 1

        # Discover all currently visible walkable cells.
        cls._observe_player(
            maze,
            player,
        )

        if is_at_exit(
            destination,
            maze["exit"],
        ):
            player["completed"] = True

            player["exit_discovered"] = True

            player["completed_at"] = (
                django_timezone.now().isoformat()
            )

        cls._remove_expired_reveals(player)

    @classmethod
    def _process_sonar(cls, maze, player, value):

        radius = value.get(
            "radius",
            DEFAULT_SONAR_RADIUS,
        )

        success, updated_charges, reveal, error = (
            activate_sonar(
                maze=maze,
                position=player["position"],
                charges=player["sonar_charges"],
                turn_number=player["turn_number"],
                radius=radius,
            )
        )

        if not success:
            raise ValueError(error)

        player["sonar_charges"] = updated_charges

        player["sonar_reveals"].append(
            reveal
        )

        player["turn_number"] += 1

        player["stats"]["sonar_used"] += 1

        # Sonar reveals additional walkable cells.
        cls._observe_player(
            maze,
            player,
        )

        cls._remove_expired_reveals(player)

    # ---------------------------------------------------------
    # VISIBILITY AND EXPLORATION
    # ---------------------------------------------------------

    @classmethod
    def _observe_player(cls, maze, player):
        """
        Record every currently visible walkable cell.

        A cell discovered through normal vision or sonar
        contributes to exploration scoring.

        Hidden walls are never counted as explored cells.
        """

        view = build_player_view(
            maze=maze,
            position=player["position"],
            sonar_reveals=player["sonar_reveals"],
            turn_number=player["turn_number"],
        )

        visible_cells = view.get(
            "visible_cells",
            [],
        )

        visible_walls = {
            cls._coordinate_key(position)
            for position in view.get(
                "visible_walls",
                [],
            )
        }

        explored = set(
            player["explored_cells"]
        )

        for position in visible_cells:

            key = cls._coordinate_key(position)

            if key in visible_walls:
                continue

            explored.add(key)

        player["explored_cells"] = sorted(
            explored
        )

        player["stats"]["explored_cells"] = len(
            explored
        )

    @staticmethod
    def _coordinate_key(position):

        if (
            not isinstance(position, (list, tuple))
            or len(position) != 2
        ):
            raise ValueError(
                "Invalid maze coordinate."
            )

        x, y = position

        if (
            isinstance(x, bool)
            or isinstance(y, bool)
            or not isinstance(x, int)
            or not isinstance(y, int)
        ):
            raise ValueError(
                "Maze coordinates must be integers."
            )

        return f"{x},{y}"

    @staticmethod
    def _remove_expired_reveals(player):

        player["sonar_reveals"] = (
            remove_expired_reveals(
                player["sonar_reveals"],
                player["turn_number"],
            )
        )

    # ---------------------------------------------------------
    # COMPLETION AND EXPIRY
    # ---------------------------------------------------------

    @classmethod
    def is_complete(cls, round_obj):
        """
        Determine whether both players have completed
        and submitted their gameplay.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False

        players = list(
            state.get("players", {}).values()
        )

        if len(players) != 2:
            return False

        return all(
            player["submitted"]
            for player in players
        )

    @classmethod
    def is_expired(cls, round_obj):

        state = HeadToHeadState.get(round_obj)

        if not state:
            return False

        ends_at = cls._parse_datetime(
            state.get("ends_at")
        )

        if ends_at is None:
            return False

        return django_timezone.now() >= ends_at

    # ---------------------------------------------------------
    # FINAL RESULTS
    # ---------------------------------------------------------

    @classmethod
    def finish(cls, round_obj):
        """
        Finalize gameplay results.

        Does not award TRBC, reputation or season points.
        """

        state = HeadToHeadState.get(round_obj)

        if not state:
            raise ValueError(
                "Blind Echo state does not exist."
            )

        if state["phase"] == "completed":
            return state

        if (
            not cls.is_complete(round_obj)
            and not cls.is_expired(round_obj)
        ):
            raise ValueError(
                "Game cannot finish before completion or expiry."
            )

        for player in state["players"].values():

            cls._update_player_score(
                player,
                state["maze"],
            )

        player_items = list(
            state["players"].items()
        )

        ranked = sorted(
            player_items,
            key=lambda item: (
                item[1]["score"],
                item[1]["completed"],
                -item[1]["stats"]["movement_count"],
                -item[1]["stats"]["sonar_used"],
            ),
            reverse=True,
        )

        first_id, first_player = ranked[0]
        second_id, second_player = ranked[1]

        if first_player["score"] > second_player["score"]:
            winner_id = first_id

        elif first_player["score"] < second_player["score"]:
            winner_id = second_id

        else:
            winner_id = None

        state["phase"] = "completed"

        state["winner_id"] = winner_id

        state["completed_at"] = (
            django_timezone.now().isoformat()
        )

        state["completion_reason"] = (
            "both_submitted"
            if cls.is_complete(round_obj)
            else "time_expired"
        )

        state["results"] = {
            player_id: {
                "score": player["score"],

                "breakdown": deepcopy(
                    player["score_breakdown"]
                ),

                "statistics": deepcopy(
                    player["score_statistics"]
                ),

                "stats": deepcopy(
                    player["stats"]
                ),

                "completed": player["completed"],

                "exit_discovered": (
                    player["exit_discovered"]
                ),
            }
            for player_id, player in player_items
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return state

    # ---------------------------------------------------------
    # SCORING
    # ---------------------------------------------------------

    @classmethod
    def _update_player_score(cls, player, maze):
        """
        Calculate gameplay score using the authoritative maze.

        Movement efficiency and excess movement penalties
        are finalized only after reaching the exit.

        Incomplete players still receive exploration and
        sonar scoring without being penalized for not
        completing the shortest route.
        """

        total_cells = cls._get_walkable_cell_count(
            maze
        )

        explored_count = len(
            set(player["explored_cells"])
        )

        shortest_path_length = (
            cls._get_shortest_path_length(maze)
        )

        if player["completed"]:
            scoring_shortest_path = (
                shortest_path_length
            )
        else:
            # Prevent incomplete players from being penalized
            # for not having completed the shortest route.
            scoring_shortest_path = (
                player["stats"]["movement_count"]
            )

        result = BlindEchoScoring.calculate_score(
            explored_cells=explored_count,
            total_cells=total_cells,
            movement_count=player["stats"]["movement_count"],
            shortest_path_length=scoring_shortest_path,
            sonar_used=player["stats"]["sonar_used"],
            sonar_available=cls.INITIAL_SONAR_CHARGES,
            completed=player["completed"],
            exit_discovered=player["exit_discovered"],
        )

        player["score"] = result["score"]

        player["score_breakdown"] = result["breakdown"]

        player["score_statistics"] = (
            result["statistics"]
        )

        player["stats"]["explored_cells"] = explored_count

    @staticmethod
    def _get_walkable_cell_count(maze):

        total_cells = (
            maze["width"] * maze["height"]
        )

        wall_count = len(
            maze["walls"]
        )

        walkable_cells = total_cells - wall_count

        if walkable_cells <= 0:
            raise ValueError(
                "Maze contains no walkable cells."
            )

        return walkable_cells

    @staticmethod
    def _get_shortest_path_length(maze):
        """
        Calculate the shortest path on the authoritative maze.

        This value is never accepted from a client or bot.
        """

        from collections import deque

        width = maze["width"]
        height = maze["height"]

        walls = {
            (cell[0], cell[1])
            for cell in maze["walls"]
        }

        start = tuple(maze["start"])

        exit_position = tuple(
            maze["exit"]
        )

        queue = deque([
            (start, 0)
        ])

        visited = {start}

        while queue:

            position, distance = queue.popleft()

            if position == exit_position:
                return distance

            x, y = position

            for dx, dy in (
                (0, -1),
                (0, 1),
                (-1, 0),
                (1, 0),
            ):
                neighbor = (
                    x + dx,
                    y + dy,
                )

                nx, ny = neighbor

                if not (
                    0 <= nx < width
                    and 0 <= ny < height
                ):
                    continue

                if neighbor in walls:
                    continue

                if neighbor in visited:
                    continue

                visited.add(neighbor)

                queue.append((
                    neighbor,
                    distance + 1,
                ))

        raise ValueError(
            "The generated maze has no valid exit path."
        )

    # ---------------------------------------------------------
    # INITIAL PLAYER STATE
    # ---------------------------------------------------------

    @classmethod
    def _create_player_state(cls, maze):

        start = deepcopy(
            maze["start"]
        )

        return {
            "position": start,

            "turn_number": 0,

            "sonar_charges": (
                cls.INITIAL_SONAR_CHARGES
            ),

            "sonar_reveals": [],

            "explored_cells": [],

            "completed": False,

            "exit_discovered": False,

            "completed_at": None,

            "submitted": False,

            "stats": {
                "actions_taken": 0,
                "movement_count": 0,
                "sonar_used": 0,
                "explored_cells": 0,
            },

            "score": 0,

            "score_breakdown": {},

            "score_statistics": {},
        }

    # ---------------------------------------------------------
    # GENERAL HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _get_player_state(state, user_id):

        players = state.get("players", {})

        player_key = str(user_id)

        if player_key not in players:
            raise ValueError(
                "Player does not belong to this match."
            )

        return players[player_key]

    @staticmethod
    def _is_participant(match, user_id):

        return str(user_id) in {
            str(match.player_one_id),
            str(match.player_two_id),
        }

    @staticmethod
    def _get_difficulty(match):

        challenge = getattr(
            match,
            "challenge",
            None,
        )

        difficulty = getattr(
            challenge,
            "difficulty",
            "easy",
        )

        difficulty = str(difficulty).lower()

        if difficulty not in (
            "easy",
            "medium",
            "hard",
        ):
            return "easy"

        return difficulty

    @staticmethod
    def _parse_datetime(value):

        if not value:
            return None

        from datetime import datetime

        try:
            parsed = datetime.fromisoformat(
                value.replace("Z", "+00:00")
            )

            if django_timezone.is_naive(parsed):
                parsed = django_timezone.make_aware(
                    parsed,
                    django_timezone.get_current_timezone(),
                )

            return parsed

        except (TypeError, ValueError):
            return None