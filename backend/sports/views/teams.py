from django.db.models import (
    Avg,
    Count,
    Q,
    Sum,
)
from django.utils import timezone

from rest_framework.response import Response
from rest_framework.generics import ListAPIView
from datetime import timedelta
from sports.pagination import FixturesPagination
from rest_framework.exceptions import NotFound
from django.shortcuts import get_object_or_404

from sports.services.standings import StandingService
from sports.models import (
    Competition,
    CompetitionSeason,
    Match,
    MatchTeamStatistics,
    PlayerTeam,
    Standing,
    Team,
    TeamCompetition,
)

from rest_framework.views import APIView

from sports.serializers import (
    CompetitionSerializer,
    CompetitionSeasonSerializer,
    MatchListSerializer,
    PlayerListSerializer,
    StandingSerializer,
    TeamSerializer,
    TeamListSerializer,
    TeamPlayerSerializer,
)

from sports.services.cache import SportsCache
from sports.utils.season import get_current_competition_season


class TeamListView(ListAPIView):
    """
    GET /api/sports/teams/

    Supports:
        ?page=1
        ?page_size=20
        ?search=Arsenal
    """

    serializer_class = TeamListSerializer
    pagination_class = FixturesPagination

    def get_queryset(self):
        queryset = (
            Team.objects
            .filter(is_active=True)
            .order_by("name")
        )

        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                name__icontains=search.strip()
            )

        return queryset

class TeamDetailView(APIView):
    """
    GET /api/sports/teams/<provider_id>/

    Returns the complete team overview:
    - team profile
    - competition
    - season
    - squad
    - upcoming matches
    - recent results
    - live matches
    - standings
    - current team standing
    - aggregated team statistics
    """

    def get(self, request, team_id):

        try:
            provider_id = int(team_id)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid team ID."},
                status=400,
            )

        cached = SportsCache.get_team(provider_id)

        if cached is not None:
            return Response({
                **cached,
                "cached": True,
            })

        team = (
            Team.objects
            .select_related("country")
            .filter(
                provider_id=provider_id,
                is_active=True,
            )
            .first()
        )

        if not team:
            return Response(
                {"detail": "Team not found."},
                status=404,
            )

        current_year = timezone.localdate().year

        team_competition = (
            TeamCompetition.objects
            .select_related(
                "competition",
                "season",
            )
            .filter(
                team=team,
                is_active=True,
                season__season=current_year,
            )
            .order_by(
                "competition__name",
            )
            .first()
        )

        competition = (
            team_competition.competition
            if team_competition
            else None
        )

        season = (
            team_competition.season
            if team_competition
            else None
        )

        now = timezone.now()
        cutoff = timezone.now() - timedelta(minutes=20)

        matches = (
            Match.objects
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .filter(
                Q(home_team=team)
                | Q(away_team=team),
                last_provider_sync__gte=cutoff,
            )
        )

        if competition:
            matches = matches.filter(
                competition=competition
            )

        if season:
            matches = matches.filter(
                season=season
            )

        standings = Standing.objects.none()

        if competition and season:
            standings = (
                Standing.objects
                .select_related(
                    "team",
                    "team__country",
                )
                .filter(
                    competition=competition,
                    season=season,
                )
                .order_by(
                    "rank"
                )
            )

        standings_data = StandingSerializer(
            standings,
            many=True,
        ).data

        team_standing = (
            standings
            .filter(team=team)
            .first()
        )

        team_standing_data = (
            StandingSerializer(
                team_standing
            ).data
            if team_standing
            else None
        )

        statistics_queryset = (
            MatchTeamStatistics.objects
            .filter(
                team=team,
                match__is_finished=True,
            )
        )

        if competition:
            statistics_queryset = statistics_queryset.filter(
                match__competition=competition
            )

        if season:
            statistics_queryset = statistics_queryset.filter(
                match__season=season
            )

        stats = statistics_queryset.aggregate(
            matches=Count("id"),

            shots_total=Sum("shots_total"),
            shots_on_target=Sum("shots_on_target"),
            shots_off_target=Sum("shots_off_target"),
            shots_blocked=Sum("shots_blocked"),

            shots_inside_box=Sum("shots_inside_box"),
            shots_outside_box=Sum("shots_outside_box"),

            big_chances=Sum("big_chances"),
            big_chances_missed=Sum(
                "big_chances_missed"
            ),

            passes_total=Sum("passes_total"),
            passes_accurate=Sum("passes_accurate"),

            key_passes=Sum("key_passes"),
            crosses=Sum("crosses"),
            crosses_accurate=Sum(
                "crosses_accurate"
            ),

            tackles=Sum("tackles"),
            interceptions=Sum("interceptions"),
            clearances=Sum("clearances"),
            blocked_shots=Sum("blocked_shots"),

            fouls=Sum("fouls"),
            yellow_cards=Sum("yellow_cards"),
            red_cards=Sum("red_cards"),

            offsides=Sum("offsides"),
            corners=Sum("corners"),
            free_kicks=Sum("free_kicks"),

            penalties=Sum("penalties"),
            penalties_scored=Sum(
                "penalties_scored"
            ),

            goalkeeper_saves=Sum(
                "goalkeeper_saves"
            ),
            goals_conceded=Sum(
                "goals_conceded"
            ),

            expected_goals=Sum(
                "expected_goals"
            ),

            average_possession=Avg(
                "possession"
            ),
            average_pass_accuracy=Avg(
                "pass_accuracy"
            ),
        )

        # Convert Decimal values into JSON-safe numbers.
        for key, value in stats.items():
            if value is not None:
                try:
                    stats[key] = float(value)
                except (TypeError, ValueError):
                    pass

        data = {
            "team": TeamSerializer(team).data,

            "competition": (
                CompetitionSerializer(
                    competition
                ).data
                if competition
                else None
            ),

            "season": (
                CompetitionSeasonSerializer(
                    season
                ).data
                if season
                else None
            ),

            "standings": standings_data,

            "team_standing": team_standing_data,

            "stats": stats,
        }

        SportsCache.set_team(
            provider_id,
            data,
        )

        return Response({
            **data,
            "cached": False,
        })

