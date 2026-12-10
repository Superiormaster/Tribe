from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from django.core.exceptions import ValidationError
from django.shortcuts import get_object_or_404

from challenges.models import (
    HeadToHeadSeasonFixture,
)

from challenges.services.HeadToHeadSeason.matchmaking import (
    HeadToHeadSeasonMatchmaking,
)

from challenges.services.HeadToHeadSeason.scheduler import (
    HeadToHeadSeasonScheduler,
)

from challenges.services.head_to_head.presence import (
    HeadToHeadPresence,
)

from challenges.serializers import (
    HeadToHeadMatchSerializer,
)


# ============================================================
# FIXTURE SERIALIZATION
# ============================================================

def serialize_fixture(fixture, user=None):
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

    winner_username = (
        fixture.winner.username
        if fixture.winner_id
        else None
    )

    duration_seconds = (
        fixture.season.duration_seconds
        if fixture.season_id
        else 180
    )

    is_participant = False
    opponent = None

    if user and user.is_authenticated:
        if (
            player_one_user
            and player_one_user.id == user.id
        ):
            is_participant = True
            opponent = player_two_user

        elif (
            player_two_user
            and player_two_user.id == user.id
        ):
            is_participant = True
            opponent = player_one_user

    opponent_online = False

    if is_participant and opponent:
        opponent_online = (
            HeadToHeadPresence.is_online(
                opponent.id
            )
        )

    matchmaking = HeadToHeadSeasonMatchmaking()

    my_ready_status = False
    opponent_ready_status = False
    both_players_ready = False

    if is_participant and user:
        my_ready_status = matchmaking.is_player_ready(
            fixture=fixture,
            user_id=user.id,
        )

        if opponent:
            opponent_ready_status = (
                matchmaking.is_player_ready(
                    fixture=fixture,
                    user_id=opponent.id,
                )
            )

        both_players_ready = (
            matchmaking.both_players_ready(
                fixture=fixture,
            )
        )

    return {
        "id": fixture.id,

        "season": fixture.season_id,
        "season_id": fixture.season_id,

        "player_one": (
            player_one_user.id
            if player_one_user
            else None
        ),

        "player_two": (
            player_two_user.id
            if player_two_user
            else None
        ),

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

        "scheduled_at": fixture.scheduled_at,
        "expires_at": fixture.expires_at,

        "status": fixture.status,

        "player_one_points": fixture.player_one_points,
        "player_two_points": fixture.player_two_points,

        "winner_id": fixture.winner_id,
        "winner_username": winner_username,

        "completed_at": fixture.completed_at,

        "player_one_id": fixture.player_one_id,
        "player_two_id": fixture.player_two_id,

        # ----------------------------------------------------
        # MATCH DURATION
        # ----------------------------------------------------

        "duration_seconds": duration_seconds,

        "duration_minutes": (
            duration_seconds / 60
            if duration_seconds
            else 0
        ),

        # ----------------------------------------------------
        # PRESENCE
        # ----------------------------------------------------

        "opponent_online": opponent_online,

        # ----------------------------------------------------
        # READINESS
        # ----------------------------------------------------

        "my_ready_status": my_ready_status,

        "opponent_ready_status": (
            opponent_ready_status
        ),

        "both_players_ready": (
            both_players_ready
        ),
    }


# ============================================================
# ALL SEASON FIXTURES
# ============================================================

class HeadToHeadSeasonFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        fixtures = (
            HeadToHeadSeasonFixture.objects
            .filter(season_id=season_id)
            .select_related(
                "season",
                "player_one",
                "player_two",
                "match",
                "winner",
                "player_one__user",
                "player_two__user",
            )
            .order_by(
                "season_day",
                "fixture_number",
            )
        )

        return Response([
            serialize_fixture(
                fixture,
                user=request.user,
            )
            for fixture in fixtures
        ])


# ============================================================
# CURRENT SEASON FIXTURES
# ============================================================

class HeadToHeadSeasonCurrentFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonScheduler()

        fixtures = service.get_current_fixtures(
            season_id
        )

        return Response([
            serialize_fixture(
                fixture,
                user=request.user,
            )
            for fixture in fixtures
        ])


# ============================================================
# SEASON DAY FIXTURES
# ============================================================

class HeadToHeadSeasonDayFixturesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id, day):
        service = HeadToHeadSeasonScheduler()

        fixtures = service.get_day_fixtures(
            season_id=season_id,
            season_day=day,
        )

        return Response([
            serialize_fixture(
                fixture,
                user=request.user,
            )
            for fixture in fixtures
        ])


