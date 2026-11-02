from django.db.models import Count, Q
from django.utils import timezone

from rest_framework import generics
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated

from challenges.models import (
    Challenge,
    ChallengeEntry,
    HeadToHeadMatch,
    HeadToHeadSeason,
)

from challenges.serializers import (
    ChallengeListSerializer,
    ChallengeDetailSerializer,
    ChallengeCreateSerializer,
)


class ChallengeListView(generics.ListAPIView):
    """
    Public list of challenges.

    Visibility rules:

    - Football/quiz challenges:
      only the creator can see them.

    - Instant H2H:
      public while waiting for an opponent.
      Once joined, visible only to the two players.

    - H2H Season challenges:
      public while the season is active.
    """

    permission_classes = [
        IsAuthenticatedOrReadOnly
    ]

    serializer_class = ChallengeListSerializer

    def get_queryset(self):
        queryset = (
            Challenge.objects
            .prefetch_related("prize_rules")
            .annotate(
                active_participants=Count(
                    "entries",
                    filter=Q(
                        entries__status=ChallengeEntry.STATUS_ACTIVE
                    ),
                    distinct=True,
                )
            )
            .filter(
                status__in=[
                    Challenge.STATUS_UPCOMING,
                    Challenge.STATUS_LIVE,
                ]
            )
        )

        user = self.request.user

        # -------------------------------------------------
        # PUBLIC / PRIVATE VISIBILITY
        # -------------------------------------------------

        if not user.is_authenticated:
            queryset = queryset.filter(
                challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
            )
        else:
            queryset = queryset.filter(
                Q(
                    # User-created quiz/football/etc.
                    challenge_type__in=[
                        Challenge.TYPE_FOOTBALL,
                        Challenge.TYPE_TRIVIA,
                        Challenge.TYPE_NEWS,
                        Challenge.TYPE_ENTERTAINMENT,
                        Challenge.TYPE_TECH,
                        Challenge.TYPE_FINANCE,
                        Challenge.TYPE_GENERAL,
                    ],
                    created_by=user,
                )
                |
                Q(
                    # H2H season challenge.
                    challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
                    headtoheadseason__isnull=False,
                    headtoheadseason__status__in=[
                        HeadToHeadSeason.STATUS_OPEN,
                        HeadToHeadSeason.STATUS_LIVE,
                    ],
                )
                |
                Q(
                    # H2H where this user is one of the players.
                    challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
                    entries__user=user,
                    entries__status=ChallengeEntry.STATUS_ACTIVE,
                )
                |
                Q(
                    # Instant H2H waiting for opponent.
                    challenge_type=Challenge.TYPE_HEAD_TO_HEAD,
                    headtoheadseason__isnull=True,
                    head_to_head_matches__status=HeadToHeadMatch.STATUS_WAITING,
                    head_to_head_matches__player_two__isnull=True,
                )
            ).distinct()

        # -------------------------------------------------
        # FILTERS
        # -------------------------------------------------

        challenge_type = self.request.query_params.get(
            "type"
        )

        difficulty = self.request.query_params.get(
            "difficulty"
        )

        if challenge_type:
            queryset = queryset.filter(
                challenge_type=challenge_type
            )

        if difficulty:
            queryset = queryset.filter(
                difficulty=difficulty
            )

        return queryset.order_by(
            "starts_at"
        )


class ChallengeDetailView(
    generics.RetrieveAPIView
):
    permission_classes = [
        IsAuthenticatedOrReadOnly
    ]

    serializer_class = ChallengeDetailSerializer

    queryset = (
        Challenge.objects
        .prefetch_related(
            "prize_rules",
            "questions__options",
            "football_predictions",
        )
        .annotate(
            active_participants=Count(
                "entries",
                filter=Q(
                    entries__status=ChallengeEntry.STATUS_ACTIVE
                ),
                distinct=True,
            )
        )
    )

    lookup_field = "id"


class ChallengeCreateView(
    generics.CreateAPIView
):
    """
    Create a challenge.

    This should normally be restricted to admins
    or authorized challenge creators.
    """

    permission_classes = [
        IsAuthenticated
    ]

    serializer_class = ChallengeCreateSerializer

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user
        )