class TeamMatchesView(APIView):
    """
    GET /api/sports/teams/<team_id>/matches/

    Returns all matches involving the team.

    team_id is the team's provider_id.
    Supports:
        ?page=1
        ?page_size=20
    """

    def get(self, request, team_id):
        try:
            provider_id = int(team_id)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid team ID."},
                status=400,
            )

        team = (
            Team.objects
            .filter(
                provider_id=provider_id,
                is_active=True,
            )
            .first()
        )

        if not team:
            return Response(
                {"detail": "Team not found."},
                status=404,
            )

        queryset = (
            Match.objects
            .filter(
                Q(home_team=team) |
                Q(away_team=team)
            )
            .select_related(
                "home_team",
                "away_team",
                "competition",
                "season",
            )
            .order_by("-kickoff_at")
        )

        page_size = request.query_params.get(
            "page_size",
            "20",
        )

        try:
            page_size = min(
                100,
                max(1, int(page_size)),
            )
        except (TypeError, ValueError):
            page_size = 20

        page = request.query_params.get(
            "page",
            "1",
        )

        try:
            page = max(1, int(page))
        except (TypeError, ValueError):
            page = 1

        total_count = queryset.count()

        start = (page - 1) * page_size
        end = start + page_size

        matches = queryset[start:end]

        data = MatchListSerializer(
            matches,
            many=True,
        ).data

        return Response({
            "count": total_count,
            "page": page,
            "page_size": page_size,
            "results": data,
        })

