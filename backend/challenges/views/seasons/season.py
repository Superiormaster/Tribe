from django.db.models import Q
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import NotFound

from challenges.models import (
    HeadToHeadSeason,
    HeadToHeadSeasonPlayer,
)
from challenges.services.HeadToHeadSeason.service import (
    HeadToHeadSeasonService,
)


def can_view_season(*, season, user):
    """
    Public visibility:
    - Draft seasons that have not ended.
    - Open seasons that have not ended.

    Private visibility:
    - Live seasons.
    - Completed seasons.
    - Cancelled seasons.
    - Any season whose end time has passed.

    Members can always view their seasons.
    """

    is_member = HeadToHeadSeasonPlayer.objects.filter(
        season=season,
        user=user,
    ).exists()

    if is_member:
        return True

    is_public = (
        season.status in (
            HeadToHeadSeason.STATUS_DRAFT,
            HeadToHeadSeason.STATUS_OPEN,
        )
        and season.ends_at > timezone.now()
    )

    return is_public


class HeadToHeadSeasonListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = timezone.now()
    
        member_season_ids = (
            HeadToHeadSeasonPlayer.objects
            .filter(user=request.user)
            .exclude(
                season__status__in=[
                    HeadToHeadSeason.STATUS_COMPLETED,
                    HeadToHeadSeason.STATUS_CANCELLED,
                ]
            )
            .values("season_id")
        )
    
        seasons = (
            HeadToHeadSeason.objects
            .filter(
                ~Q(status=HeadToHeadSeason.STATUS_COMPLETED)
            )
            .filter(
                Q(
                    status__in=[
                        HeadToHeadSeason.STATUS_DRAFT,
                        HeadToHeadSeason.STATUS_OPEN,
                    ],
                    ends_at__gt=now,
                )
                |
                Q(id__in=member_season_ids)
            )
            .order_by("-created_at")
            .distinct()
        )
    
        data = [
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "entry_fee": str(season.entry_fee),
                "difficulty": (
                    season.challenge.difficulty
                    if season.challenge_id
                    else "medium"
                ),
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "duration_seconds": season.duration_seconds,
                "fixture_timezone": season.fixture_timezone,
                "allow_direct_challenges": season.allow_direct_challenges,
                "one_match_per_opponent": season.one_match_per_opponent,
                "created_by": season.created_by_id,
                "created_at": season.created_at,
            }
            for season in seasons
        ]
    
        return Response(data)

    def post(self, request):
        service = HeadToHeadSeasonService()

        season = service.create_season(
            created_by=request.user,
            **request.data,
        )

        return Response(
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "entry_fee": str(season.entry_fee),
                "difficulty": season.challenge.difficulty,
                "duration_seconds": season.duration_seconds,
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "fixture_timezone": season.fixture_timezone,
            },
            status=status.HTTP_201_CREATED,
        )


class HeadToHeadSeasonDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, season_id):
        service = HeadToHeadSeasonService()

        season = service.get_season(season_id)

        if not can_view_season(
            season=season,
            user=request.user,
        ):
            raise NotFound("Season not found.")

        metadata = season.metadata or {}

        completion = metadata.get("completion", {})
        
        timeout_notice = None
        
        if completion.get("reason") == "season_timeout":
            timeout_notice = {
                "type": "season_timeout",
                "title": "Season ended",
                "message": completion.get(
                    "notice",
                    (
                        "This season ended because its scheduled "
                        "end time passed. Only season points were "
                        "finalized. No TRBC rewards will be distributed."
                    ),
                ),
                "played_matches": completion.get(
                    "played_matches",
                    False,
                ),
                "points_finalized": completion.get(
                    "points_finalized",
                    False,
                ),
                "reward_eligible": False,
                "rewards_paid": False,
            }

        return Response(
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "duration_seconds": season.duration_seconds,
                "metadata": season.metadata or {},
                "registration_locked": (
                    season.metadata or {}
                ).get("registration_locked", False),
                "locked_player_count": (
                    season.metadata or {}
                ).get("locked_player_count", 0),
                "entry_fee": str(season.entry_fee),
                "initial_reward_pool": str(season.reward_pool),
                "reward_pool": str(
                    season.challenge.prize_pool
                    if season.challenge_id
                    else season.reward_pool
                ),
                "difficulty": (
                    season.challenge.difficulty
                    if season.challenge_id
                    else "medium"
                ),
                "matches_per_day": season.matches_per_day,
                "completed_at": completion.get("completed_at"),

                "completion": completion,
                
                "timeout_notice": timeout_notice,
                
                "reward_eligible": completion.get(
                    "reward_eligible",
                    True,
                ),
                
                "rewards_paid": completion.get(
                    "rewards_paid",
                    False,
                ),
                "fixture_timezone": season.fixture_timezone,
                "allow_direct_challenges": season.allow_direct_challenges,
                "one_match_per_opponent": season.one_match_per_opponent,
                "created_by": season.created_by_id,
                "created_at": season.created_at,
            }
        )

class HeadToHeadSeasonHistoryListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        seasons = (
            HeadToHeadSeason.objects
            .filter(
                status__in=[
                    HeadToHeadSeason.STATUS_COMPLETED,
                    HeadToHeadSeason.STATUS_CANCELLED,
                ],
                players__user=request.user,
            )
            .order_by("-ends_at")
            .distinct()
        )

        data = [
            {
                "id": season.id,
                "title": season.title,
                "description": season.description,
                "status": season.status,
                "format": season.format,
                "game_types": season.game_types,
                "min_players": season.min_players,
                "max_players": season.max_players,
                "starts_at": season.starts_at,
                "ends_at": season.ends_at,
                "entry_fee": str(season.entry_fee),
                "reward_pool": str(season.reward_pool),
                "matches_per_day": season.matches_per_day,
                "duration_seconds": season.duration_seconds,
                "fixture_timezone": season.fixture_timezone,
                "allow_direct_challenges": season.allow_direct_challenges,
                "one_match_per_opponent": season.one_match_per_opponent,
                "created_by": season.created_by_id,
                "created_at": season.created_at,
            }
            for season in seasons
        ]

        return Response(data)