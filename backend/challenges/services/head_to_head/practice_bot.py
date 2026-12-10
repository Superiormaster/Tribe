import uuid
import random
import hashlib

from decimal import Decimal
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from datetime import timedelta

from challenges.models import (
    Challenge,
    HeadToHeadMatch,
    HeadToHeadRound,
)

from challenges.services.head_to_head.games.memory_answers import (
    MemoryAnswerNormalizer,
)
from challenges.services.head_to_head.games.shift_puzzles import (
    ShiftPuzzleGenerator,
)
from challenges.services.head_to_head.games.signal import (
    SignalAnswerNormalizer,
)
from .solo_rules import HeadToHeadSoloRules

from .engine import HeadToHeadEngine


User = get_user_model()


PRACTICE_METADATA_KEY = "practice_mode"


class PracticeBotService:

    BOT_USERNAME = "tribe_practice_bot"
    BOT_EMAIL = "practice-bot@tribe-app.app"

    BOT_ACCURACY = {
        "easy": 0.40,
        "medium": 0.65,
        "hard": 0.85,
    }

    SHIFT_SUBOPTIMAL_CHANCE = {
        "easy": 0.65,
        "medium": 0.30,
        "hard": 0.10,
    }

    @classmethod
    def generate_action(cls, *, match, round_obj, bot):
        """
        Generate a valid action for the practice bot.

        This method only generates an action.
        The actual action must still be submitted
        through HeadToHeadEngine.submit_action().
        """

        metadata = match.metadata or {}

        if not cls.is_practice_match(match):
            return None

        difficulty = metadata.get("difficulty", "easy")
        game_type = metadata.get("game_type")

        if game_type == "memory":
            return cls._memory_action(
                round_obj=round_obj,
                difficulty=difficulty,
            )

        if game_type == "signal":
            return cls._signal_action(
                round_obj=round_obj,
                difficulty=difficulty,
            )

        if game_type == "shift":
            return cls._shift_action(
                round_obj=round_obj,
                difficulty=difficulty,
                bot=bot,
            )

        return None

    @classmethod
    def _memory_action(cls, *, round_obj, difficulty):
        state = round_obj.state or {}

        puzzle = state.get("puzzle") or {}
        changed_positions = puzzle.get("changed_positions") or []
        board_size = puzzle.get("board_size", 0)

        if not changed_positions or not board_size:
            return None

        accuracy = cls.BOT_ACCURACY.get(
            difficulty,
            cls.BOT_ACCURACY["easy"],
        )

        selected = list(changed_positions)

        if random.random() > accuracy:
            alternatives = [
                position
                for position in range(board_size)
                if position not in changed_positions
            ]

            if alternatives:
                # Replace at least one correct position.
                index = random.randrange(len(selected))

                selected[index] = random.choice(
                    alternatives
                )

        return {
            "action": "select",
            "value": {
                "positions": MemoryAnswerNormalizer.normalize_positions(
                    selected
                )
            },
        }

    @classmethod
    def _signal_action(cls, *, round_obj, difficulty):
        state = round_obj.state or {}

        puzzle = state.get("puzzle") or {}
        answer = puzzle.get("answer")

        if answer is None:
            return None

        accuracy = cls.BOT_ACCURACY.get(
            difficulty,
            cls.BOT_ACCURACY["easy"],
        )

        if random.random() <= accuracy:
            submitted_answer = str(answer)
        else:
            # Appending text guarantees a different normalized answer.
            submitted_answer = f"{answer} incorrect"

            if SignalAnswerNormalizer.matches(
                submitted_answer,
                answer,
            ):
                submitted_answer = f"incorrect {answer}"

        return {
            "action": "solve",
            "value": {
                "answer": submitted_answer,
            },
        }

    @classmethod
    def _shift_action(cls, *, round_obj, difficulty, bot):
        state = round_obj.state or {}

        players = state.get("players") or {}

        bot_state = players.get(str(bot.id))

        if not bot_state:
            return None

        opponent_id = (
            round_obj.match.player_one_id
            if bot.id == round_obj.match.player_two_id
            else round_obj.match.player_two_id
        )

        opponent_state = players.get(str(opponent_id))

        if not opponent_state:
            return None

        environment = state.get("environment") or {}

        position = bot_state.get("position", 0)
        energy = bot_state.get("energy", 0)

        opponent_position = opponent_state.get(
            "position",
            0,
        )

        current_turn = state.get("current_turn", 1)

        outcomes = []

        for choice in ("A", "B", "C"):
            outcome = ShiftPuzzleGenerator.calculate_outcome(
                choice=choice,
                position=position,
                energy=energy,
                environment=environment,
                opponent_position=opponent_position,
                turn=current_turn,
            )

            outcomes.append(outcome)

        outcomes.sort(
            key=lambda item: item["points"],
            reverse=True,
        )

        best_outcome = outcomes[0]

        suboptimal_chance = cls.SHIFT_SUBOPTIMAL_CHANCE.get(
            difficulty,
            cls.SHIFT_SUBOPTIMAL_CHANCE["easy"],
        )

        if (
            len(outcomes) > 1
            and random.random() < suboptimal_chance
        ):
            # Select from the weaker available choices.
            selected = random.choice(outcomes[1:])
        else:
            selected = best_outcome

        return {
            "action": "select",
            "value": {
                "choice": selected["choice"],
            },
        }

    @classmethod
    @transaction.atomic
    def get_bot_user(cls):
        """
        Return the dedicated system bot account.

        This account cannot log in and is used only as
        the opponent in backend-controlled practice games.
        """

        bot, created = User.objects.get_or_create(
            username=cls.BOT_USERNAME,
            defaults={
                "email": cls.BOT_EMAIL,
                "full_name": "Tribe Practice Bot",
                "is_active": False,
                "is_deactivated": True,
                "email_verified": True,
                "role": "user",
            },
        )

        if created:
            bot.set_unusable_password()
            bot.save(update_fields=["password"])

        return bot

    @staticmethod
    def is_practice_match(match):
        metadata = match.metadata or {}

        return (
            metadata.get(PRACTICE_METADATA_KEY)
            is True
        )

    @classmethod
    @transaction.atomic
    def create_match(
        cls,
        *,
        user,
        game_type,
        difficulty="easy",
        duration_seconds=180,
    ):
        """
        Create a practice match.

        No entry fee.
        No ChallengeEntry.
        No TRBC transaction.
        No competitive matchmaking.
        """

        allowed_games = {
            "signal",
            "memory",
            "shift",
        }

        if game_type not in allowed_games:
            raise ValueError("Unsupported practice game.")

        if difficulty not in {
            "easy",
            "medium",
            "hard",
        }:
            raise ValueError("Invalid difficulty.")

        if duration_seconds not in {180, 300}:
            raise ValueError("Invalid game duration.")

        now = timezone.now()

        bot = cls.get_bot_user()

        challenge = Challenge.objects.create(
            title=f"{game_type.title()} Practice",
            slug=(
                f"{game_type}-practice-"
                f"{uuid.uuid4().hex[:12]}"
            ),
            description="Practice against the Tribe computer opponent.",
            challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
            difficulty=difficulty,
            status=Challenge.STATUS_LIVE,
            entry_fee=0,
            prize_pool=0,
            min_participants=1,
            max_participants=2,
            starts_at=now,
            ends_at=now + timedelta(days=1),
            duration_seconds=duration_seconds,
            created_by=user,
            content_config={
                "game_type": game_type,
                PRACTICE_METADATA_KEY: True,
            },
            metadata={
                PRACTICE_METADATA_KEY: True,
            },
        )

        match = HeadToHeadMatch.objects.create(
            challenge=challenge,
            player_one=user,
            player_two=bot,
            entry_fee=0,
            status=HeadToHeadMatch.STATUS_READY,
            total_rounds=3,
            duration_seconds=duration_seconds,
            mode=HeadToHeadMatch.MODE_INSTANT,
            metadata={
                PRACTICE_METADATA_KEY: True,
                "practice_owner_id": user.id,
                "bot_version": 1,
                "difficulty": difficulty,
                "game_type": game_type,
            },
        )

        HeadToHeadEngine.start_match(
            match_id=match.id,
            round_type=game_type,
        )

        match.refresh_from_db()

        return match

    @classmethod
    def submit_bot_action(
        cls,
        *,
        match_id,
        round_id,
    ):
        """
        Generate and submit one bot action through
        HeadToHeadEngine.

        Signal and Memory:
            One bot action per round.

        Shift:
            One bot action per turn.

        This method never runs from GET/polling.
        """

        with transaction.atomic():

            # Lock the match first, following the same
            # lock order used by HeadToHeadEngine.
            match = (
                HeadToHeadMatch.objects
                .select_for_update()
                .get(id=match_id)
            )

            if not cls.is_practice_match(match):
                return {
                    "submitted": False,
                    "reason": "not_practice_match",
                }

            if match.status != HeadToHeadMatch.STATUS_LIVE:
                return {
                    "submitted": False,
                    "reason": "match_not_live",
                }

            if HeadToHeadEngine.is_gameplay_expired(
                match=match,
            ):
                return {
                    "submitted": False,
                    "reason": "match_expired",
                }

            # Lock the requested round.
            round_obj = (
                HeadToHeadRound.objects
                .select_for_update()
                .select_related("match")
                .filter(
                    id=round_id,
                    match=match,
                )
                .first()
            )

            if round_obj is None:
                return {
                    "submitted": False,
                    "reason": "round_not_found",
                }

            if round_obj.round_number != match.current_round:
                return {
                    "submitted": False,
                    "reason": "not_current_round",
                }

            if (
                round_obj.status
                != HeadToHeadRound.STATUS_ACTIVE
            ):
                return {
                    "submitted": False,
                    "reason": "round_not_active",
                }

            now = timezone.now()

            if (
                round_obj.ends_at
                and now >= round_obj.ends_at
            ):
                return {
                    "submitted": False,
                    "reason": "round_expired",
                }

            bot = cls.get_bot_user()

            if bot.id != match.player_two_id:
                return {
                    "submitted": False,
                    "reason": "invalid_bot_participant",
                }

            state = round_obj.state or {}
            players = state.get("players") or {}

            human_state = players.get(
                str(match.player_one_id),
                {},
            )

            bot_state = players.get(
                str(bot.id),
                {},
            )

            # The bot only responds after the human has
            # submitted their action for this round/turn.
            if not human_state.get("submitted", False):
                return {
                    "submitted": False,
                    "reason": "human_not_submitted",
                }

            # Prevent duplicate bot actions.
            if bot_state.get("submitted", False):
                return {
                    "submitted": False,
                    "reason": "bot_already_submitted",
                }

            # Shift has multiple decisions in one round.
            # Each turn needs a different idempotency key.
            current_turn = state.get("current_turn", 1)

            game_type = (
                match.metadata or {}
            ).get("game_type")

            turn_key = (
                current_turn
                if game_type == "shift"
                else 0
            )

            raw_key = (
                f"{match.id}:"
                f"{round_obj.id}:"
                f"{turn_key}"
            )

            request_id = (
                "pb-"
                + hashlib.sha256(
                    raw_key.encode("utf-8")
                ).hexdigest()[:32]
            )

            # Generate the game-specific bot action.
            generated = cls.generate_action(
                match=match,
                round_obj=round_obj,
                bot=bot,
            )

            if not generated:
                return {
                    "submitted": False,
                    "reason": "action_generation_failed",
                }

            # Submit through the same engine used by
            # the real human player.
            result = HeadToHeadEngine.submit_action(
                user=bot,
                match_id=match.id,
                round_id=round_obj.id,
                action=generated["action"],
                value=generated["value"],
                request_id=request_id,
            )

            return {
                "submitted": True,
                "round_id": round_obj.id,
                "request_id": request_id,
                "result": (
                    result.result
                    if hasattr(result, "result")
                    else result
                ),
            }

    @staticmethod
    @transaction.atomic
    def complete_if_finished(*, match_id):
        """
        Complete a practice match after all planned rounds finish.

        Practice matches:
        - Do not award TRBC.
        - Do not refund entry fees.
        - Do not update competitive ChallengeStats.
        - Use the existing Solo H2H result rules.
        """

        # Follow the same lock order as HeadToHeadEngine:
        # match first, then rounds.
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )

        if not PracticeBotService.is_practice_match(match):
            raise ValueError(
                "Only practice matches can use practice completion."
            )

        if match.status == HeadToHeadMatch.STATUS_COMPLETED:
            return match

        if match.status != HeadToHeadMatch.STATUS_LIVE:
            return match

        rounds = list(
            HeadToHeadRound.objects
            .select_for_update()
            .filter(match_id=match.id)
            .order_by("round_number")
        )

        # All planned rounds must exist and be completed.
        if len(rounds) != match.total_rounds:
            return match

        if any(
            round_obj.status != HeadToHeadRound.STATUS_COMPLETED
            for round_obj in rounds
        ):
            return match

        player_one_round_wins = 0
        player_two_round_wins = 0
        draws = 0

        for round_obj in rounds:
            if round_obj.winner_id == match.player_one_id:
                player_one_round_wins += 1

            elif round_obj.winner_id == match.player_two_id:
                player_two_round_wins += 1

            elif round_obj.winner_id is None:
                draws += 1

            else:
                raise ValueError(
                    "A practice round has an invalid winner."
                )

        # Only completed rounds contribute to final scores.
        match.player_one_score = sum(
            (
                round_obj.player_one_score or Decimal("0")
                for round_obj in rounds
            ),
            Decimal("0"),
        )

        match.player_two_score = sum(
            (
                round_obj.player_two_score or Decimal("0")
                for round_obj in rounds
            ),
            Decimal("0"),
        )

        # Apply the same round-win rules as competitive Solo H2H.
        result = HeadToHeadSoloRules.determine_result(
            player_one_round_wins=player_one_round_wins,
            player_two_round_wins=player_two_round_wins,
            player_one_round_draws=draws,
            player_two_round_draws=draws,
            player_one_score=match.player_one_score,
            player_two_score=match.player_two_score,
            match_timed_out=False,
        )

        winner_key = result["winner"]

        if winner_key == "player_one":
            match.winner_id = match.player_one_id

        elif winner_key == "player_two":
            match.winner_id = match.player_two_id

        else:
            match.winner = None

        now = timezone.now()

        match.status = HeadToHeadMatch.STATUS_COMPLETED
        match.completed_at = now

        metadata = dict(match.metadata or {})

        metadata["practice_result"] = {
            "result": result["result"],
            "winner": winner_key,
            "player_one_round_wins": player_one_round_wins,
            "player_two_round_wins": player_two_round_wins,
            "player_one_round_draws": draws,
            "player_two_round_draws": draws,
            "player_one_score": str(match.player_one_score),
            "player_two_score": str(match.player_two_score),
            "completion_reason": result["completion_reason"],
        }

        match.metadata = metadata

        match.save(
            update_fields=[
                "status",
                "winner",
                "player_one_score",
                "player_two_score",
                "completed_at",
                "metadata",
                "updated_at",
            ]
        )

        return match