class TeamPlayersView(ListAPIView):
    """
    GET /api/sports/teams/<team_id>/players/

    Returns the current team squad.

    team_id = team's provider_id.

    Supports:
        ?page=1
        ?page_size=20
        ?search=John
        ?position=Midfielder
    """

    serializer_class = TeamPlayerSerializer
    pagination_class = FixturesPagination

    def get_queryset(self):
        team_id = self.kwargs.get("team_id")

        try:
            provider_id = int(team_id)
        except (TypeError, ValueError):
            raise NotFound("Invalid team ID.")

        team = Team.objects.filter(
            provider_id=provider_id,
            is_active=True,
        ).first()

        if not team:
            raise NotFound("Team not found.")

        queryset = (
            PlayerTeam.objects
            .filter(
                team=team,
                is_current=True,
            )
            .select_related(
                "player",
                "season",
                "season__competition",
            )
            .order_by(
                "shirt_number",
                "player__name",
            )
        )

        search = self.request.query_params.get(
            "search",
            "",
        ).strip()

        if search:
            queryset = queryset.filter(
                Q(player__name__icontains=search)
                | Q(player__nationality__icontains=search)
                | Q(player__position__icontains=search)
                | Q(position__icontains=search)
            )

        position = self.request.query_params.get(
            "position",
            "",
        ).strip()

        if position:
            queryset = queryset.filter(
                Q(position__iexact=position)
                | Q(player__position__iexact=position)
            )

        return queryset

class TeamStatisticsView(APIView):
    """
    GET /api/sports/teams/<team_id>/statistics/

    Returns:
        - W/D/L and goals
        - Recent form
        - Aggregated MatchTeamStatistics
    """

    def get(self, request, team_id):
        team = get_object_or_404(
            Team,
            provider_id=team_id,
        )

        competition_id = request.query_params.get(
            "competition_id"
        )

        season_id = request.query_params.get(
            "season_id"
        )

        # --------------------------------------------------
        # Finished matches involving this team
        # --------------------------------------------------

        matches = Match.objects.filter(
            Q(home_team=team) | Q(away_team=team),
            is_finished=True,
            home_score__isnull=False,
            away_score__isnull=False,
        ).select_related(
            "home_team",
            "away_team",
            "competition",
            "season",
        )

        if competition_id:
            matches = matches.filter(
                competition__provider_id=competition_id
            )

        if season_id:
            matches = matches.filter(
                season__provider_id=season_id
            )

        # Most recent matches first
        matches = matches.order_by(
            "-kickoff_at",
            "-id",
        )

        # --------------------------------------------------
        # W/D/L and goal statistics
        # --------------------------------------------------

        played = matches.count()

        wins = 0
        draws = 0
        losses = 0

        goals_for = 0
        goals_against = 0

        clean_sheets = 0
        failed_to_score = 0

        for match in matches:
            if match.home_team_id == team.id:
                team_score = match.home_score
                opponent_score = match.away_score
            else:
                team_score = match.away_score
                opponent_score = match.home_score

            goals_for += team_score
            goals_against += opponent_score

            if team_score > opponent_score:
                wins += 1
            elif team_score == opponent_score:
                draws += 1
            else:
                losses += 1

            if opponent_score == 0:
                clean_sheets += 1

            if team_score == 0:
                failed_to_score += 1

        points = (wins * 3) + draws
        goal_difference = goals_for - goals_against

        win_rate = (
            round((wins / played) * 100, 1)
            if played
            else 0
        )

        # --------------------------------------------------
        # Detailed team statistics
        # --------------------------------------------------

        team_stats = MatchTeamStatistics.objects.filter(
            team=team,
            match__in=matches,
        )

        aggregate_stats = team_stats.aggregate(
            shots_total=Sum("shots_total"),
            shots_on_target=Sum("shots_on_target"),
            shots_off_target=Sum("shots_off_target"),
            shots_blocked=Sum("shots_blocked"),
            shots_inside_box=Sum("shots_inside_box"),
            shots_outside_box=Sum("shots_outside_box"),
            big_chances=Sum("big_chances"),
            big_chances_missed=Sum("big_chances_missed"),
            passes_total=Sum("passes_total"),
            passes_accurate=Sum("passes_accurate"),
            key_passes=Sum("key_passes"),
            crosses=Sum("crosses"),
            crosses_accurate=Sum("crosses_accurate"),
            tackles=Sum("tackles"),
            interceptions=Sum("interceptions"),
            clearances=Sum("clearances"),
            blocked_shots=Sum("blocked_shots"),
            fouls=Sum("fouls"),
            yellow_cards=Sum("yellow_cards"),
            red_cards=Sum("red_cards"),
            offsides=Sum("offsides"),
            corners=Sum("corners"),
            free_kicks=Sum("free_kicks"),
            penalties=Sum("penalties"),
            penalties_scored=Sum("penalties_scored"),
            goalkeeper_saves=Sum("goalkeeper_saves"),
            goals_conceded=Sum("goals_conceded"),
            expected_goals=Sum("expected_goals"),
            average_possession=Avg("possession"),
            average_pass_accuracy=Avg("pass_accuracy"),
        )

        # Convert Decimal values to JSON-friendly numbers
        for key, value in aggregate_stats.items():
            if value is not None:
                aggregate_stats[key] = float(value)

        # --------------------------------------------------
        # Recent form
        # --------------------------------------------------

        recent_matches = matches[:5]

        recent_matches_data = MatchListSerializer(
            recent_matches,
            many=True,
            context={"request": request},
        ).data

        # --------------------------------------------------
        # Response
        # --------------------------------------------------

        return Response({
            "team": {
                "id": team.id,
                "provider_id": team.provider_id,
                "name": team.name,
                "logo_url": team.logo_url,
            },
            "statistics": {
                "played": played,
                "wins": wins,
                "draws": draws,
                "losses": losses,
                "goals_for": goals_for,
                "goals_against": goals_against,
                "goal_difference": goal_difference,
                "points": points,
                "clean_sheets": clean_sheets,
                "failed_to_score": failed_to_score,
                "win_rate": win_rate,
                **aggregate_stats,
            },
            "recent_matches": recent_matches_data,
        })

