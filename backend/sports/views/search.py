from django.db.models import Q
from django.core.paginator import Paginator

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from sports.models import (
    Team,
    Competition,
    Match,
    Player,
    SportsNews,
)

from sports.serializers.search import (
    SearchTeamSerializer,
    SearchCompetitionSerializer,
    SearchMatchSerializer,
    SearchPlayerSerializer,
    SearchSportsNewsSerializer,
)


class SportsSearchView(APIView):
    """
    General sports search with pagination.

    GET /api/sports/search/?q=arsenal

    Parameters:
        q       Search query.
        type    all, teams, competitions, matches, players, news.
        page    Page number.
        limit   Results per category per page.

    Each category is paginated independently.
    """

    SEARCH_TYPES = {
        "all",
        "teams",
        "competitions",
        "matches",
        "players",
        "news",
    }

    DEFAULT_LIMIT = 8
    MAX_LIMIT = 20
    DEFAULT_PAGE = 1

    CATEGORIES = (
        "teams",
        "competitions",
        "matches",
        "players",
        "news",
    )

    def get(self, request):

        # --------------------------------------------------
        # PARAMETERS
        # --------------------------------------------------

        query = request.query_params.get(
            "q",
            ""
        ).strip()

        search_type = request.query_params.get(
            "type",
            "all"
        ).strip().lower()

        if search_type not in self.SEARCH_TYPES:
            return Response(
                {
                    "detail": "Invalid search type.",
                    "allowed_types": sorted(
                        self.SEARCH_TYPES
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            page_number = int(
                request.query_params.get(
                    "page",
                    self.DEFAULT_PAGE
                )
            )
        except (TypeError, ValueError):
            page_number = self.DEFAULT_PAGE

        page_number = max(1, page_number)

        try:
            limit = int(
                request.query_params.get(
                    "limit",
                    self.DEFAULT_LIMIT
                )
            )
        except (TypeError, ValueError):
            limit = self.DEFAULT_LIMIT

        limit = max(
            1,
            min(limit, self.MAX_LIMIT)
        )

        # --------------------------------------------------
        # EMPTY RESPONSE
        # --------------------------------------------------

        results = {
            category: []
            for category in self.CATEGORIES
        }

        counts = {
            category: 0
            for category in self.CATEGORIES
        }

        pagination = {
            category: {
                "count": 0,
                "page": page_number,
                "page_size": limit,
                "total_pages": 0,
                "has_next": False,
                "has_previous": False,
                "next_page": None,
                "previous_page": None,
            }
            for category in self.CATEGORIES
        }

        if not query:
            return Response({
                "query": "",
                "type": search_type,
                "total": 0,
                "page": page_number,
                "limit": limit,
                "counts": counts,
                "pagination": pagination,
                "results": results,
            })

        # --------------------------------------------------
        # PAGINATION HELPER
        # --------------------------------------------------

        def paginate_queryset(
            queryset,
            serializer_class,
            category,
        ):
            """
            Paginate one category and serialize
            only the requested page.
            """

            paginator = Paginator(
                queryset,
                limit
            )

            page_obj = paginator.get_page(
                page_number
            )

            counts[category] = paginator.count

            pagination[category] = {
                "count": paginator.count,
                "page": page_obj.number,
                "page_size": limit,
                "total_pages": paginator.num_pages,
                "has_next": page_obj.has_next(),
                "has_previous": page_obj.has_previous(),

                "next_page": (
                    page_obj.next_page_number()
                    if page_obj.has_next()
                    else None
                ),

                "previous_page": (
                    page_obj.previous_page_number()
                    if page_obj.has_previous()
                    else None
                ),
            }

            results[category] = serializer_class(
                page_obj.object_list,
                many=True
            ).data

        # --------------------------------------------------
        # TEAMS
        # --------------------------------------------------

        if search_type in ("all", "teams"):

            team_queryset = (
                Team.objects
                .filter(is_active=True)
                .filter(
                    Q(name__icontains=query)
                    | Q(short_name__icontains=query)
                    | Q(code__icontains=query)
                    | Q(country__name__icontains=query)
                )
                .select_related("country")
                .order_by("name")
            )

            paginate_queryset(
                team_queryset,
                SearchTeamSerializer,
                "teams",
            )

        # --------------------------------------------------
        # COMPETITIONS
        # --------------------------------------------------

        if search_type in ("all", "competitions"):

            competition_queryset = (
                Competition.objects
                .filter(is_active=True)
                .filter(
                    Q(name__icontains=query)
                    | Q(short_name__icontains=query)
                    | Q(type__icontains=query)
                    | Q(country__name__icontains=query)
                )
                .select_related("country")
                .order_by(
                    "-is_popular",
                    "name",
                )
            )

            paginate_queryset(
                competition_queryset,
                SearchCompetitionSerializer,
                "competitions",
            )

        # --------------------------------------------------
        # MATCHES
        # --------------------------------------------------

        if search_type in ("all", "matches"):

            match_queryset = (
                Match.objects
                .filter(
                    Q(home_team__name__icontains=query)
                    | Q(home_team__short_name__icontains=query)
                    | Q(away_team__name__icontains=query)
                    | Q(away_team__short_name__icontains=query)
                    | Q(competition__name__icontains=query)
                    | Q(competition__short_name__icontains=query)
                    | Q(round_name__icontains=query)
                    | Q(venue_name__icontains=query)
                    | Q(venue_city__icontains=query)
                )
                .select_related(
                    "home_team",
                    "away_team",
                    "competition",
                    "competition__country",
                )
                .order_by(
                    "-is_live",
                    "-kickoff_at",
                    "-id",
                )
            )

            paginate_queryset(
                match_queryset,
                SearchMatchSerializer,
                "matches",
            )

        # --------------------------------------------------
        # PLAYERS
        # --------------------------------------------------

        if search_type in ("all", "players"):

            player_queryset = (
                Player.objects
                .filter(
                    Q(name__icontains=query)
                    | Q(firstname__icontains=query)
                    | Q(lastname__icontains=query)
                    | Q(commonname__icontains=query)
                    | Q(nationality__icontains=query)
                    | Q(position__icontains=query)
                )
                .prefetch_related(
                    "team_history__team"
                )
                .order_by(
                    "name",
                    "id",
                )
                .distinct()
            )

            paginate_queryset(
                player_queryset,
                SearchPlayerSerializer,
                "players",
            )

        # --------------------------------------------------
        # SPORTS NEWS
        # --------------------------------------------------

        if search_type in ("all", "news"):

            news_queryset = (
                SportsNews.objects
                .filter(
                    status=SportsNews.Status.PUBLISHED
                )
                .filter(
                    Q(title__icontains=query)
                    | Q(excerpt__icontains=query)
                    | Q(category__icontains=query)
                    | Q(team__name__icontains=query)
                    | Q(competition__name__icontains=query)
                    | Q(match__home_team__name__icontains=query)
                    | Q(match__away_team__name__icontains=query)
                )
                .select_related(
                    "team",
                    "team__country",
                    "competition",
                    "competition__country",
                    "match",
                )
                .order_by(
                    "-featured",
                    "-published_at",
                    "-created_at",
                    "-id",
                )
                .distinct()
            )

            paginate_queryset(
                news_queryset,
                SearchSportsNewsSerializer,
                "news",
            )

        # --------------------------------------------------
        # RESPONSE
        # --------------------------------------------------

        total = sum(counts.values())

        print(
            "[SPORTS SEARCH PAGINATION]",
            pagination
        )
  
        return Response({
            "debug_view": "UPDATED_PAGINATION_VERSION",
            "query": query,
            "type": search_type,

            "total": total,

            "page": page_number,
            "limit": limit,

            "counts": counts,

            "pagination": pagination,

            "results": results,
        })