from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta
from challenges.services.utils import serialize_decimal

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db import transaction, models
from rest_framework.views import APIView

from challenges.models import (
    Challenge,
    HeadToHeadMatch,
    HeadToHeadRound,
)

from challenges.serializers import (
    HeadToHeadMatchSerializer,
    HeadToHeadRoundSerializer,
    SubmitHeadToHeadActionSerializer,
)

from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)

from challenges.services.head_to_head.matchmaking import (
    HeadToHeadMatchmaking,
)

from challenges.services.head_to_head.presence import (
    HeadToHeadPresence,
)

from challenges.services.head_to_head.solo import (
    SoloHeadToHeadService,
)


class HeadToHeadRoomListView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request):
        game_type = request.query_params.get(
            "game_type",
            "",
        ).strip().lower()

        if not game_type:
            return Response(
                {
                    "detail": "game_type is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            SoloHeadToHeadService.validate_game_type(
                game_type
            )
        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        rooms = (
            HeadToHeadMatch.objects
            .filter(
                challenge__challenge_type=(
                    Challenge.TYPE_HEAD_TO_HEAD
                ),
                challenge__content_config__game_type=(
                    game_type
                ),
                challenge__status__in=[
                    Challenge.STATUS_UPCOMING,
                    Challenge.STATUS_LIVE,
                ],
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
            )
            .select_related(
                "challenge",
                "player_one",
            )
            .order_by("created_at")
        )

        return Response(
            {
                "game_type": game_type,
                "rooms": HeadToHeadMatchSerializer(
                    rooms,
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class CreateHeadToHeadView(APIView):
    permission_classes = [IsAuthenticated]

    WAITING_ROOM_DURATION = timedelta(minutes=10)

    ALLOWED_DURATIONS = {
        180,
        300,
    }

    @transaction.atomic
    def post(self, request):
        game_type = request.data.get("game_type")

        if not isinstance(game_type, str):
            return Response(
                {
                    "detail": (
                        "game_type is required and must be a string."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        game_type = game_type.strip().lower()

        try:
            SoloHeadToHeadService.validate_game_type(
                game_type
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        difficulty = request.data.get(
            "difficulty",
            "medium",
        )

        if not isinstance(difficulty, str):
            return Response(
                {
                    "detail": "difficulty must be a string."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        difficulty = difficulty.strip().lower()

        try:
            SoloHeadToHeadService.validate_difficulty(
                difficulty
            )
        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
  
        entry_fee_value = request.data.get("entry_fee")

        if entry_fee_value is None:
            return Response(
                {"detail": "entry_fee is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            entry_fee = Decimal(str(entry_fee_value))
        except (InvalidOperation, ValueError, TypeError):
            return Response(
                {
                    "detail": (
                        "entry_fee must be a valid number."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not entry_fee.is_finite() or entry_fee <= 0:
            return Response(
                {
                    "detail": (
                        "entry_fee must be a valid positive number."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        duration_value = request.data.get(
            "duration_seconds"
        )

        if duration_value is None:
            return Response(
                {
                    "detail": (
                        "duration_seconds is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            duration_seconds = int(duration_value)
        except (TypeError, ValueError, OverflowError):
            return Response(
                {
                    "detail": (
                        "duration_seconds must be an integer."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if str(duration_value).strip() != str(
            duration_seconds
        ):
            return Response(
                {
                    "detail": (
                        "duration_seconds must be a whole number."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if duration_seconds not in self.ALLOWED_DURATIONS:
            return Response(
                {
                    "detail": (
                        "Duration must be 3 or 5 minutes."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        scheduled_at = timezone.now()

        expires_at = (
            scheduled_at
            + self.WAITING_ROOM_DURATION
        )

        challenge = SoloHeadToHeadService.create_challenge(
            game_type=game_type,
            ends_at=expires_at,
            difficulty=difficulty,
        )

        try:
            _, _, match = (
                SoloHeadToHeadService.create_waiting_room(
                    user=request.user,
                    challenge=challenge,
                    entry_fee=entry_fee,
                    scheduled_at=scheduled_at,
                    expires_at=expires_at,
                    duration_seconds=duration_seconds,
                )
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            HeadToHeadMatchSerializer(match).data,
            status=status.HTTP_201_CREATED,
        )


class JoinHeadToHeadView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    @transaction.atomic
    def post(self, request, challenge_id):
        challenge = get_object_or_404(
            Challenge.objects.select_for_update(),
            id=challenge_id,
            challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
        )

        match = (
            HeadToHeadMatch.objects
            .filter(
                challenge=challenge,
                status=HeadToHeadMatch.STATUS_WAITING,
                player_two__isnull=True,
            )
            .order_by("created_at")
            .first()
        )

        if not match:
            return Response(
                {
                    "detail": (
                        "No opponent is currently "
                        "waiting for this challenge."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            match = HeadToHeadMatchmaking.join_room(
                match_id=match.id,
                player_two=request.user,
            )

            # Starting should happen inside the
            # matchmaking service after both players
            # have successfully joined.

        except HeadToHeadMatch.DoesNotExist:
            return Response(
                {
                    "detail": "Head-to-head match not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Reload so the response reflects the current
        # status and newly created round.
        match.refresh_from_db()

        return Response(
            HeadToHeadMatchSerializer(match).data,
            status=status.HTTP_200_OK,
        )


class StartHeadToHeadView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(self, request, match_id):
        match = get_object_or_404(
            HeadToHeadMatch,
            id=match_id,
        )

        if request.user.id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            return Response(
                {
                    "detail": "You are not a participant."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            match = (
                SoloHeadToHeadService.start_match(
                    match_id=match.id,
                )
            )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            HeadToHeadMatchSerializer(
                match
            ).data,
            status=status.HTTP_200_OK,
        )

class HeadToHeadChallengeDetailView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request, challenge_id):
        challenge = get_object_or_404(
            Challenge,
            id=challenge_id,
            challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
        )

        game_type = (
            challenge.content_config or {}
        ).get("game_type")

        return Response(
            {
                "id": challenge.id,
                "title": challenge.title,
                "slug": challenge.slug,
                "description": challenge.description,
                "challenge_type": challenge.challenge_type,
                "game_type": game_type,
                "difficulty": challenge.difficulty,
                "status": challenge.status,
                "entry_fee": serialize_decimal(challenge.entry_fee),
                "prize_pool": serialize_decimal(challenge.prize_pool),
                "max_participants": challenge.max_participants,
                "min_participants": challenge.min_participants,
                "starts_at": challenge.starts_at,
                "ends_at": challenge.ends_at,
                "duration_seconds": challenge.duration_seconds,
            }
        )

class HeadToHeadMatchDetailView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def get(self, request, match_id):
        match = get_object_or_404(
            HeadToHeadMatch.objects.select_related(
                "player_one",
                "player_two",
                "winner",
                "challenge",
                "season",
            ),
            id=match_id,
        )

        if request.user.id not in (
            match.player_one_id,
            match.player_two_id,
        ):
            return Response(
                {
                    "detail": "You are not a participant."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        rounds = (
            match.rounds
            .all()
            .order_by("round_number")
        )

        return Response(
            {
                "match": HeadToHeadMatchSerializer(
                    match,
                ).data,

                "rounds": HeadToHeadRoundSerializer(
                    rounds,
                    many=True,
                    context={
                        "request": request,
                    },
                ).data,
            }
        )


class SubmitHeadToHeadActionView(APIView):
    permission_classes = [
        IsAuthenticated,
    ]

    def post(
        self,
        request,
        match_id,
        round_id,
    ):
        serializer = SubmitHeadToHeadActionSerializer(
            data={
                **request.data,
                "round_id": round_id,
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:
            result = (
                HeadToHeadEngine.submit_action(
                    user=request.user,
                    match_id=match_id,
                    round_id=round_id,
                    action=serializer.validated_data[
                        "action"
                    ],
                    value=serializer.validated_data.get(
                        "value",
                        {},
                    ),
                    request_id=serializer.validated_data[
                        "request_id"
                    ],
                )
            )
  
            completion_required = False
            timed_out = False
            completion_reason = "rounds_completed"
            
            if isinstance(result, dict):
            
                # Overall match duration expired.
                if result.get("status") == "match_expired":
                    completion_required = True
                    timed_out = True
                    completion_reason = result.get(
                        "reason",
                        "duration_elapsed",
                    )
            
                # A round timed out and it was the final round.
                elif (
                    result.get("status") == "expired"
                    and result.get("match_rounds_finished")
                ):
                    completion_required = True
            
                # Handle any other final-round transition.
                elif result.get("match_rounds_finished"):
                    completion_required = True
            
            # A successful final submission returns an action record.
            elif hasattr(result, "result"):
            
                action_result = result.result or {}
            
                if action_result.get("match_rounds_finished"):
                    completion_required = True
            
            
            if completion_required:
            
                from challenges.services.head_to_head.completion import (
                    HeadToHeadCompletionService,
                )
            
                try:
                    HeadToHeadCompletionService.complete_public_match(
                        match_id=match_id,
                        reason=completion_reason,
                        timed_out=timed_out,
                    )
            
                except ValueError as exc:
                    return Response(
                        {
                            "detail": str(exc),
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            
            
            # An overall timeout has no action record to return.
            if (
                isinstance(result, dict)
                and result.get("status") == "match_expired"
            ):
                return Response(
                    {
                        "detail": "This head-to-head match has ended."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        except ValueError as exc:
            return Response(
                {
                    "detail": str(exc),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if hasattr(result, "id"):
            return Response(
                {
                    "action": {
                        "id": result.id,
                        "match_id": result.match_id,
                        "round_id": result.round_id,
                        "action": result.action,
                        "action_key": result.action_key,
                        "points_awarded": (
                            result.points_awarded
                        ),
                        "timestamp": result.timestamp,
                    }
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            result,
            status=status.HTTP_200_OK,
        )


class HeadToHeadHeartbeatView(APIView):

    def post(self, request, *args, **kwargs):
        user = request.user

        if not user or not user.is_authenticated:
            return Response(
                {"detail": "Authentication required."},
                status=401,
            )

        HeadToHeadPresence.heartbeat(user.id)

        match = (
            HeadToHeadMatch.objects
            .filter(
                status=HeadToHeadMatch.STATUS_LIVE,
            )
            .filter(
                models.Q(player_one=user)
                | models.Q(player_two=user)
            )
            .select_related(
                "player_one",
                "player_two",
                "winner",
            )
            .order_by("-updated_at")
            .first()
        )

        if match is None:
            return Response({
                "online": True,
                "match": None,
            })

        # -------------------------------------------------
        # TIMEOUT PROCESSING
        # -------------------------------------------------
        
        overall_expired = (
            HeadToHeadEngine.is_gameplay_expired(
                match=match,
            )
        )
        
        expiration_result = None
        
        round_obj = (
            HeadToHeadRound.objects
            .filter(
                match=match,
                status=HeadToHeadRound.STATUS_ACTIVE,
            )
            .order_by("-round_number")
            .first()
        )
        
        if round_obj is not None:
        
            round_expired = (
                round_obj.ends_at is not None
                and timezone.now() >= round_obj.ends_at
            )
        
            if overall_expired or round_expired:
        
                expiration_result = (
                    HeadToHeadEngine.expire_active_round(
                        round_id=round_obj.id,
                    )
                )
        
                match.refresh_from_db()
        
        
        # -------------------------------------------------
        # PUBLIC MATCH COMPLETION
        # -------------------------------------------------
        
        if not match.season_id:
        
            transition = (
                expiration_result.get("transition", {})
                if expiration_result
                else {}
            )
        
            rounds_finished = (
                transition.get(
                    "match_rounds_finished",
                    False,
                )
            )
        
            should_settle = (
                overall_expired
                or rounds_finished
            )
        
            if should_settle:
        
                completed_rounds = (
                    HeadToHeadRound.objects
                    .filter(
                        match=match,
                        status=HeadToHeadRound.STATUS_COMPLETED,
                    )
                    .count()
                )
        
                timed_out = (
                    completed_rounds < match.total_rounds
                )
        
                from challenges.services.head_to_head.completion import (
                    HeadToHeadCompletionService,
                )
        
                HeadToHeadCompletionService.complete_public_match(
                    match_id=match.id,
                    reason=(
                        "duration_elapsed"
                        if timed_out
                        else "rounds_completed"
                    ),
                    timed_out=timed_out,
                )
        
                match.refresh_from_db()

        # Refresh the current active round after processing
        # expiration. It may now be the next round.
        current_round = (
            HeadToHeadRound.objects
            .filter(
                match=match,
                status=HeadToHeadRound.STATUS_ACTIVE,
            )
            .order_by("-round_number")
            .first()
        )
  
        round_data = (
            HeadToHeadRoundSerializer(
                current_round,
                context={
                    "request": request,
                },
            ).data
            if current_round is not None
            else None
        )

        opponent = (
            match.player_two
            if match.player_one_id == user.id
            else match.player_one
        )

        opponent_online = (
            HeadToHeadPresence.is_online(
                opponent.id
            )
        )

        round_progress = None
        my_progress = None
        opponent_progress = None
        waiting_for_opponent = False

        if current_round is not None:
            round_progress = (
                HeadToHeadEngine.get_round_progress(
                    round_obj=current_round,
                )
            )

            player_progress = round_progress.get(
                "players",
                {},
            )

            my_progress = player_progress.get(
                str(user.id),
                {},
            )

            opponent_progress = player_progress.get(
                str(opponent.id),
                {},
            )

            waiting_for_opponent = bool(
                my_progress.get("waiting", False)
            )

        return Response({
            "online": True,
            "match": {
                "id": match.id,
                "status": match.status,
                "mode": match.mode,
                "winner": match.winner_id,
                "player_one": match.player_one_id,
                "player_two": match.player_two_id,
                "player_one_score": str(match.player_one_score),
                "player_two_score": str(match.player_two_score),
                "completed_at": match.completed_at,
                "settled_at": match.settled_at,
                "current_round": (
                    current_round.round_number
                    if current_round is not None
                    else match.current_round
                ),
                "round": round_data,

                "round_progress": round_progress,

                "my_progress": my_progress,
                "opponent_progress": opponent_progress,

                "waiting_for_opponent": (
                    waiting_for_opponent
                ),

                "opponent": {
                    "id": opponent.id,
                    "username": opponent.username,
                    "online": opponent_online,
                },
            },
        })