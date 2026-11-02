from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.core.exceptions import ValidationError

from challenges.models import HeadToHeadSeasonFixture
from challenges.services.HeadToHeadSeason.matchmaking import (
    HeadToHeadSeasonMatchmaking,
)
from challenges.services.HeadToHeadSeason.scheduler import (
    HeadToHeadSeasonScheduler,
)
from challenges.serializers import HeadToHeadMatchSerializer


def serialize_fixture(fixture):
    player_one_user = (
        fixture.player_one.user
        if fixture.player_one_id
        else None
    )

    player_two_user = (
        fixture.player_two.user
        if fixture.player_two_id
        else None
    )

    return {
        "id": fixture.id,
        "season": fixture.season_id,
        "season_id": fixture.season_id,

        # Player IDs used by the frontend
        "player_one": player_one_user.id if player_one_user else None,
        "player_two": player_two_user.id if player_two_user else None,

        # Player usernames
        "player_one_username": (
            player_one_user.username
            if player_one_user
            else "Unknown player"
        ),
        "player_two_username": (
            player_two_user.username
            if player_two_user
            else "Unknown player"
        ),

        "match": fixture.match_id,
        "season_day": fixture.season_day,
        "fixture_number": fixture.fixture_number,
        "game_type": fixture.game_type,

        # Full ISO datetimes, including timezone information
        "scheduled_at": fixture.scheduled_at,
        "expires_at": fixture.expires_at,

        "status": fixture.status,
        "player_one_points": fixture.player_one_points,
        "player_two_points": fixture.player_two_points,
        "winner_id": fixture.winner_id,
        "completed_at": fixture.completed_at,

        "player_one_id": fixture.player_one_id,
        "player_two_id": fixture.player_two_id,
    }


class HeadToHeadSeasonFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        fixtures = (
            HeadToHeadSeasonFixture.objects
            .filter(season_id=season_id)
            .select_related(
                "player_one",
                "player_two",
                "match",
                "winner",
                "player_one__user",
                "player_two__user",
            )
            .order_by("season_day", "fixture_number")
        )

        return Response(
            [serialize_fixture(fixture) for fixture in fixtures]
        )


class HeadToHeadSeasonCurrentFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonScheduler()

        fixtures = service.get_current_fixtures(season_id)

        return Response(
            [serialize_fixture(fixture) for fixture in fixtures]
        )


class HeadToHeadSeasonDayFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id, day):
        service = HeadToHeadSeasonScheduler()

        fixtures = service.get_day_fixtures(
            season_id=season_id,
            season_day=day,
        )

        return Response(
            [serialize_fixture(fixture) for fixture in fixtures]
        )


class HeadToHeadSeasonFixtureEnterView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, fixture_id):
        service = HeadToHeadSeasonMatchmaking()

        try:
            match = service.enter_fixture(
                fixture_id=fixture_id,
                user=request.user,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            HeadToHeadMatchSerializer(match).data,
            status=status.HTTP_200_OK,
        )


class HeadToHeadSeasonFixtureReadyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, fixture_id):
        service = HeadToHeadSeasonMatchmaking()

        service.mark_player_ready(
            fixture_id=fixture_id,
            user=request.user,
        )

        return Response(
            {
                "fixture_id": fixture_id,
                "ready": True,
            }
        )


class HeadToHeadSeasonFixtureMatchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, fixture_id):
        service = HeadToHeadSeasonMatchmaking()

        match = service.get_fixture_match(
            fixture_id=fixture_id,
        )

        if not match:
            return Response(
                {
                    "detail": "No match has been created for this fixture yet."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not service.is_participant(
            match=match,
            user=request.user,
        ):
            return Response(
                {
                    "detail": "You are not a participant in this match."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            HeadToHeadMatchSerializer(match).data
        )

class HeadToHeadSeasonFixtureStartMatchView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, fixture_id):
        service = HeadToHeadSeasonMatchmaking()

        try:
            match = service.start_fixture_match(
                fixture_id=fixture_id,
                user=request.user,
            )
        except HeadToHeadSeasonFixture.DoesNotExist:
            return Response(
                {"detail": "Fixture not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        except ValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            HeadToHeadMatchSerializer(match).data,
            status=status.HTTP_200_OK,
        )