"""
Copy-Paste Heist game engine.

Server-authoritative spatial puzzle engine.

Supported actions:
- move
- copy
- paste
- interact
- submit

The engine handles gameplay only.
Tribe's existing systems handle matchmaking, timers,
TRBC, reputation, season points and financial settlement.
"""

from copy import deepcopy
from datetime import timezone
from decimal import Decimal
from django.utils import timezone as django_timezone

from ...state import HeadToHeadState

from .actions import (
    ACTIONS,
    HeistAction,
    HeistActionValidator,
)
from .state import (
    HeistState,
    PHASE_PLAYING,
    PHASE_COMPLETED,
)
from .level_generator import HeistLevelGenerator
from .level_validator import HeistLevelValidator
from .scoring import HeistScoring


class CopyPasteHeistGame:

    ROUND_TYPE = "copy_paste_heist"

    ACTION_MOVE = HeistAction.MOVE.value
    ACTION_COPY = HeistAction.COPY.value
    ACTION_PASTE = HeistAction.PASTE.value
    ACTION_INTERACT = HeistAction.INTERACT.value
    ACTION_SUBMIT = HeistAction.SUBMIT.value

    ACTIONS = ACTIONS

    ROUND_DURATIONS = {
        "easy": 120,
        "medium": 150,
        "hard": 180,
    }

    INTERACTION_RANGE = 1

    # ---------------------------------------------------------
    # START
    # ---------------------------------------------------------

    @classmethod
    def start(cls, round_obj, *, seed=None):
        """
        Initialize a Copy-Paste Heist round.

        Both players receive the same generated level.
        Their runtime environments remain independent.
        """

        match = round_obj.match

        player_one_id = match.player_one_id
        player_two_id = match.player_two_id

        if not player_one_id or not player_two_id:
            raise ValueError(
                "Copy-Paste Heist requires two participants."
            )

        if player_one_id == player_two_id:
            raise ValueError(
                "Players must be different."
            )

        difficulty = cls._get_difficulty(match)

        level = HeistLevelGenerator.generate(
            difficulty=difficulty,
            seed=seed,
        )

        valid, error = HeistLevelValidator.validate(level)

        if not valid:
            raise ValueError(
                f"Invalid Copy-Paste Heist level: {error}"
            )

        state = HeistState.create(
            level=level,
            player_one_id=player_one_id,
            player_two_id=player_two_id,
        )

        now = django_timezone.now()

        duration = cls.ROUND_DURATIONS[difficulty]

        round_obj.started_at = now
        round_obj.ends_at = (
            now + django_timezone.timedelta(seconds=duration)
        )

        state["difficulty"] = difficulty
        state["started_at"] = now.isoformat()
        state["ends_at"] = round_obj.ends_at.isoformat()

        HeadToHeadState.set(round_obj, state)

        return {
            "public_state": cls._build_public_state(state),
            "ends_at": round_obj.ends_at.isoformat(),
        }

    # ---------------------------------------------------------
    # PLAYER VIEW
    # ---------------------------------------------------------

    @classmethod
    def get_player_view(cls, round_obj, user_id):
        """
        Return the permitted game state for one participant.
        """

        state = HeadToHeadState.get(round_obj)

        player_state = HeistState.get_player_state(
            state,
            user_id,
        )

        level = HeistState.get_level(state)

        return {
            "game": cls.ROUND_TYPE,
            "phase": state.get("phase"),

            "level": {
                "id": level.get("id"),
                "difficulty": level.get("difficulty"),
                "width": level["width"],
                "height": level["height"],
                "player_start": deepcopy(level["player_start"]),
                "exit": deepcopy(level["exit"]),
                "walls": deepcopy(level.get("walls", [])),
                "hazards": cls._get_public_hazards(
                    player_state
                ),
            },

            "player": {
                "position": deepcopy(
                    player_state["position"]
                ),
                "objects": deepcopy(
                    player_state["objects"]
                ),
                "switches": deepcopy(
                    player_state["switches"]
                ),
                "doors": deepcopy(
                    player_state["doors"]
                ),
                "clipboard": deepcopy(
                    player_state["clipboard"]
                ),
                "moves": player_state["moves"],
                "actions_taken": player_state["actions_taken"],
                "score": player_state["score"],
                "completed": player_state["completed"],
                "submitted": player_state["submitted"],
            },

            "winner_id": state.get("winner_id"),
            "completed_at": state.get("completed_at"),
            "ends_at": state.get("ends_at"),
        }

    @classmethod
    def _build_public_state(cls, state):
        """
        Public information shared by both players.
        """

        level = HeistState.get_level(state)

        return {
            "game": cls.ROUND_TYPE,
            "phase": state["phase"],
            "level": {
                "id": level.get("id"),
                "difficulty": level.get("difficulty"),
                "width": level["width"],
                "height": level["height"],
                "player_start": deepcopy(
                    level["player_start"]
                ),
                "exit": deepcopy(level["exit"]),
                "walls": deepcopy(level.get("walls", [])),
            },
            "ends_at": state.get("ends_at"),
        }

    @staticmethod
    def _get_public_hazards(player_state):
        """
        Return hazard information without exposing hidden
        server-only data.
        """

        return [
            {
                "id": hazard["id"],
                "type": hazard.get("type"),
                "position": deepcopy(hazard["position"]),
                "active": hazard.get("active", True),
            }
            for hazard in player_state.get("hazards", [])
        ]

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
        Validate action structure and gameplay rules.
        Does not modify the game state.
        """

        state = HeadToHeadState.get(round_obj)

        if state.get("phase") != PHASE_PLAYING:
            return False, "This round is not active."

        if not cls._is_participant(round_obj, user.id):
            return False, "You are not part of this match."

        if cls.is_expired(round_obj):
            return False, "The round has expired."

        player_state = HeistState.get_player_state(
            state,
            user.id,
        )

        if player_state["completed"]:
            return False, "You have already completed the level."

        if player_state["submitted"]:
            return False, "You have already submitted."

        valid, error = HeistActionValidator.validate(
            action,
            value,
        )

        if not valid:
            return False, error

        if action == cls.ACTION_MOVE:
            return cls._validate_move(
                state,
                player_state,
                value,
            )

        if action == cls.ACTION_COPY:
            return cls._validate_copy(
                state,
                player_state,
                value,
            )

        if action == cls.ACTION_PASTE:
            return cls._validate_paste(
                state,
                player_state,
                value,
            )

        if action == cls.ACTION_INTERACT:
            return cls._validate_interact(
                state,
                player_state,
                value,
            )

        if action == cls.ACTION_SUBMIT:
            return cls._validate_submit(
                state,
                player_state,
            )

        return False, "Unsupported action."

    @classmethod
    def _validate_move(cls, state, player_state, value):
        position = player_state["position"]

        destination = cls._get_destination(
            position,
            value["direction"],
        )

        if not cls._is_inside_room(state, destination):
            return False, "You cannot move outside the room."

        if cls._is_wall(state, destination):
            return False, "A wall blocks your path."

        if cls._is_door_blocking(player_state, destination):
            return False, "The door is locked or closed."

        if cls._is_active_hazard(player_state, destination):
            return False, "An active laser blocks your path."

        return True, None

    @classmethod
    def _validate_copy(cls, state, player_state, value):
        obj = cls._find_object(
            player_state,
            value["object_id"],
        )

        if obj is None:
            return False, "Object not found."

        if not obj.get("copyable", False):
            return False, "This object cannot be copied."

        if not cls._is_within_interaction_range(
            player_state["position"],
            obj["position"],
        ):
            return False, "Object is outside copying range."

        return True, None

    @classmethod
    def _validate_paste(cls, state, player_state, value):
        if player_state["clipboard"] is None:
            return False, "Your clipboard is empty."

        position = value["position"]

        if not cls._is_inside_room(state, position):
            return False, "Paste position is outside the room."

        if not cls._is_within_interaction_range(
            player_state["position"],
            position,
        ):
            return False, "Paste position is outside your range."

        if cls._is_wall(state, position):
            return False, "You cannot paste into a wall."

        if cls._is_occupied(player_state, position):
            return False, "That position is occupied."

        if cls._is_door_position(player_state, position):
            return False, "You cannot paste onto a door."

        return True, None

    @classmethod
    def _validate_interact(cls, state, player_state, value):
        object_id = value["object_id"]

        target = cls._find_interactable(
            player_state,
            object_id,
        )

        if target is None:
            return False, "Interactable object not found."

        if not cls._is_within_interaction_range(
            player_state["position"],
            target["position"],
        ):
            return False, "Object is outside interaction range."

        return True, None

    @staticmethod
    def _validate_submit(state, player_state):
        if not player_state["completed"]:
            return False, "Reach the exit before submitting."

        return True, None

    # ---------------------------------------------------------
    # PROCESS ACTION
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
        Execute a validated action and update authoritative state.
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

        player_state = HeistState.get_player_state(
            state,
            user.id,
        )

        if action == cls.ACTION_MOVE:
            result = cls._process_move(
                state,
                player_state,
                value,
            )

        elif action == cls.ACTION_COPY:
            result = cls._process_copy(
                player_state,
                value,
            )

        elif action == cls.ACTION_PASTE:
            result = cls._process_paste(
                player_state,
                value,
            )

        elif action == cls.ACTION_INTERACT:
            result = cls._process_interact(
                player_state,
                value,
            )

        elif action == cls.ACTION_SUBMIT:
            result = cls._process_submit(
                player_state,
            )

        else:
            raise ValueError("Unsupported action.")

        player_state["actions_taken"] += 1

        if player_state["completed"]:
            cls._calculate_player_score(
                state,
                player_state,
            )

        HeadToHeadState.set(round_obj, state)

        return result

    @classmethod
    def _process_move(cls, state, player_state, value):
        destination = cls._get_destination(
            player_state["position"],
            value["direction"],
        )

        player_state["position"] = destination
        player_state["moves"] += 1

        completed = (
            destination == state["level"]["exit"]
            and not cls._is_active_hazard(
                player_state,
                destination,
            )
        )

        if completed:
            cls._complete_player(player_state)

        return {
            "action": cls.ACTION_MOVE,
            "position": deepcopy(destination),
            "completed": completed,
        }

    @classmethod
    def _process_copy(cls, player_state, value):
        obj = cls._find_object(
            player_state,
            value["object_id"],
        )

        player_state["clipboard"] = {
            "source_id": obj["id"],
            "object": deepcopy(obj),
        }

        player_state.setdefault("copies", 0)
        player_state["copies"] += 1

        return {
            "action": cls.ACTION_COPY,
            "object_id": obj["id"],
            "clipboard_filled": True,
        }

    @classmethod
    def _process_paste(cls, player_state, value):
        clipboard = player_state["clipboard"]

        copied_object = deepcopy(
            clipboard["object"]
        )

        copied_object["id"] = cls._next_object_id(
            player_state
        )

        copied_object["position"] = list(
            value["position"]
        )

        player_state["objects"].append(
            copied_object
        )

        player_state.setdefault("pastes", 0)
        player_state["pastes"] += 1

        return {
            "action": cls.ACTION_PASTE,
            "object_id": copied_object["id"],
            "position": deepcopy(
                copied_object["position"]
            ),
        }

    @classmethod
    def _process_interact(cls, player_state, value):
        target = cls._find_interactable(
            player_state,
            value["object_id"],
        )

        target["active"] = not target.get(
            "active",
            False,
        )

        if target in player_state["switches"]:
            cls._activate_controlled_doors(
                player_state,
                target,
            )

        player_state.setdefault("interactions", 0)
        player_state["interactions"] += 1

        return {
            "action": cls.ACTION_INTERACT,
            "object_id": target["id"],
            "active": target["active"],
        }

    @classmethod
    def _process_submit(cls, player_state):
        player_state["submitted"] = True

        return {
            "action": cls.ACTION_SUBMIT,
            "submitted": True,
            "score": player_state["score"],
        }

    # ---------------------------------------------------------
    # OBJECT AND WORLD RULES
    # ---------------------------------------------------------

    @staticmethod
    def _activate_controlled_doors(player_state, switch):
        controlled_door_id = switch.get("controls")

        if not controlled_door_id:
            return

        for door in player_state["doors"]:
            if door["id"] == controlled_door_id:
                door["locked"] = not switch["active"]
                door["open"] = switch["active"]

    @staticmethod
    def _find_object(player_state, object_id):
        for obj in player_state["objects"]:
            if obj["id"] == object_id:
                return obj

        return None

    @staticmethod
    def _find_interactable(player_state, object_id):
        for collection in ("switches", "doors"):
            for item in player_state[collection]:
                if item["id"] == object_id:
                    return item

        return None

    @staticmethod
    def _next_object_id(player_state):
        existing_ids = {
            obj["id"]
            for obj in player_state["objects"]
        }

        index = 1

        while f"copied_block_{index}" in existing_ids:
            index += 1

        return f"copied_block_{index}"

    @staticmethod
    def _is_inside_room(state, position):
        width = state["level"]["width"]
        height = state["level"]["height"]

        x, y = position

        return (
            0 <= x < width
            and 0 <= y < height
        )

    @staticmethod
    def _is_wall(state, position):
        return tuple(position) in {
            tuple(wall)
            for wall in state["level"].get("walls", [])
        }

    @staticmethod
    def _is_occupied(player_state, position):
        target = tuple(position)

        for obj in player_state["objects"]:
            if tuple(obj["position"]) == target:
                return True

        for switch in player_state["switches"]:
            if tuple(switch["position"]) == target:
                return True

        return False

    @staticmethod
    def _is_door_position(player_state, position):
        target = tuple(position)

        return any(
            tuple(door["position"]) == target
            for door in player_state["doors"]
        )

    @staticmethod
    def _is_door_blocking(player_state, position):
        target = tuple(position)

        return any(
            tuple(door["position"]) == target
            and (
                door.get("locked", False)
                or not door.get("open", False)
            )
            for door in player_state["doors"]
        )

    @staticmethod
    def _is_active_hazard(player_state, position):
        target = tuple(position)

        for hazard in player_state.get("hazards", []):
            if (
                tuple(hazard["position"]) == target
                and hazard.get("active", True)
            ):
                blocked = any(
                    tuple(obj["position"]) == target
                    and obj.get("blocks_laser", False)
                    for obj in player_state["objects"]
                )

                if not blocked:
                    return True

        return False

    @classmethod
    def _is_within_interaction_range(cls, first, second):
        distance = (
            abs(first[0] - second[0])
            + abs(first[1] - second[1])
        )

        return distance <= cls.INTERACTION_RANGE

    @staticmethod
    def _get_destination(position, direction):
        x, y = position

        movements = {
            "up": (0, -1),
            "down": (0, 1),
            "left": (-1, 0),
            "right": (1, 0),
        }

        dx, dy = movements[direction]

        return [x + dx, y + dy]

    # ---------------------------------------------------------
    # COMPLETION AND SCORING
    # ---------------------------------------------------------

    @classmethod
    def _complete_player(cls, player_state):
        if player_state["completed"]:
            return

        player_state["completed"] = True
        player_state["completed_at"] = (
            django_timezone.now().isoformat()
        )

    @classmethod
    def _calculate_player_score(cls, state, player_state):
        if player_state.get("score_calculated"):
            return

        ends_at = cls._parse_datetime(
            state["ends_at"]
        )

        remaining = max(
            Decimal("0"),
            Decimal(str(
                (ends_at - django_timezone.now()).total_seconds()
            )),
        )

        result = HeistScoring.calculate_score(
            completed=True,
            difficulty=state["difficulty"],
            time_remaining=remaining,
            moves=player_state["moves"],
            copies=player_state.get("copies", 0),
            pastes=player_state.get("pastes", 0),
            interactions=player_state.get("interactions", 0),
        )

        player_state["score"] = result["final_score"]
        player_state["score_breakdown"] = result
        player_state["score_calculated"] = True

    # ---------------------------------------------------------
    # COMPLETION CHECKS
    # ---------------------------------------------------------

    @classmethod
    def is_complete(cls, round_obj):
        state = HeadToHeadState.get(round_obj)

        players = state.get("players", {})

        return bool(players) and all(
            player.get("completed", False)
            or player.get("submitted", False)
            for player in players.values()
        )

    @classmethod
    def is_expired(cls, round_obj):
        ends_at = getattr(round_obj, "ends_at", None)

        if not ends_at:
            return False

        return django_timezone.now() >= ends_at

    # ---------------------------------------------------------
    # FINISH
    # ---------------------------------------------------------

    @classmethod
    def finish(cls, round_obj):
        """
        Finalize the gameplay result.

        Does not perform financial settlement or season settlement.
        """

        state = HeadToHeadState.get(round_obj)

        if state.get("phase") == PHASE_COMPLETED:
            return state

        players = state.get("players", {})

        for player_state in players.values():
            if player_state["completed"]:
                cls._calculate_player_score(
                    state,
                    player_state,
                )

        player_ids = list(players.keys())

        if len(player_ids) != 2:
            raise ValueError(
                "Copy-Paste Heist requires exactly two players."
            )

        first_id, second_id = player_ids

        first = players[first_id]
        second = players[second_id]

        winner_id = cls._determine_winner(
            first_id,
            first,
            second_id,
            second,
        )

        state["winner_id"] = winner_id
        state["phase"] = PHASE_COMPLETED
        state["completed_at"] = (
            django_timezone.now().isoformat()
        )

        state["completion_reason"] = (
            "both_players_finished"
            if all(
                player["completed"]
                for player in players.values()
            )
            else "round_finished"
        )

        HeadToHeadState.set(round_obj, state)

        return state

    @staticmethod
    def _determine_winner(
        first_id,
        first,
        second_id,
        second,
    ):
        """
        Winner rules:
        1. A completed player beats an incomplete player.
        2. If both completed, higher score wins.
        3. If scores tie, earlier completion wins.
        4. Otherwise, the result is a draw.
        """

        if first["completed"] and not second["completed"]:
            return first_id

        if second["completed"] and not first["completed"]:
            return second_id

        if first["score"] > second["score"]:
            return first_id

        if second["score"] > first["score"]:
            return second_id

        first_time = first.get("completed_at")
        second_time = second.get("completed_at")

        if first_time and second_time:
            if first_time < second_time:
                return first_id

            if second_time < first_time:
                return second_id

        return None

    # ---------------------------------------------------------
    # HELPERS
    # ---------------------------------------------------------

    @staticmethod
    def _is_participant(round_obj, user_id):
        match = round_obj.match

        return user_id in (
            match.player_one_id,
            match.player_two_id,
        )

    @staticmethod
    def _get_difficulty(match):
        difficulty = getattr(
            getattr(match, "challenge", None),
            "difficulty",
            "easy",
        )

        difficulty = str(difficulty).strip().lower()

        if difficulty not in (
            "easy",
            "medium",
            "hard",
        ):
            return "easy"

        return difficulty

    @staticmethod
    def _parse_datetime(value):
        from datetime import datetime

        parsed = datetime.fromisoformat(value)

        if parsed.tzinfo is None:
            parsed = parsed.replace(
                tzinfo=timezone.utc
            )

        return parsed