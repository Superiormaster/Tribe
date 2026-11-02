from django.db import transaction
from django.utils import timezone
from datetime import timedelta

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadRound,
    HeadToHeadAction,
)

from .scoring import HeadToHeadScoring
from .games.signal import SignalGame
from .games.memory import MemoryGame
from .games.shift import ShiftGame


GAME_ENGINES = {
    HeadToHeadRound.TYPE_SIGNAL: SignalGame,
    HeadToHeadRound.TYPE_MEMORY: MemoryGame,
    HeadToHeadRound.TYPE_SHIFT: ShiftGame,
}


class HeadToHeadEngine:

    @staticmethod
    def get_game_engine(round_type):
        try:
            return GAME_ENGINES[round_type]
        except KeyError:
            raise ValueError(
                "Unsupported head-to-head game."
            )

    @staticmethod
    @transaction.atomic
    def start_match(
        *,
        match_id,
        round_type,
    ):
        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )
    
        if match.status != (
            HeadToHeadMatch.STATUS_READY
        ):
            raise ValueError(
                "Match is not ready to start."
            )
    
        if not match.player_one_id:
            raise ValueError(
                "Player one is required."
            )
    
        if not match.player_two_id:
            raise ValueError(
                "Player two is required."
            )
    
        if round_type not in GAME_ENGINES:
            raise ValueError(
                "Unsupported head-to-head game type."
            )
    
        match.status = (
            HeadToHeadMatch.STATUS_LIVE
        )
    
        now = timezone.now()

        match.started_at = now
        match.current_round = 1
        if not match.season_id:
            match.expires_at = (
                now + timedelta(
                    seconds=match.duration_seconds
                )
            )
    
        match.save(
            update_fields=[
                "status",
                "expires_at",
                "started_at",
                "current_round",
                "updated_at",
            ]
        )
    
        HeadToHeadEngine.create_round(
            match=match,
            round_number=1,
            round_type=round_type,
        )
    
        return match

    @staticmethod
    @transaction.atomic
    def create_round(
        *,
        match,
        round_number,
        round_type,
    ):
        allowed = {
            HeadToHeadRound.TYPE_SIGNAL,
            HeadToHeadRound.TYPE_MEMORY,
            HeadToHeadRound.TYPE_SHIFT,
        }
    
        if round_type not in allowed:
            raise ValueError(
                "Unsupported head-to-head round type."
            )
    
        if HeadToHeadRound.objects.filter(
            match=match,
            round_number=round_number,
        ).exists():
            raise ValueError(
                "Head-to-head round already exists."
            )
    
        round_obj = HeadToHeadRound.objects.create(
            match=match,
            round_type=round_type,
            round_number=round_number,
            status=HeadToHeadRound.STATUS_ACTIVE,
            started_at=timezone.now(),
        )
    
        game_engine = (
            HeadToHeadEngine.get_game_engine(
                round_type
            )
        )
    
        game_engine.start(round_obj)
    
        round_obj.save(
            update_fields=[
                "state",
                "started_at",
                "ends_at",
                "updated_at",
            ]
        )
    
        return round_obj

    @staticmethod
    @transaction.atomic
    def submit_action(
        *,
        user,
        match_id,
        round_id,
        action,
        value=None,
        request_id=None,
    ):
        if not request_id:
            raise ValueError(
                "request_id is required."
            )

        if len(request_id) > 64:
            raise ValueError(
                "request_id is too long."
            )

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )

        if match.status != HeadToHeadMatch.STATUS_LIVE:
            raise ValueError(
                "Match is not live."
            )

        if not match.started_at:
            raise ValueError(
                "Match has not started."
            )
  
        if not match.duration_seconds:
            raise ValueError(
                "Match has no duration."
            )

        game_deadline = (
            match.started_at
            + timedelta(
                seconds=match.duration_seconds
            )
        )
  
        if timezone.now() >= game_deadline:
            return {
                "status": "match_expired",
                "match_id": match.id,
                "reason": "duration_elapsed",
            }
  
        if user.id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            raise ValueError(
                "You are not a participant."
            )

        round_obj = (
            HeadToHeadRound.objects
            .select_for_update()
            .get(
                id=round_id,
                match=match,
            )
        )

        # -------------------------------------------------
        # IDEMPOTENCY
        # -------------------------------------------------

        existing = (
            HeadToHeadAction.objects
            .filter(
                round=round_obj,
                player=user,
                request_id=request_id,
            )
            .first()
        )

        if existing:
            return existing

        if (
            round_obj.status
            != HeadToHeadRound.STATUS_ACTIVE
        ):
            raise ValueError(
                "This round is not active."
            )

        game_engine = (
            HeadToHeadEngine.get_game_engine(
                round_obj.round_type
            )
        )

        now = timezone.now()

        # -------------------------------------------------
        # ROUND TIMEOUT
        # -------------------------------------------------

        if (
            round_obj.ends_at
            and now >= round_obj.ends_at
        ):
            transition = (
                HeadToHeadEngine.complete_round(
                    match=match,
                    round_obj=round_obj,
                    reason="timeout",
                )
            )

            return {
                "status": "expired",
                "round_id": round_obj.id,
                "result": transition.get("finish"),
                "round_finished": (
                    transition["round_finished"]
                ),
                "next_round": (
                    transition["next_round"]
                ),
                "match_rounds_finished": (
                    transition.get(
                        "match_rounds_finished",
                        False,
                    )
                ),
            }
  
        value = value or {}

        # -------------------------------------------------
        # VALIDATION
        # -------------------------------------------------

        game_engine.validate_action(
            round_obj=round_obj,
            user=user,
            action=action,
            value=value,
        )

        # -------------------------------------------------
        # GAME LOGIC
        # -------------------------------------------------

        result = game_engine.score_action(
            round_obj=round_obj,
            user=user,
            action=action,
            value=value,
        )

        points_awarded = result.get(
            "points_awarded",
            0,
        )

        current_score = result.get(
            "score",
            0,
        )

        # -------------------------------------------------
        # RECORD ACTION
        # -------------------------------------------------

        action_record = (
            HeadToHeadAction.objects.create(
                match=match,
                round=round_obj,
                player=user,
                action=action,
                action_key=action,
                value=value,
                result=result,
                request_id=request_id,
                points_awarded=points_awarded,
                metadata={},
            )
        )

        # -------------------------------------------------
        # SCORE SYNCHRONISATION
        # -------------------------------------------------

        HeadToHeadScoring.set_round_score(
            round_obj,
            user,
            current_score,
        )

        if hasattr(game_engine, "get_scores"):
            scores = game_engine.get_scores(
                round_obj
            )

            if scores:
                HeadToHeadScoring.set_round_score(
                    round_obj,
                    match.player_one,
                    scores.get(
                        match.player_one_id,
                        0,
                    ),
                )

                HeadToHeadScoring.set_round_score(
                    round_obj,
                    match.player_two,
                    scores.get(
                        match.player_two_id,
                        0,
                    ),
                )

        round_obj.save(
            update_fields=[
                "player_one_score",
                "player_two_score",
                "state",
                "updated_at",
            ]
        )

        # -------------------------------------------------
        # TURN COMPLETION
        # -------------------------------------------------

        if (
            hasattr(
                game_engine,
                "is_turn_complete",
            )
            and game_engine.is_turn_complete(
                round_obj
            )
        ):
            game_engine.advance_turn(
                round_obj
            )

            round_obj.save(
                update_fields=[
                    "state",
                    "updated_at",
                ]
            )

        # -------------------------------------------------
        # ROUND COMPLETION AND TRANSITION
        # -------------------------------------------------

        if game_engine.is_complete(round_obj):
            transition = (
                HeadToHeadEngine.complete_round(
                    match=match,
                    round_obj=round_obj,
                    reason="round_complete",
                )
            )

            result["round_finished"] = (
                transition["round_finished"]
            )

            result["finish"] = transition.get(
                "finish"
            )

            result["next_round"] = (
                transition["next_round"]
            )

            result["match_rounds_finished"] = (
                transition.get(
                    "match_rounds_finished",
                    False,
                )
            )

            # Save the updated action result.
            action_record.result = result

            action_record.save(
                update_fields=["result"]
            )

        return action_record

    @staticmethod
    @transaction.atomic
    def complete_round(
        *,
        match,
        round_obj,
        reason="round_complete",
    ):
        """
        Complete an active round and create the next round
        when the match still has time and rounds remaining.

        This method does not settle public-match finances
        or complete a season fixture.
        """

        # Lock and refresh the round before checking its status.
        round_obj = (
            HeadToHeadRound.objects
            .select_for_update()
            .get(
                id=round_obj.id,
                match_id=match.id,
            )
        )

        if (
            round_obj.status
            != HeadToHeadRound.STATUS_ACTIVE
        ):
            return {
                "round_finished": False,
                "round_id": round_obj.id,
                "next_round": None,
            }

        game_engine = (
            HeadToHeadEngine.get_game_engine(
                round_obj.round_type
            )
        )

        finish_result = game_engine.finish(
            round_obj,
            reason=reason,
        )

        now = timezone.now()

        round_obj.status = (
            HeadToHeadRound.STATUS_COMPLETED
        )
        round_obj.completed_at = now

        round_obj.save(
            update_fields=[
                "state",
                "status",
                "completed_at",
                "updated_at",
            ]
        )

        result = {
            "round_finished": True,
            "round_id": round_obj.id,
            "round_number": round_obj.round_number,
            "finish": finish_result,
            "next_round": None,
            "match_rounds_finished": False,
        }

        # All configured rounds have been played.
        if (
            round_obj.round_number
            >= match.total_rounds
        ):
            result["match_rounds_finished"] = True
            return result

        # Never create a new round after the overall deadline.
        if (
            match.started_at
            and match.duration_seconds
        ):
            overall_deadline = (
                match.started_at
                + timedelta(
                    seconds=match.duration_seconds
                )
            )

            if now >= overall_deadline:
                result["match_rounds_finished"] = True
                result["overall_timeout"] = True
                return result

        next_round_number = (
            round_obj.round_number + 1
        )

        next_round = (
            HeadToHeadEngine.create_round(
                match=match,
                round_number=next_round_number,
                round_type=round_obj.round_type,
            )
        )

        match.current_round = next_round_number

        match.save(
            update_fields=[
                "current_round",
                "updated_at",
            ]
        )

        result["next_round"] = {
            "id": next_round.id,
            "round_number": next_round.round_number,
            "round_type": next_round.round_type,
            "status": next_round.status,
        }

        return result

    @staticmethod
    def is_gameplay_expired(*, match, now=None):
        if match.status != HeadToHeadMatch.STATUS_LIVE:
            return False
    
        if not match.started_at or not match.duration_seconds:
            return False
    
        now = now or timezone.now()
    
        deadline = (
            match.started_at
            + timedelta(seconds=match.duration_seconds)
        )
    
        return now >= deadline

    @staticmethod
    @transaction.atomic
    def expire_active_round(
        *,
        round_id,
        now=None,
    ):
        """
        Complete one active round if its deadline has passed.

        If the overall match deadline has passed, finish the
        current round but leave match settlement to the
        appropriate public or season service.
        """

        now = now or timezone.now()

        round_obj = (
            HeadToHeadRound.objects
            .select_for_update()
            .select_related("match")
            .get(id=round_id)
        )

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=round_obj.match_id)
        )

        if match.status != HeadToHeadMatch.STATUS_LIVE:
            return {
                "expired": False,
                "reason": "match_not_live",
                "round_id": round_obj.id,
            }

        if (
            round_obj.status
            != HeadToHeadRound.STATUS_ACTIVE
        ):
            return {
                "expired": False,
                "reason": "round_not_active",
                "round_id": round_obj.id,
            }

        overall_expired = (
            HeadToHeadEngine.is_gameplay_expired(
                match=match,
                now=now,
            )
        )

        round_expired = (
            round_obj.ends_at is not None
            and now >= round_obj.ends_at
        )

        if not overall_expired and not round_expired:
            return {
                "expired": False,
                "reason": "not_due",
                "round_id": round_obj.id,
            }

        reason = (
            "duration_elapsed"
            if overall_expired
            else "timeout"
        )

        transition = (
            HeadToHeadEngine.complete_round(
                match=match,
                round_obj=round_obj,
                reason=reason,
            )
        )

        return {
            "expired": transition.get(
                "round_finished",
                False,
            ),
            "reason": reason,
            "match_id": match.id,
            "round_id": round_obj.id,
            "overall_timeout": overall_expired,
            "transition": transition,
        }

    @staticmethod
    def process_expired_rounds(*, limit=100):
        """
        Find rounds whose deadlines have passed and attempt
        to expire them safely.

        Call this periodically from a scheduled job.
        """

        now = timezone.now()

        expired_round_ids = list(
            HeadToHeadRound.objects
            .filter(
                status=HeadToHeadRound.STATUS_ACTIVE,
                match__status=HeadToHeadMatch.STATUS_LIVE,
                ends_at__lte=now,
            )
            .order_by("ends_at")
            .values_list("id", flat=True)[:limit]
        )

        results = []

        for round_id in expired_round_ids:
            result = (
                HeadToHeadEngine.expire_active_round(
                    round_id=round_id,
                    now=now,
                )
            )

            results.append(result)

        return results

    @staticmethod
    @transaction.atomic
    def finish_match(
        *,
        match_id,
        reason,
    ):
        """
        Finish the currently active game round.
    
        IMPORTANT:
        This method does NOT perform financial
        settlement and does NOT mark the match
        COMPLETED.
    
        Public H2H:
            HeadToHeadCompletionService completes
            the financial lifecycle.
    
        Season:
            HeadToHeadSeasonSettlement completes
            the fixture lifecycle.
        """

        match = (
            HeadToHeadMatch.objects
            .select_for_update()
            .get(id=match_id)
        )
    
        if match.status != (
            HeadToHeadMatch.STATUS_LIVE
        ):
            return match
    
        round_obj = (
            HeadToHeadRound.objects
            .select_for_update()
            .filter(
                match=match,
                status=HeadToHeadRound.STATUS_ACTIVE,
            )
            .order_by("-round_number")
            .first()
        )
    
        if round_obj:
            game_engine = (
                HeadToHeadEngine.get_game_engine(
                    round_obj.round_type
                )
            )
    
            game_engine.finish(
                round_obj,
                reason=reason,
            )
    
            round_obj.status = (
                HeadToHeadRound.STATUS_COMPLETED
            )
    
            round_obj.completed_at = timezone.now()
    
            round_obj.save(
                update_fields=[
                    "state",
                    "status",
                    "completed_at",
                    "updated_at",
                ]
            )
    
        return match