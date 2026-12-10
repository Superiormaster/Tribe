"""
Signal Game Engine.

Controls Signal puzzle gameplay.

This engine preserves the existing Tribe Head-to-Head
game interface while replacing procedural puzzle
generation with the curated Signal puzzle bank.

Supported gameplay:
    - Head-to-Head
    - Season
    - Practice

Responsibilities:
    - Select approved puzzles.
    - Build server-side puzzle state.
    - Build public and private player views.
    - Validate player actions.
    - Process Signal hints.
    - Validate puzzle answers.
    - Calculate individual puzzle scores.
    - Determine round completion.
    - Determine round winners.

This engine does not handle:
    - TRBC transactions.
    - Wallet balances.
    - Reputation rewards.
    - Match settlement.
    - Season points.
    - Financial rewards.

Those responsibilities remain with Tribe's
existing systems.
"""

import random

from decimal import Decimal

from django.utils import timezone

from ...state import HeadToHeadState

from .answer_normalizer import SignalAnswerNormalizer
from .puzzle_bank import SignalPuzzleBank
from .puzzle_selector import SignalPuzzleSelector
from .scoring import SignalScoring

from .categories import CATEGORY_COLLECTIONS


class SignalGame:

    ROUND_TYPE = "signal"

    ACTION_SOLVE = "solve"
    ACTION_SIGNAL = "signal"

    ACTIONS = (
        ACTION_SOLVE,
        ACTION_SIGNAL,
    )

    # --------------------------------------------------
    # SIGNAL COSTS
    # --------------------------------------------------

    SIGNAL_COSTS = {
        1: Decimal("1"),
        2: Decimal("2"),
        3: Decimal("3"),
    }

    MAX_SIGNALS_PER_PLAYER = 3

    # --------------------------------------------------
    # ROUND DURATION
    # --------------------------------------------------

    ROUND_DURATION_SECONDS = {
        "easy": 45,
        "medium": 40,
        "hard": 35,
    }

    # --------------------------------------------------
    # CATEGORY WEIGHTS
    # --------------------------------------------------

    CATEGORY_WEIGHTS = {
        "easy": {
            "sequence": 30,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 10,
            "deduction": 5,
        },

        "medium": {
            "sequence": 20,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 15,
            "deduction": 10,
        },

        "hard": {
            "sequence": 15,
            "transformation": 20,
            "relationship": 20,
            "classification": 15,
            "constraint": 15,
            "deduction": 15,
        },
    }

    # --------------------------------------------------
    # PUZZLE BANK
    # --------------------------------------------------

    _bank = None
    _selector = None

    @classmethod
    def get_bank(cls):
        """
        Return the central Signal puzzle bank.

        The bank is initialized once per application
        process using the six curated category collections.
        """

        if cls._bank is None:

            puzzles = []

            for category_puzzles in (
                CATEGORY_COLLECTIONS.values()
            ):
                puzzles.extend(
                    category_puzzles
                )

            cls._bank = SignalPuzzleBank(
                puzzles=puzzles
            )

            cls._selector = SignalPuzzleSelector(
                cls._bank
            )

        return cls._bank

    @classmethod
    def get_selector(cls):
        """
        Return the Signal puzzle selector.
        """

        cls.get_bank()

        return cls._selector

    # --------------------------------------------------
    # CATEGORY SELECTION
    # --------------------------------------------------

    @classmethod
    def _choose_category(
        cls,
        *,
        difficulty,
        used_puzzle_ids=None,
        rng=None,
    ):
        """
        Choose a category using the existing category
        weighting system.

        Categories without available puzzles are excluded.

        This prevents the engine from failing simply
        because one category has exhausted its puzzles.
        """

        weights = cls.CATEGORY_WEIGHTS[difficulty]

        selector = cls.get_selector()

        available_categories = {}

        for category, weight in weights.items():

            available = selector.get_available(
                category=category,
                difficulty=difficulty,
                used_puzzle_ids=used_puzzle_ids,
            )

            if available:
                available_categories[category] = weight

        if not available_categories:
            raise ValueError(
                "No unused Signal puzzles remain "
                "for the requested difficulty."
            )

        categories = list(
            available_categories.keys()
        )

        category_weights = [
            available_categories[category]
            for category in categories
        ]

        rng = rng or random.SystemRandom()

        return rng.choices(
            categories,
            weights=category_weights,
            k=1,
        )[0]

    # --------------------------------------------------
    # SELECT PUZZLE
    # --------------------------------------------------

    @classmethod
    def _select_puzzle(
        cls,
        *,
        difficulty,
        used_puzzle_ids=None,
        rng=None,
    ):
        """
        Select one approved puzzle.

        Category selection follows the existing
        category weighting system.
        """

        rng = rng or random.SystemRandom()

        category = cls._choose_category(
            difficulty=difficulty,
            used_puzzle_ids=used_puzzle_ids,
            rng=rng,
        )

        puzzle = cls.get_selector().select(
            category=category,
            difficulty=difficulty,
            used_puzzle_ids=used_puzzle_ids,
            rng=rng,
        )

        return puzzle

    # --------------------------------------------------
    # START ROUND
    # --------------------------------------------------

    @classmethod
    def start(
        cls,
        round_obj,
        *,
        used_puzzle_ids=None,
    ):
        """
        Initialize a Signal round.

        The existing Tribe round architecture supplies
        the round and match objects.

        used_puzzle_ids:
            Previously used puzzle IDs for this match.

            The calling match service must retrieve and
            supply these IDs when starting another round.
        """

        match = round_obj.match

        if not match.player_two_id:
            raise ValueError(
                "Signal requires two participants."
            )

        difficulty = (
            match.challenge.difficulty
            if match.challenge_id
            else "medium"
        )

        if difficulty not in cls.ROUND_DURATION_SECONDS:
            difficulty = "medium"

        # ----------------------------------------------
        # SELECT CURATED PUZZLE
        # ----------------------------------------------

        puzzle = cls._select_puzzle(
            difficulty=difficulty,
            used_puzzle_ids=used_puzzle_ids,
        )

        # ----------------------------------------------
        # BUILD PLAYER VIEWS
        # ----------------------------------------------

        puzzle_state = cls._build(
            puzzle=puzzle,
            player_one_id=match.player_one_id,
            player_two_id=match.player_two_id,
        )

        # ----------------------------------------------
        # ROUND TIMER
        # ----------------------------------------------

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

        # ----------------------------------------------
        # PLAYER STATE
        # ----------------------------------------------

        state = {
            "version": 3,

            "phase": "playing",

            "puzzle": puzzle_state["server_state"],

            "players": {
                str(match.player_one_id): {
                    "signals_used": 0,
                    "signal_cost": "0",

                    "solved": False,
                    "submitted": False,

                    "score": "0",

                    "solve_attempts": 0,

                    "submitted_at": None,
                    "correct_at": None,
                },

                str(match.player_two_id): {
                    "signals_used": 0,
                    "signal_cost": "0",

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
            "public_state": (
                puzzle_state["public_state"]
            ),

            "ends_at": (
                round_obj.ends_at.isoformat()
            ),
        }

    # --------------------------------------------------
    # BUILD SERVER / PUBLIC / PRIVATE STATE
    # --------------------------------------------------

    @classmethod
    def _build(
        cls,
        *,
        puzzle,
        player_one_id,
        player_two_id,
    ):
        """
        Build the server-side puzzle state.

        The correct answer and signal answers remain
        server-side.

        Players receive only their permitted views.
        """

        examples = puzzle.get(
            "examples",
            [],
        )

        category = puzzle["category"]

        # ----------------------------------------------
        # CLASSIFICATION
        # ----------------------------------------------

        if category == "classification":

            player_one_examples = []
            player_two_examples = []

            public_examples = examples

        # ----------------------------------------------
        # FOUR OR MORE EXAMPLES
        # ----------------------------------------------

        elif len(examples) >= 4:

            player_one_examples = examples[:2]

            player_two_examples = examples[2:4]

            public_examples = examples[4:]

        # ----------------------------------------------
        # THREE EXAMPLES
        # ----------------------------------------------

        elif len(examples) == 3:

            player_one_examples = examples[:1]

            player_two_examples = examples[1:3]

            public_examples = examples[:1]

        # ----------------------------------------------
        # TWO OR FEWER EXAMPLES
        # ----------------------------------------------

        else:

            player_one_examples = examples

            player_two_examples = examples

            public_examples = []

        # ----------------------------------------------
        # SIGNALS
        # ----------------------------------------------

        signals = {
            str(index + 1): signal
            for index, signal in enumerate(
                puzzle["signals"]
            )
        }

        # ----------------------------------------------
        # SERVER STATE
        # ----------------------------------------------

        server_state = {
            "puzzle_id": puzzle["id"],

            "seed": None,

            "category": category,

            "difficulty": puzzle["difficulty"],

            "prompt": puzzle["prompt"],

            "answer": puzzle["answer"],

            "answer_type": puzzle["answer_type"],

            "target": puzzle.get("target"),

            "examples": examples,

            "signals": signals,

            "private_views": {
                str(player_one_id): {
                    "examples": player_one_examples,
                },

                str(player_two_id): {
                    "examples": player_two_examples,
                },
            },

            "public_state": {
                "category": category,

                "difficulty": puzzle["difficulty"],

                "prompt": puzzle["prompt"],

                "examples": public_examples,

                "target": puzzle.get("target"),
            },
        }

        return {
            "server_state": server_state,

            "public_state": (
                server_state["public_state"]
            ),
        }

    # --------------------------------------------------
    # PLAYER VIEW
    # --------------------------------------------------

    @classmethod
    def get_player_view(
        cls,
        *,
        round_obj,
        user_id,
    ):
        """
        Return the permitted Signal view for a player.

        The correct answer and signal answers are never
        included in this response.
        """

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

        player = state["players"][
            player_key
        ]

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

            "submitted": player["submitted"],

            "opponent_submitted": (
                opponent["submitted"]
            ),

            "available_signals": [
                {
                    "id": int(signal_id),

                    "question": signal["question"],
                }

                for signal_id, signal in (
                    puzzle.get(
                        "signals",
                        {},
                    ).items()
                )
            ],

            "ends_at": (
                round_obj.ends_at.isoformat()
                if round_obj.ends_at
                else None
            ),
        }

    # --------------------------------------------------
    # VALIDATION
    # --------------------------------------------------

    @classmethod
    def validate_action(
        cls,
        *,
        round_obj,
        user,
        action,
        value,
    ):
        """
        Validate a player's requested action.
        """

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
                value=value,
            )

        elif action == cls.ACTION_SIGNAL:

            cls._validate_signal(
                round_obj=round_obj,
                player=player,
                value=value,
            )

        return True

    # --------------------------------------------------
    # VALIDATE SOLVE
    # --------------------------------------------------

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

    # --------------------------------------------------
    # VALIDATE SIGNAL
    # --------------------------------------------------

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

        if (
            not isinstance(signal_id, int)
            or isinstance(signal_id, bool)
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

    # --------------------------------------------------
    # ACTION PROCESSING
    # --------------------------------------------------

    @classmethod
    def score_action(
        cls,
        *,
        round_obj,
        user,
        action,
        value,
    ):
        """
        Process a validated player action.

        All state modifications are persisted through
        HeadToHeadState.set().
        """

        # Revalidate here because callers should not be
        # able to bypass action validation.

        cls.validate_action(
            round_obj=round_obj,
            user=user,
            action=action,
            value=value,
        )

        state = HeadToHeadState.get(
            round_obj
        )

        player_key = str(user.id)

        if action == cls.ACTION_SIGNAL:

            result = cls._process_signal(
                state=state,
                player_key=player_key,
                value=value,
            )

        elif action == cls.ACTION_SOLVE:

            result = cls._process_solve(
                round_obj=round_obj,
                state=state,
                player_key=player_key,
                value=value,
            )

        else:
            raise ValueError(
                "Unsupported Signal action."
            )

        HeadToHeadState.set(
            round_obj,
            state,
        )

        return result

    # --------------------------------------------------
    # PROCESS SIGNAL
    # --------------------------------------------------

    @classmethod
    def _process_signal(
        cls,
        *,
        state,
        player_key,
        value,
    ):
        """
        Reveal one signal to the requesting player.

        Signal costs are recorded and deducted from
        the player's final puzzle score.
        """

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

        current_cost = Decimal(
            player["signal_cost"]
        )

        new_cost = current_cost + cost

        player["signal_cost"] = str(
            new_cost
        )

        return {
            "points_awarded": -cost,

            "score": Decimal(
                player["score"]
            ),

            "result": {
                "signal_id": signal_id,

                "question": signal["question"],

                "answer": signal["answer"],

                "cost": str(cost),

                "signals_used": signal_number,

                "signals_remaining": (
                    cls.MAX_SIGNALS_PER_PLAYER
                    - signal_number
                ),
            },
        }

    # --------------------------------------------------
    # PROCESS SOLVE
    # --------------------------------------------------

    @classmethod
    def _process_solve(
        cls,
        *,
        round_obj,
        state,
        player_key,
        value,
    ):
        """
        Process a submitted puzzle answer.

        Uses SignalScoring for the puzzle-answer score.

        Signal costs are deducted from the final score.

        Time remaining is calculated using the
        server-controlled round deadline.
        """

        player = state["players"][
            player_key
        ]

        player["solve_attempts"] += 1

        submitted_answer = value[
            "answer"
        ]

        puzzle = state["puzzle"]

        expected_answer = puzzle["answer"]

        now = timezone.now()

        # ----------------------------------------------
        # SERVER-CONTROLLED TIME REMAINING
        # ----------------------------------------------

        time_remaining = Decimal("0")

        if round_obj.ends_at:

            remaining = (
                round_obj.ends_at - now
            ).total_seconds()

            time_remaining = max(
                Decimal("0"),
                Decimal(str(remaining)),
            )

        # ----------------------------------------------
        # CALCULATE PUZZLE SCORE
        # ----------------------------------------------

        scoring_result = (
            SignalScoring.calculate_score(
                submitted_answer=submitted_answer,

                expected_answer=expected_answer,

                difficulty=puzzle["difficulty"],

                time_remaining=time_remaining,
            )
        )

        player["submitted"] = True

        player["submitted_at"] = (
            now.isoformat()
        )

        # ----------------------------------------------
        # INCORRECT ANSWER
        # ----------------------------------------------

        if not scoring_result["correct"]:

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

                    "score": "0",
                },
            }

        # ----------------------------------------------
        # DEDUCT SIGNAL COSTS
        # ----------------------------------------------

        signal_cost = Decimal(
            player["signal_cost"]
        )

        puzzle_score = Decimal(
            scoring_result["final_score"]
        )

        final_score = max(
            Decimal("0"),
            puzzle_score - signal_cost,
        )

        # ----------------------------------------------
        # UPDATE PLAYER
        # ----------------------------------------------

        player["solved"] = True

        player["correct_at"] = (
            now.isoformat()
        )

        player["score"] = str(
            final_score
        )

        return {
            "points_awarded": final_score,

            "score": final_score,

            "result": {
                "correct": True,

                "submitted": True,

                "attempts": player[
                    "solve_attempts"
                ],

                "signals_used": player[
                    "signals_used"
                ],

                "base_score": (
                    scoring_result["base_score"]
                ),

                "time_bonus": (
                    scoring_result["time_bonus"]
                ),

                "difficulty_multiplier": (
                    scoring_result[
                        "difficulty_multiplier"
                    ]
                ),

                "signal_cost": str(
                    signal_cost
                ),

                "final_score": str(
                    final_score
                ),
            },
        }

    # --------------------------------------------------
    # COMPLETION
    # --------------------------------------------------

    @classmethod
    def is_complete(
        cls,
        round_obj,
    ):
        """
        A Signal round is complete when both
        participants have submitted.
        """

        state = HeadToHeadState.get(
            round_obj
        )

        return all(
            player["submitted"]

            for player in state["players"].values()
        )

    # --------------------------------------------------
    # EXPIRATION
    # --------------------------------------------------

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

    # --------------------------------------------------
    # FINISH ROUND
    # --------------------------------------------------

    @classmethod
    def finish(
        cls,
        round_obj,
        *,
        reason="completed",
    ):
        """
        Finish the Signal round and determine its winner.

        This does not perform financial settlement
        or season-point allocation.
        """

        state = HeadToHeadState.get(
            round_obj
        )

        match = round_obj.match

        player_one_key = str(
            match.player_one_id
        )

        player_two_key = str(
            match.player_two_id
        )

        # ----------------------------------------------
        # ALREADY COMPLETED
        # ----------------------------------------------

        if state["phase"] == "completed":

            return {
                "winner_id": state["winner_id"],

                "player_one_score": Decimal(
                    state["players"][
                        player_one_key
                    ]["score"]
                ),

                "player_two_score": Decimal(
                    state["players"][
                        player_two_key
                    ]["score"]
                ),

                "reason": state[
                    "completion_reason"
                ],
            }

        # ----------------------------------------------
        # GET PLAYER SCORES
        # ----------------------------------------------

        player_one = state["players"][
            player_one_key
        ]

        player_two = state["players"][
            player_two_key
        ]

        score_one = Decimal(
            player_one["score"]
        )

        score_two = Decimal(
            player_two["score"]
        )

        # ----------------------------------------------
        # DETERMINE WINNER
        # ----------------------------------------------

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

        # ----------------------------------------------
        # UPDATE STATE
        # ----------------------------------------------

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

    # --------------------------------------------------
    # TIE RESOLUTION
    # --------------------------------------------------

    @classmethod
    def _resolve_tie(
        cls,
        *,
        match,
        player_one,
        player_two,
    ):
        """
        Resolve equal-score results.

        Tie-break order:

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