class TeamStandingsView(APIView):
    """
    GET /api/sports/teams/<team_id>/standings/

    Returns the team's standing in its current competition.

    The team ID may be either:
        - Team.id
        - Team.provider_id
    """

    def get(self, request, team_id):
        # --------------------------------------------------
        # Find team
        # --------------------------------------------------

        team = (
            Team.objects
            .filter(id=team_id)
            .first()
        )

        if team is None:
            team = (
                Team.objects
                .filter(provider_id=team_id)
                .first()
            )

        if team is None:
            return Response(
                {"detail": "Team not found."},
                status=404,
            )

        # --------------------------------------------------
        # Find active TeamCompetition
        # --------------------------------------------------

        current_year = timezone.localdate().year

        team_competition = (
            TeamCompetition.objects
            .filter(
                team=team,
                is_active=True,
                season__season=current_year,
            )
            .select_related(
                "competition",
                "season",
            )
            .order_by(
                "competition__name",
            )
            .first()
        )

        # --------------------------------------------------
        # Fallback: find competition through Standing
        # --------------------------------------------------

        if team_competition is None:
            standing = (
                Standing.objects
                .filter(
                    team=team,
                    season__season=current_year,
                )
                .select_related(
                    "competition",
                    "season",
                )
                .order_by(
                    "competition__name",
                )
                .first()
            )
        
            if standing is not None:
                competition = standing.competition
                season = standing.season
            else:
                return Response(
                    {
                        "detail": (
                            f"No competition or standing record "
                            f"found for this team in {current_year}."
                        ),
                        "team_local_id": team.id,
                        "team_provider_id": team.provider_id,
                    },
                    status=404,
                )
        else:
            competition = team_competition.competition
            season = team_competition.season

        # --------------------------------------------------
        # Find team's actual standing row
        # --------------------------------------------------

        team_standing = (
            Standing.objects
            .select_related(
                "team",
                "team__country",
                "competition",
                "season",
            )
            .filter(
                team=team,
                competition=competition,
                season=season,
            )
            .first()
        )

        if team_standing is None:
            return Response(
                {
                    "detail": (
                        "No standing record exists for this team "
                        "in the selected competition and season."
                    ),
                    "team_local_id": team.id,
                    "team_provider_id": team.provider_id,
                    "competition_local_id": competition.id,
                    "season": season.season,
                },
                status=404,
            )

        # --------------------------------------------------
        # Response
        # --------------------------------------------------

        return Response({
            "team": team.provider_id or team.id,
            "competition": competition.id,
            "competition_name": competition.name,
            "season": season.season,
            "standing": StandingSerializer(
                team_standing,
            ).data,
        })