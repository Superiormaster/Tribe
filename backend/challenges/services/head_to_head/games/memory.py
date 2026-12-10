from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from ..state import HeadToHeadState
from .memory_answers import MemoryAnswerNormalizer
from .memory_puzzles import MemoryPuzzleGenerator


class MemoryGame:

    ROUND_TYPE = "memory"

    ACTION_SELECT = "select"

    ACTIONS = (
        ACTION_SELECT,
    )

    BASE_POINTS = Decimal("10")
    WRONG_POINTS = Decimal("0")

    OBSERVE_PHASE = "observe"
    ANSWER_PHASE = "answer"
    COMPLETED_PHASE = "completed"
    EXPIRED_PHASE = "expired"

    @classmethod
    def start(cls, round_obj):
        match = round_obj.match
    
        if not match.player_one_id:
            raise ValueError(
                "Memory requires player one."
            )
    
        if not match.player_two_id:
            raise ValueError(
                "Memory requires two players."
            )
    
        difficulty = getattr(
            match.challenge,
            "difficulty",
            "medium",
        )
    
        if difficulty not in (
            "easy",
            "medium",
            "hard",
        ):
            difficulty = "medium"
    
        puzzle = MemoryPuzzleGenerator.generate(
            difficulty=difficulty,
        )
    
        server_puzzle = puzzle["server_state"]
    
        # Use the actual round start time.
        now = round_obj.started_at or timezone.now()
    
        observe_ends_at = (
            now
            + timedelta(
                seconds=server_puzzle["observe_seconds"]
            )
        )
    
        answer_ends_at = (
            observe_ends_at
            + timedelta(
                seconds=server_puzzle["answer_seconds"]
            )
        )
    
        state = {
            "version": 1,
            "phase": cls.OBSERVE_PHASE,
    
            # Server-only puzzle information.
            "puzzle": server_puzzle,
    
            # Safe public information.
            "public": puzzle["public_state"],
    
            # Server-authoritative phase deadlines.
            "observe_ends_at": observe_ends_at.isoformat(),
            "answer_ends_at": answer_ends_at.isoformat(),
    
            "players": {
                str(match.player_one_id): {
                    "submitted": False,
                    "selected_positions": [],
                    "points": "0",
                    "result": None,
                },
                str(match.player_two_id): {
                    "submitted": False,
                    "selected_positions": [],
                    "points": "0",
                    "result": None,
                },
            },
    
            "winner_id": None,
            "finish_reason": None,
            "finished_at": None,
        }
    
        HeadToHeadState.set(
            round_obj,
            state,
        )
    
        round_obj.started_at = now
    
        # Memory's complete duration is controlled by its
        # configured observation and answer durations.
        round_obj.ends_at = answer_ends_at
    
        return state

    @classmethod
    def get_public_state(
        cls,
        *,
        round_obj,
        user,
    ):
        state = HeadToHeadState.get(
            round_obj
        )

        if not state:
            raise ValueError(
                "Memory state does not exist."
            )

        cls._advance_phase(
            round_obj=round_obj,
            state=state,
        )

        phase = state["phase"]
  
        if phase == cls.OBSERVE_PHASE:
            phase_ends_at = state["observe_ends_at"]

        elif phase == cls.ANSWER_PHASE:
            phase_ends_at = state["answer_ends_at"]
  
        else:
            phase_ends_at = state["answer_ends_at"]

        public = {
            "version": state["public"]["version"],
            "game": "memory",
            "difficulty": state["public"]["difficulty"],
            "phase": phase,
        
            "board_size": (
                state["puzzle"]["board_size"]
            ),
        
            "changes_required": (
                state["puzzle"]["changes_required"]
            ),
        
            # Frontend countdown information.
            "observe_ends_at": state["observe_ends_at"],
            "answer_ends_at": state["answer_ends_at"],
            "phase_ends_at": phase_ends_at,
        }

        if phase == cls.OBSERVE_PHASE:
            public["board"] = (
                state["puzzle"]["original_board"]
            )

        elif phase == cls.ANSWER_PHASE:
            public["board"] = (
                state["puzzle"]["changed_board"]
            )

        else:
            public["board"] = (
                state["puzzle"]["changed_board"]
            )

            # Only reveal the answer after
            # the round has ended.
            public["changed_positions"] = (
                state["puzzle"]["changed_positions"]
            )

        player_state = state["players"].get(
            str(user.id)
        )

        if player_state is not None:
            public["you"] = {
                "submitted": (
                    player_state["submitted"]
                ),
                "selected_positions": (
                    player_state[
                        "selected_positions"
                    ]
                ),
                "points": (
                    player_state["points"]
                ),
                "result": (
                    player_state["result"]
                ),
            }

        return public

    @classmethod
    def validate_action(
        cls,
        *,
        round_obj,
        user,
        action,
        value,
    ):
        if action not in cls.ACTIONS:
            raise ValueError(
                "Invalid Memory action."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        if not state:
            raise ValueError(
                "Memory state does not exist."
            )

        cls._advance_phase(
            round_obj=round_obj,
            state=state,
        )

        if state["phase"] != cls.ANSWER_PHASE:
            raise ValueError(
                "Memory is not accepting answers."
            )

        player_state = state["players"].get(
            str(user.id)
        )

        if player_state is None:
            raise ValueError(
                "User is not a participant."
            )

        if player_state["submitted"]:
            raise ValueError(
                "You have already submitted your Memory answer."
            )

        if not isinstance(value, dict):
            raise ValueError(
                "Memory selection must be an object."
            )

        positions = value.get("positions")

        if positions is None:
            raise ValueError(
                "Memory positions are required."
            )

        normalized = (
            MemoryAnswerNormalizer
            .normalize_positions(
                positions
            )
        )

        board_size = (
            state["puzzle"]["board_size"]
        )

        for position in normalized:
            if (
                position < 0
                or position >= board_size
            ):
                raise ValueError(
                    "Memory position is outside the board."
                )

        changes_required = (
            state["puzzle"][
                "changes_required"
            ]
        )

        if len(normalized) != changes_required:
            raise ValueError(
                f"You must select exactly "
                f"{changes_required} positions."
            )

        return True

    @classmethod
    def score_action(
        cls,
        *,
        round_obj,
        user,
        action,
        value,
    ):
        if action != cls.ACTION_SELECT:
            raise ValueError(
                "Invalid Memory action."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        player_id = str(user.id)

        player_state = state["players"].get(
            player_id
        )

        if player_state is None:
            raise ValueError(
                "User is not a participant."
            )

        if player_state["submitted"]:
            raise ValueError(
                "Memory answer already submitted."
            )

        positions = (
            MemoryAnswerNormalizer
            .normalize_positions(
                value.get("positions")
            )
        )

        expected = (
            state["puzzle"][
                "changed_positions"
            ]
        )

        correct = (
            MemoryAnswerNormalizer.matches(
                positions,
                expected,
            )
        )

        points = (
            cls.BASE_POINTS
            if correct
            else cls.WRONG_POINTS
        )

        result = (
            "correct"
            if correct
            else "incorrect"
        )

        player_state["submitted"] = True

        player_state[
            "selected_positions"
        ] = positions

        player_state["points"] = str(points)

        player_state["result"] = result

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "points_awarded": points,
            "score": points,
            "result": result,
            "correct": correct,
            "selected_positions": positions,
        }

    @classmethod
    def is_complete(cls, round_obj):
        state = HeadToHeadState.get(
            round_obj
        )

        if not state:
            return False

        return all(
            player["submitted"]
            for player in state["players"].values()
        )

    @classmethod
    def finish(
        cls,
        round_obj,
        *,
        reason="both_players_submitted",
    ):
        state = HeadToHeadState.get(
            round_obj
        )

        if not state:
            raise ValueError(
                "Memory state does not exist."
            )

        if state["phase"] in (
            cls.COMPLETED_PHASE,
            cls.EXPIRED_PHASE,
        ):
            return cls._build_finish_result(
                state
            )

        if reason in (
            "timeout",
            "duration_elapsed",
        ):
            state["phase"] = cls.EXPIRED_PHASE

            # Players who did not answer receive zero.
            for player in state["players"].values():
                if not player["submitted"]:
                    player["submitted"] = True
                    player["selected_positions"] = []
                    player["points"] = "0"
                    player["result"] = "timeout"

        else:
            state["phase"] = cls.COMPLETED_PHASE

        winner_id = cls._determine_winner(
            state
        )

        state["winner_id"] = winner_id
        state["finish_reason"] = reason
        state["finished_at"] = timezone.now().isoformat()

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return cls._build_finish_result(
            state
        )

    @classmethod
    def _determine_winner(cls, state):
        players = list(
            state["players"].items()
        )

        if len(players) != 2:
            return None

        first_id, first = players[0]
        second_id, second = players[1]

        first_points = Decimal(
            first["points"]
        )

        second_points = Decimal(
            second["points"]
        )

        if first_points > second_points:
            return first_id

        if second_points > first_points:
            return second_id

        # Equal score = draw.
        #
        # We intentionally do not give player one
        # an artificial tie-break advantage.
        return None

    @classmethod
    def _advance_phase(
        cls,
        *,
        round_obj,
        state,
    ):
        if state["phase"] in (
            cls.COMPLETED_PHASE,
            cls.EXPIRED_PHASE,
        ):
            return

        now = timezone.now()

        observe_ends_at = (
            cls._parse_datetime(
                state["observe_ends_at"]
            )
        )

        answer_ends_at = (
            cls._parse_datetime(
                state["answer_ends_at"]
            )
        )

        if (
            state["phase"] == cls.OBSERVE_PHASE
            and now >= observe_ends_at
        ):
            state["phase"] = cls.ANSWER_PHASE

            state["public"]["phase"] = (
                cls.ANSWER_PHASE
            )

            HeadToHeadState.set(
                round_obj,
                state,
            )

        if (
            state["phase"] == cls.ANSWER_PHASE
            and now >= answer_ends_at
        ):
            cls.finish(
                round_obj=round_obj,
                reason="timeout",
            )
  
            round_obj.save(
                update_fields=[
                    "state",
                    "updated_at",
                ]
            )

    @staticmethod
    def _parse_datetime(value):
        parsed = timezone.datetime.fromisoformat(
            value
        )

        if timezone.is_naive(parsed):
            parsed = timezone.make_aware(
                parsed
            )

        return parsed

    @classmethod
    def _build_finish_result(cls, state):
        results = {}

        for player_id, player in (
            state["players"].items()
        ):
            results[player_id] = {
                "points": player["points"],
                "submitted": player["submitted"],
                "selected_positions": (
                    player["selected_positions"]
                ),
                "result": player["result"],
            }

        return {
            "phase": state["phase"],
            "winner_id": state["winner_id"],
            "finish_reason": state["finish_reason"],
            "players": results,
        }