# ============================================================
# ENTER FIXTURE
# ============================================================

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


# ============================================================
# READY FOR FIXTURE
# ============================================================

class HeadToHeadSeasonFixtureReadyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, fixture_id):
        service = HeadToHeadSeasonMatchmaking()

        try:
            # -----------------------------------------------
            # REGISTER THIS PLAYER AS READY
            # -----------------------------------------------

            service.mark_player_ready(
                fixture_id=fixture_id,
                user=request.user,
            )

            # -----------------------------------------------
            # RELOAD FIXTURE
            # -----------------------------------------------

            fixture = get_object_or_404(
                HeadToHeadSeasonFixture.objects.select_related(
                    "season",
                    "player_one__user",
                    "player_two__user",
                    "match",
                    "winner",
                ),
                pk=fixture_id,
            )

            # -----------------------------------------------
            # CHECK BOTH PLAYERS
            # -----------------------------------------------

            both_ready = (
                service.both_players_ready(
                    fixture=fixture,
                )
            )

            match = fixture.match
            started = False

            # -----------------------------------------------
            # START ONLY WHEN BOTH PLAYERS ARE READY
            # -----------------------------------------------

            if both_ready:
                match = service.start_fixture_match(
                    fixture_id=fixture_id,
                    user=request.user,
                )

                started = (
                    match.status
                    == match.STATUS_LIVE
                )

            # -----------------------------------------------
            # RETURN UPDATED FIXTURE STATE
            # -----------------------------------------------

            fixture.refresh_from_db()

            if fixture.match_id:
                fixture = (
                    HeadToHeadSeasonFixture.objects
                    .select_related(
                        "season",
                        "player_one__user",
                        "player_two__user",
                        "match",
                        "winner",
                    )
                    .get(pk=fixture_id)
                )

                match = fixture.match

            return Response({
                "fixture_id": fixture.id,

                "ready": True,

                "my_ready_status": True,

                "opponent_ready_status": (
                    service.is_player_ready(
                        fixture=fixture,
                        user_id=(
                            fixture.player_two.user_id
                            if fixture.player_one.user_id
                            == request.user.id
                            else fixture.player_one.user_id
                        ),
                    )
                ),

                "both_players_ready": (
                    service.both_players_ready(
                        fixture=fixture,
                    )
                ),

                "started": started,

                "match": (
                    HeadToHeadMatchSerializer(
                        match
                    ).data
                    if match
                    else None
                ),

                "fixture": serialize_fixture(
                    fixture,
                    user=request.user,
                ),
            })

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


# ============================================================
# GET FIXTURE MATCH
# ============================================================

class HeadToHeadSeasonFixtureMatchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, fixture_id):
        fixture = get_object_or_404(
            HeadToHeadSeasonFixture.objects.select_related(
                "season",
                "player_one__user",
                "player_two__user",
                "match",
            ),
            pk=fixture_id,
        )

        service = HeadToHeadSeasonMatchmaking()

        if not service.is_participant(
            fixture=fixture,
            user_id=request.user.id,
        ):
            return Response(
                {
                    "detail": (
                        "You are not a participant "
                        "in this fixture."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        match = fixture.match

        if not match:
            return Response(
                {
                    "detail": (
                        "No match has been created "
                        "for this fixture yet."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            HeadToHeadMatchSerializer(match).data,
            status=status.HTTP_200_OK,
        )


# ============================================================
# EXPLICIT FIXTURE START ENDPOINT
# ============================================================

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


# ============================================================
# FIXTURE DETAIL
# ============================================================

class HeadToHeadSeasonFixtureDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, fixture_id):
        fixture = get_object_or_404(
            HeadToHeadSeasonFixture.objects.select_related(
                "season",
                "player_one",
                "player_two",
                "match",
                "winner",
                "player_one__user",
                "player_two__user",
            ),
            pk=fixture_id,
        )

        service = HeadToHeadSeasonMatchmaking()

        # -----------------------------------------------
        # SECURITY: ONLY FIXTURE PARTICIPANTS
        # -----------------------------------------------

        if not service.is_participant(
            fixture=fixture,
            user_id=request.user.id,
        ):
            return Response(
                {
                    "detail": (
                        "You are not a participant "
                        "in this fixture."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            serialize_fixture(
                fixture,
                user=request.user,
            ),
            status=status.HTTP_200_OK,
        )