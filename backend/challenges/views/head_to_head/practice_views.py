from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from challenges.models import (
    HeadToHeadMatch,
    HeadToHeadRound,
)

from users.utils import get_user_avatar

from challenges.services.head_to_head.engine import (
    HeadToHeadEngine,
)

from challenges.services.head_to_head.practice_bot import (
    PracticeBotService,
)


PRACTICE_METADATA_KEY = "practice_mode"

ALLOWED_GAMES = {
    HeadToHeadRound.TYPE_SIGNAL,
    HeadToHeadRound.TYPE_MEMORY,
    HeadToHeadRound.TYPE_SHIFT,
}

ALLOWED_DIFFICULTIES = {
    "easy",
    "medium",
    "hard",
}

ALLOWED_DURATIONS = {
    180,
    300,
}


def is_practice_match(match):
    return (
        (match.metadata or {}).get(PRACTICE_METADATA_KEY)
        is True
    )


def get_current_round(match):
    return match.rounds.filter(
        round_number=match.current_round
    ).first()


def get_practice_game_state(round_obj, user):
    """
    Return only the requesting player's permitted game view.

    Include the round winner's username when available.
    Never return the complete round state.
    """

    from challenges.services.head_to_head.engine import (
        GAME_ENGINES,
    )

    game_engine = GAME_ENGINES.get(round_obj.round_type)

    if game_engine is None:
        raise ValueError("Unsupported practice game.")

    if round_obj.round_type == HeadToHeadRound.TYPE_SIGNAL:
        game_state = game_engine.get_player_view(
            round_obj=round_obj,
            user_id=user.id,
        )
    else:
        game_state = game_engine.get_public_state(
            round_obj=round_obj,
            user=user,
        )

    if not isinstance(game_state, dict):
        game_state = {}

    game_state["winner_id"] = round_obj.winner_id
    game_state["winner_username"] = (
        round_obj.winner.username
        if round_obj.winner_id
        else None
    )

    return game_state


def serialize_practice_match(match, user):
    current_round = get_current_round(match)

    game_state = None

    if current_round:
        game_state = get_practice_game_state(
            current_round,
            user,
        )

    return {
        "id": match.id,
        "challenge_id": match.challenge_id,
        "game_type": (
            match.metadata or {}
        ).get("game_type"),
        "difficulty": (
            match.metadata or {}
        ).get("difficulty"),
        "duration_seconds": match.duration_seconds,
        "status": match.status,
        "current_round": match.current_round,
        "total_rounds": match.total_rounds,
        "player_one": {
            "id": match.player_one_id,
            "username": match.player_one.username,
            "full_name": (
                match.player_one.full_name
                or match.player_one.username
            ),
            "avatar_url": get_user_avatar(match.player_one),
        },
        "opponent": {
            "id": match.player_two_id,
            "username": match.player_two.username,
            "full_name": (
                match.player_two.full_name
                or match.player_two.username
            ),
            "avatar_url": get_user_avatar(match.player_two),
        },
        "player_one_score": str(match.player_one_score),
        "player_two_score": str(match.player_two_score),
        "winner_id": match.winner_id,
        "practice_result": (
            (match.metadata or {}).get("practice_result")
        ),
        "is_practice": True,
        "started_at": match.started_at,
        "expires_at": match.expires_at,
        "completed_at": match.completed_at,
        "round": (
            {
                "id": current_round.id,
                "round_number": current_round.round_number,
                "round_type": current_round.round_type,
                "status": current_round.status,
                "started_at": current_round.started_at,
                "ends_at": current_round.ends_at,
                "game_state": game_state,
            }
            if current_round
            else None
        ),
    }


