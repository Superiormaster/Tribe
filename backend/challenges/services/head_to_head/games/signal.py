from decimal import Decimal

from django.utils import timezone

from ..state import HeadToHeadState
from .signal_answers import SignalAnswerNormalizer
from .signal_puzzles import SignalPuzzleGenerator


class SignalGame:

    ROUND_TYPE = "signal"

    ACTION_SOLVE = "solve"
    ACTION_SIGNAL = "signal"

    ACTIONS = (
        ACTION_SOLVE,
        ACTION_SIGNAL,
    )

    BASE_POINTS = Decimal("10")

    SIGNAL_COSTS = {
        1: Decimal("1"),
        2: Decimal("2"),
        3: Decimal("3"),
    }

    MAX_SIGNALS_PER_PLAYER = 3

    ROUND_DURATION_SECONDS = {
        "easy": 45,
        "medium": 40,
        "hard": 35,
    }

    @classmethod
    def start(cls, round_obj):
        match = round_obj.match

        if not match.player_two_id:
            raise ValueError(
                "Signal requires two players."
            )

        difficulty = (
            match.challenge.difficulty
            if match.challenge_id
            else "medium"
        )

        if difficulty not in cls.ROUND_DURATION_SECONDS:
            difficulty = "medium"

        puzzle = SignalPuzzleGenerator.generate(
            player_one_id=match.player_one_id,
            player_two_id=match.player_two_id,
            difficulty=difficulty,
        )

        now = timezone.now()

        round_obj.started_at = now
        round_obj.ends_at = (
            now
            + timezone.timedelta(
                seconds=cls.ROUND_DURATION_SECONDS[
                    difficulty
                ]
            )
        )

        state = {
            "version": 2,
            "phase": "playing",

            # NEVER expose this directly.
            "puzzle": puzzle["server_state"],

            "players": {
                str(match.player_one_id): {
                    "signals_used": 0,
                    "solved": False,
                    "submitted": False,
                    "score": "0",
                    "solve_attempts": 0,
                    "submitted_at": None,
                    "correct_at": None,
                },
                str(match.player_two_id): {
                    "signals_used": 0,
                    "solved": False,
                    "submitted": False,
                    "score": "0",
                    "solve_attempts": 0,
                    "submitted_at": None,
                    "correct_at": None,
                },
            },

            "winner_id": None,
            "completed_at": None,
            "completion_reason": None,
        }

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "public_state": puzzle["public_state"],
            "ends_at": round_obj.ends_at.isoformat(),
        }

    # ------------------------------------------------------------------
    # PLAYER VIEW
    # ------------------------------------------------------------------

    @classmethod
    def get_player_view(
        cls,
        *,
        round_obj,
        user_id,
    ):
        match = round_obj.match

        if user_id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            raise ValueError(
                "User is not a participant."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        player_key = str(user_id)
        player = state["players"][player_key]

        opponent_id = (
            match.player_two_id
            if user_id == match.player_one_id
            else match.player_one_id
        )

        opponent = state["players"][
            str(opponent_id)
        ]

        puzzle = state["puzzle"]

        return {
            "round_id": round_obj.id,
            "round_type": cls.ROUND_TYPE,
            "phase": state["phase"],

            "public": puzzle["public_state"],

            "private": puzzle[
                "private_views"
            ][player_key],

            "signals_used": player[
                "signals_used"
            ],

            "signals_remaining": (
                cls.MAX_SIGNALS_PER_PLAYER
                - player["signals_used"]
            ),

            "score": player["score"],

            "submitted": player[
                "submitted"
            ],

            "opponent_submitted": opponent[
                "submitted"
            ],
  
            "available_signals": [
                {
                    "id": int(signal_id),
                    "question": signal["question"],
                }
                for signal_id, signal in puzzle.get(
                    "signals",
                    {},
                ).items()
            ],

            "ends_at": (
                round_obj.ends_at.isoformat()
                if round_obj.ends_at
                else None
            ),
        }

    # ------------------------------------------------------------------
    # VALIDATION
    # ------------------------------------------------------------------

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
                "Invalid Signal action."
            )

        if not isinstance(value, dict):
            raise ValueError(
                "Signal action value must be an object."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        player_key = str(user.id)

        if player_key not in state["players"]:
            raise ValueError(
                "User is not a participant."
            )

        if state["phase"] != "playing":
            raise ValueError(
                "This Signal round is no longer active."
            )

        player = state["players"][
            player_key
        ]

        if player["submitted"]:
            raise ValueError(
                "You have already submitted this round."
            )

        if (
            round_obj.ends_at
            and timezone.now() >= round_obj.ends_at
        ):
            raise ValueError(
                "This Signal round has ended."
            )

        if action == cls.ACTION_SOLVE:
            cls._validate_solve(
                value=value
            )

        elif action == cls.ACTION_SIGNAL:
            cls._validate_signal(
                round_obj=round_obj,
                player=player,
                value=value,
            )

        return True

    @classmethod
    def _validate_solve(
        cls,
        *,
        value,
    ):
        if "answer" not in value:
            raise ValueError(
                "Solve action requires an answer."
            )

        answer = value["answer"]

        if not isinstance(answer, str):
            raise ValueError(
                "Answer must be a string."
            )

        answer = answer.strip()

        if not answer:
            raise ValueError(
                "Answer cannot be empty."
            )

        if len(answer) > 100:
            raise ValueError(
                "Answer is too long."
            )

    @classmethod
    def _validate_signal(
        cls,
        *,
        round_obj,
        player,
        value,
    ):
        if (
            player["signals_used"]
            >= cls.MAX_SIGNALS_PER_PLAYER
        ):
            raise ValueError(
                "You have used all available signals."
            )

        signal_id = value.get(
            "signal_id"
        )

        if not isinstance(
            signal_id,
            int,
        ):
            raise ValueError(
                "A valid signal_id is required."
            )

        state = HeadToHeadState.get(
            round_obj
        )

        signal = (
            state["puzzle"]
            .get("signals", {})
            .get(str(signal_id))
        )

        if not signal:
            raise ValueError(
                "Invalid signal."
            )

    # ------------------------------------------------------------------
    # ACTION PROCESSING
    # ------------------------------------------------------------------

    @classmethod
    def score_action(
        cls,
        *,
        round_obj,
        user,
        action,
        value,
    ):
        state = HeadToHeadState.get(
            round_obj
        )

        player_key = str(user.id)

        if action == cls.ACTION_SIGNAL:
            return cls._process_signal(
                state=state,
                player_key=player_key,
                value=value,
            )

        if action == cls.ACTION_SOLVE:
            return cls._process_solve(
                round_obj=round_obj,
                state=state,
                player_key=player_key,
                value=value,
            )

        raise ValueError(
            "Unsupported Signal action."
        )

    @classmethod
    def _process_signal(
        cls,
        *,
        state,
        player_key,
        value,
    ):
        player = state["players"][
            player_key
        ]

        signal_number = (
            player["signals_used"] + 1
        )

        cost = cls.SIGNAL_COSTS.get(
            signal_number
        )

        if cost is None:
            raise ValueError(
                "No more signals are available."
            )

        signal_id = value[
            "signal_id"
        ]

        signal = (
            state["puzzle"]
            ["signals"]
            .get(str(signal_id))
        )

        if not signal:
            raise ValueError(
                "Invalid signal."
            )

        player["signals_used"] = (
            signal_number
        )

        current_score = Decimal(
            player["score"]
        )

        new_score = max(
            Decimal("0"),
            current_score - cost,
        )

        player["score"] = str(
            new_score
        )

        return {
            "points_awarded": -cost,
            "score": new_score,
            "result": {
                "signal_id": signal_id,
                "question": signal[
                    "question"
                ],
                "answer": signal[
                    "answer"
                ],
                "cost": str(cost),
                "signals_used": signal_number,
                "signals_remaining": (
                    cls.MAX_SIGNALS_PER_PLAYER
                    - signal_number
                ),
            },
        }

    @classmethod
    def _process_solve(
        cls,
        *,
        round_obj,
        state,
        player_key,
        value,
    ):
        player = state["players"][
            player_key
        ]

        player["solve_attempts"] += 1

        submitted_answer = value[
            "answer"
        ]

        expected_answer = (
            state["puzzle"]["answer"]
        )

        correct = (
            SignalAnswerNormalizer.matches(
                submitted_answer,
                expected_answer,
            )
        )

        now = timezone.now()

        player["submitted"] = True
        player["submitted_at"] = (
            now.isoformat()
        )

        if not correct:
            player["solved"] = False
            player["correct_at"] = None
            player["score"] = "0"

            return {
                "points_awarded": Decimal("0"),
                "score": Decimal("0"),
                "result": {
                    "correct": False,
                    "submitted": True,
                    "attempts": player[
                        "solve_attempts"
                    ],
                },
            }

        signal_cost = sum(
            (
                cls.SIGNAL_COSTS.get(
                    number,
                    Decimal("0"),
                )
                for number in range(
                    1,
                    player["signals_used"] + 1,
                )
            ),
            Decimal("0"),
        )

        score = max(
            Decimal("1"),
            cls.BASE_POINTS - signal_cost,
        )

        player["solved"] = True
        player["correct_at"] = (
            now.isoformat()
        )
        player["score"] = str(score)

        return {
            "points_awarded": score,
            "score": score,
            "result": {
                "correct": True,
                "submitted": True,
                "signals_used": player[
                    "signals_used"
                ],
                "score": str(score),
            },
        }

    # ------------------------------------------------------------------
    # COMPLETION
    # ------------------------------------------------------------------

    @classmethod
    def is_complete(
        cls,
        round_obj,
    ):
        state = HeadToHeadState.get(
            round_obj
        )

        return all(
            player["submitted"]
            for player in state[
                "players"
            ].values()
        )

    @classmethod
    def is_expired(
        cls,
        round_obj,
    ):
        if not round_obj.ends_at:
            return False

        return (
            timezone.now()
            >= round_obj.ends_at
        )

    @classmethod
    def finish(
        cls,
        round_obj,
        *,
        reason="completed",
    ):
        state = HeadToHeadState.get(
            round_obj
        )

        if state["phase"] == "completed":
            return {
                "winner_id": state[
                    "winner_id"
                ],
                "player_one_score": Decimal(
                    state["players"][
                        str(
                            round_obj.match
                            .player_one_id
                        )
                    ]["score"]
                ),
                "player_two_score": Decimal(
                    state["players"][
                        str(
                            round_obj.match
                            .player_two_id
                        )
                    ]["score"]
                ),
            }

        match = round_obj.match

        player_one_key = str(
            match.player_one_id
        )

        player_two_key = str(
            match.player_two_id
        )

        player_one = state[
            "players"
        ][player_one_key]

        player_two = state[
            "players"
        ][player_two_key]

        score_one = Decimal(
            player_one["score"]
        )

        score_two = Decimal(
            player_two["score"]
        )

        winner_id = None

        if score_one > score_two:
            winner_id = match.player_one_id

        elif score_two > score_one:
            winner_id = match.player_two_id

        else:
            winner_id = cls._resolve_tie(
                match=match,
                player_one=player_one,
                player_two=player_two,
            )

        state["phase"] = "completed"
        state["winner_id"] = winner_id
        state["completed_at"] = (
            timezone.now().isoformat()
        )
        state["completion_reason"] = reason

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return {
            "winner_id": winner_id,
            "player_one_score": score_one,
            "player_two_score": score_two,
            "reason": reason,
        }

    @classmethod
    def _resolve_tie(
        cls,
        *,
        match,
        player_one,
        player_two,
    ):
        """
        Score tie-break:

        1. Correct solver beats non-solver.
        2. If both solved, earlier correct submission wins.
        3. If neither solved, the round is a draw.
        """

        if (
            player_one["solved"]
            and not player_two["solved"]
        ):
            return match.player_one_id

        if (
            player_two["solved"]
            and not player_one["solved"]
        ):
            return match.player_two_id

        if (
            player_one["solved"]
            and player_two["solved"]
        ):
            first = player_one[
                "correct_at"
            ]
            second = player_two[
                "correct_at"
            ]

            if first and second:
                if first < second:
                    return match.player_one_id

                if second < first:
                    return match.player_two_id

        return None