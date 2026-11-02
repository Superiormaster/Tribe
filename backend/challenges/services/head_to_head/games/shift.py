# challenges/services/head_to_head/games/shift.py

from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from ..state import HeadToHeadState
from .shift_answers import ShiftAnswerNormalizer
from .shift_puzzles import ShiftPuzzleGenerator


class ShiftGame:

    ROUND_TYPE = "shift"

    ACTION_SELECT = "select"

    ACTIONS = (
        ACTION_SELECT,
    )

    OBSERVE_PHASE = "decision"
    COMPLETED_PHASE = "completed"
    EXPIRED_PHASE = "expired"

    TURN_DURATION_SECONDS = {
        "easy": 12,
        "medium": 10,
        "hard": 8,
    }

    @classmethod
    def start(cls, round_obj):
        match = round_obj.match

        if not match.player_one_id:
            raise ValueError(
                "Shift requires player one."
            )

        if not match.player_two_id:
            raise ValueError(
                "Shift requires two players."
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

        puzzle = (
            ShiftPuzzleGenerator.generate(
                difficulty=difficulty,
            )
        )

        server_puzzle = puzzle[
            "server_state"
        ]

        turns = server_puzzle["turns"]

        turn_duration = (
            cls.TURN_DURATION_SECONDS[
                difficulty
            ]
        )

        now = (
            round_obj.started_at
            or timezone.now()
        )

        total_duration = (
            turns
            * turn_duration
        )

        ends_at = (
            now
            + timedelta(
                seconds=total_duration
            )
        )

        player_one_id = str(
            match.player_one_id
        )

        player_two_id = str(
            match.player_two_id
        )

        initial_environment = (
            server_puzzle[
                "initial_environment"
            ]
        )

        state = {
            "version": 1,

            "phase": cls.OBSERVE_PHASE,

            "difficulty": difficulty,

            "current_turn": 1,

            "turns": turns,

            "turn_duration_seconds": (
                turn_duration
            ),

            # SERVER ONLY.
            "puzzle": server_puzzle,

            "environment": (
                initial_environment
            ),

            "players": {
                player_one_id: cls._create_player_state(
                    server_puzzle
                ),
                player_two_id: cls._create_player_state(
                    server_puzzle
                ),
            },

            "turn_history": {},

            "winner_id": None,

            "finish_reason": None,

            "finished_at": None,
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        round_obj.started_at = now
        round_obj.ends_at = ends_at

        return state

    @staticmethod
    def _create_player_state(
        puzzle,
    ):
        return {
            "score": "0",
            "position": puzzle[
                "starting_position"
            ],
            "energy": puzzle[
                "starting_energy"
            ],
            "current_turn": 1,
            "submitted": False,
            "history": [],
        }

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
                "Shift state does not exist."
            )

        player_id = str(user.id)

        player = state[
            "players"
        ].get(player_id)

        if player is None:
            raise ValueError(
                "User is not a participant."
            )

        phase = state["phase"]

        public = {
            "version": state["version"],
            "game": "shift",
            "difficulty": state[
                "difficulty"
            ],
            "phase": phase,
            "current_turn": state[
                "current_turn"
            ],
            "total_turns": state[
                "turns"
            ],
            "choices": (
                ShiftAnswerNormalizer.ALLOWED_CHOICES
            ),
            "your_state": {
                "score": player["score"],
                "position": player[
                    "position"
                ],
                "energy": player[
                    "energy"
                ],
                "current_turn": player[
                    "current_turn"
                ],
                "submitted": player[
                    "submitted"
                ],
            },
        }

        # Public environment.
        #
        # Do not expose server puzzle data.
        public["environment"] = {
            "pressure": state[
                "environment"
            ]["pressure"],
            "volatility": state[
                "environment"
            ]["volatility"],
            "safe_points": state[
                "environment"
            ]["safe_points"],
            "risk_bonus": state[
                "environment"
            ]["risk_bonus"],
        }

        # Only reveal the completed history
        # after the turn has resolved.
        if phase in (
            cls.COMPLETED_PHASE,
            cls.EXPIRED_PHASE,
        ):
            public["history"] = (
                player["history"]
            )

            public["winner_id"] = (
                state["winner_id"]
            )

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
        if action != cls.ACTION_SELECT:
            raise ValueError(
                "Invalid Shift action."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        if not state:
            raise ValueError(
                "Shift state does not exist."
            )

        if state["phase"] != cls.OBSERVE_PHASE:
            raise ValueError(
                "Shift is not accepting decisions."
            )

        player_id = str(user.id)

        player = state[
            "players"
        ].get(player_id)

        if player is None:
            raise ValueError(
                "User is not a participant."
            )

        if player["submitted"]:
            raise ValueError(
                "You have already submitted this Shift decision."
            )

        if player["current_turn"] != state[
            "current_turn"
        ]:
            raise ValueError(
                "Your Shift turn is out of sync."
            )

        normalized = (
            ShiftAnswerNormalizer
            .normalize_action(
                value
            )
        )

        return normalized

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
                "Invalid Shift action."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        player_id = str(user.id)

        player = state[
            "players"
        ].get(player_id)

        if player is None:
            raise ValueError(
                "User is not a participant."
            )

        if player["submitted"]:
            raise ValueError(
                "Shift decision already submitted."
            )

        normalized = (
            ShiftAnswerNormalizer
            .normalize_action(
                value
            )
        )

        choice = normalized[
            "choice"
        ]

        opponent_id = cls._get_opponent_id(
            state,
            player_id,
        )

        opponent = state[
            "players"
        ][opponent_id]

        turn = state[
            "current_turn"
        ]

        outcome = (
            ShiftPuzzleGenerator
            .calculate_outcome(
                choice=choice,
                position=player[
                    "position"
                ],
                energy=player[
                    "energy"
                ],
                environment=state[
                    "environment"
                ],
                opponent_position=opponent[
                    "position"
                ],
                turn=turn,
            )
        )

        points = Decimal(
            str(outcome["points"])
        )

        current_score = (
            Decimal(
                player["score"]
            )
            + points
        )

        player["score"] = str(
            current_score
        )

        player["position"] = (
            outcome["position"]
        )

        player["energy"] = (
            outcome["energy"]
        )

        player["submitted"] = True

        player["history"].append(
            {
                "turn": turn,
                "choice": choice,
                "points": str(points),
                "score_after": str(
                    current_score
                ),
                "position_after": (
                    outcome["position"]
                ),
                "energy_after": (
                    outcome["energy"]
                ),
            }
        )

        if "turn_history" not in state:
            state["turn_history"] = {}

        turn_key = str(turn)

        if turn_key not in state[
            "turn_history"
        ]:
            state["turn_history"][
                turn_key
            ] = {}

        state["turn_history"][
            turn_key
        ][player_id] = {
            "choice": choice,
            "points": str(points),
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "points_awarded": points,
            "score": current_score,
            "result": "accepted",
            "choice": choice,
            "turn": turn,
            "position": outcome[
                "position"
            ],
            "energy": outcome[
                "energy"
            ],
        }

    @classmethod
    def is_turn_complete(cls, round_obj):
        state = HeadToHeadState.get(round_obj)
    
        if not state:
            return False
    
        return all(
            player["submitted"]
            for player in state["players"].values()
        )
  
    @classmethod
    def is_complete(cls, round_obj):
        state = HeadToHeadState.get(round_obj)
    
        if not state:
            return False
    
        if state["phase"] in (
            cls.COMPLETED_PHASE,
            cls.EXPIRED_PHASE,
        ):
            return True
    
        return (
            state["current_turn"]
            >= state["turns"]
            and all(
                player["submitted"]
                for player in state["players"].values()
            )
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
                "Shift state does not exist."
            )

        if state["phase"] in (
            cls.COMPLETED_PHASE,
            cls.EXPIRED_PHASE,
        ):
            return cls._build_finish_result(
                state
            )

        if reason == "timeout":
            state["phase"] = (
                cls.EXPIRED_PHASE
            )

            # A player who has not submitted
            # the current decision gets no points.
            for player in state[
                "players"
            ].values():
                if not player["submitted"]:
                    player["submitted"] = True

        else:
            state["phase"] = (
                cls.COMPLETED_PHASE
            )

        winner_id = (
            cls._determine_winner(
                state
            )
        )

        state["winner_id"] = (
            winner_id
        )

        state["finish_reason"] = (
            reason
        )

        state["finished_at"] = (
            timezone.now().isoformat()
        )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return cls._build_finish_result(
            state
        )

    @classmethod
    def advance_turn(cls, round_obj):
        """
        Called after both players have submitted
        the current turn.

        This is deliberately game-specific.
        The generic HeadToHeadEngine does not know
        how Shift progresses.
        """

        state = HeadToHeadState.get(
            round_obj
        )

        if state["phase"] != cls.OBSERVE_PHASE:
            return False

        if not all(
            player["submitted"]
            for player in state[
                "players"
            ].values()
        ):
            return False

        if state["current_turn"] >= state[
            "turns"
        ]:
            return False

        state["current_turn"] += 1

        for player in state[
            "players"
        ].values():
            player["current_turn"] = (
                state["current_turn"]
            )
            player["submitted"] = False

        cls._shift_environment(
            state
        )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return True

    @classmethod
    def _shift_environment(cls, state):
        """
        Change the environment according to
        what happened in the previous turn.

        This is the central Shift mechanic.
        """

        current_turn = state[
            "current_turn"
        ]

        environment = state[
            "environment"
        ]

        previous = state[
            "turn_history"
        ].get(
            str(current_turn - 1),
            {},
        )

        choices = [
            item["choice"]
            for item in previous.values()
        ]

        if choices.count("C") == 2:
            environment["pressure"] += 1

        elif choices.count("A") == 2:
            environment["pressure"] -= 1

        elif choices.count("B") == 2:
            environment["volatility"] = max(
                1,
                environment["volatility"] - 1,
            )

        else:
            environment["volatility"] += 1

        environment["pressure"] = max(
            -3,
            min(
                3,
                environment["pressure"],
            ),
        )

        environment["volatility"] = max(
            1,
            min(
                4,
                environment["volatility"],
            ),
        )

    @staticmethod
    def _get_opponent_id(
        state,
        player_id,
    ):
        player_ids = list(
            state["players"].keys()
        )

        for candidate in player_ids:
            if candidate != player_id:
                return candidate

        raise ValueError(
            "Shift opponent could not be found."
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

        first_score = Decimal(
            first["score"]
        )

        second_score = Decimal(
            second["score"]
        )

        if first_score > second_score:
            return first_id

        if second_score > first_score:
            return second_id

        return None

    @classmethod
    def _build_finish_result(cls, state):
        results = {}

        for player_id, player in (
            state["players"].items()
        ):
            results[player_id] = {
                "score": player["score"],
                "position": player["position"],
                "energy": player["energy"],
                "history": player["history"],
            }

        return {
            "phase": state["phase"],
            "winner_id": state["winner_id"],
            "finish_reason": state[
                "finish_reason"
            ],
            "players": results,
        }