class CreatePracticeMatchView(APIView):
    """
    Create a one-on-one practice match against the Tribe bot.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        game_type = request.data.get("game_type")
        difficulty = request.data.get(
            "difficulty",
            "easy",
        )
        duration_seconds = request.data.get(
            "duration_seconds",
            180,
        )

        if game_type not in ALLOWED_GAMES:
            return Response(
                {
                    "detail": "Unsupported practice game.",
                    "allowed_games": sorted(ALLOWED_GAMES),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if difficulty not in ALLOWED_DIFFICULTIES:
            return Response(
                {
                    "detail": "Invalid difficulty.",
                    "allowed_difficulties": sorted(
                        ALLOWED_DIFFICULTIES
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            duration_seconds = int(duration_seconds)
        except (TypeError, ValueError):
            return Response(
                {
                    "detail": "Invalid game duration.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if duration_seconds not in ALLOWED_DURATIONS:
            return Response(
                {
                    "detail": "Duration must be 180 or 300 seconds.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            match = PracticeBotService.create_match(
                user=request.user,
                game_type=game_type,
                difficulty=difficulty,
                duration_seconds=duration_seconds,
            )

            return Response(
                {
                    "detail": "Practice match created.",
                    "match": serialize_practice_match(
                        match,
                        request.user,
                    ),
                },
                status=status.HTTP_201_CREATED,
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )


class PracticeMatchDetailView(APIView):
    """
    Retrieve a user's practice match.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, match_id):
        match = (
            HeadToHeadMatch.objects
            .select_related(
                "player_one",
                "player_two",
                "challenge",
            )
            .filter(
                id=match_id,
                metadata__practice_mode=True,
            )
            .first()
        )

        if match is None:
            return Response(
                {"detail": "Practice match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if request.user.id != match.player_one_id:
            return Response(
                {"detail": "You cannot access this practice match."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            {
                "match": serialize_practice_match(
                    match,
                    request.user,
                ),
            },
            status=status.HTTP_200_OK,
        )


class SubmitPracticeActionView(APIView):
    """
    Submit an action in a practice match.

    This endpoint deliberately does not call public match
    completion or financial settlement services.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, match_id, round_id):
        match = (
            HeadToHeadMatch.objects
            .filter(
                id=match_id,
                metadata__practice_mode=True,
            )
            .first()
        )

        if match is None:
            return Response(
                {"detail": "Practice match not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if request.user.id != match.player_one_id:
            return Response(
                {"detail": "You cannot play this practice match."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if match.status != HeadToHeadMatch.STATUS_LIVE:
            return Response(
                {"detail": "This practice match is not active."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        round_obj = HeadToHeadRound.objects.filter(
            id=round_id,
            match=match,
        ).first()

        if round_obj is None:
            return Response(
                {"detail": "Practice round not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if round_obj.round_number != match.current_round:
            return Response(
                {"detail": "This is not the current round."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        action = request.data.get("action")
        value = request.data.get("value", {})
        request_id = request.data.get("request_id")

        if not isinstance(action, str) or not action:
            return Response(
                {"detail": "A valid action is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not isinstance(value, dict):
            return Response(
                {"detail": "Action value must be an object."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            not isinstance(request_id, str)
            or not request_id
            or len(request_id) > 64
        ):
            return Response(
                {"detail": "A valid request_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # 1. Submit the human player's action.
            result = HeadToHeadEngine.submit_action(
                user=request.user,
                match_id=match.id,
                round_id=round_obj.id,
                action=action,
                value=value,
                request_id=request_id,
            )

            # 2. Let the bot respond through the same game engine.
            bot_result = (
                PracticeBotService.submit_bot_action(
                    match_id=match.id,
                    round_id=round_obj.id,
                )
            )

            # 3. Complete the practice match if all rounds
            # have finished. This does not perform settlement
            # or update competitive statistics.
            PracticeBotService.complete_if_finished(
                match_id=match.id,
            )

            # 4. Prepare the human action's safe result.
            if hasattr(result, "pk"):
                result_payload = {
                    "id": result.pk,
                }

                action_result = result.result or {}

            elif isinstance(result, dict):
                result_payload = {}

                action_result = result

            else:
                result_payload = {}
                action_result = {}

            if isinstance(action_result, dict):
                result_payload.update(action_result)

            # 5. Reload the match after bot submission
            # and possible practice completion.
            match.refresh_from_db()

            return Response(
                {
                    "detail": "Practice action processed.",
                    "result": result_payload,
                    "bot": {
                        "submitted": bot_result.get("submitted", False),
                        "reason": bot_result.get("reason"),
                        "result": bot_result.get("result"),
                    },
                    "match": serialize_practice_match(
                        match,
                        request.user,
                    ),
                },
                status=status.HTTP_200_OK,
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )