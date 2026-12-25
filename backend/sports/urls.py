from django.urls import path

from .views import (
    # Matches
    TodayMatchesView,
    LiveMatchesView,
    MatchDetailView,
    MatchEventsView,
    MatchStatisticsView,
    MatchLineupsView,
    GlobalLiveMatchMonitorView,
    GlobalLiveMatchHeartbeatView,
    GlobalLiveMatchStopView,
    MatchDetailMonitorView,

    # Fixtures / Results
    FixturesView,
    ResultsView,

    # Competitions
    CompetitionListView,
    CompetitionDetailView,
    CompetitionStandingsView,
    CompetitionMatchesView,
    CompetitionSeasonsView,
    CompetitionTeamsView,

    # Teams
    TeamListView,
    TeamDetailView,
    TeamMatchesView,
    TeamPlayersView,
    TeamStatisticsView,
    TeamStandingsView,

    # Players
    PlayerListView,
    PlayerDetailView,
    PlayerSearchSuggestionsView,

    SportsNewsListView,
    SportsNewsDetailView,

    CompetitionLeaderboardView,
    SportsSearchView,

    # Cron
    sports_catalog_cron,
    sports_initialization_cron,
    sports_recent_results_cron,
    sports_today_cron,
    sports_upcoming_cron,
    sports_cleanup_cron,
    sports_players_cron,
    sports_standings_cron,
    sports_live_matches_cron,
    sports_popular_competitions_cron,
    sports_players_by_season_cron,
    sports_historical_match_details_cron,
)


app_name = "sports"


urlpatterns = [

    path(
        "matches/today/",
        TodayMatchesView.as_view(),
        name="today-matches",
    ),

    path(
        "matches/live/",
        LiveMatchesView.as_view(),
        name="live-matches",
    ),

    path(
        "matches/<int:match_id>/",
        MatchDetailView.as_view(),
        name="match-detail",
    ),

    path(
        "matches/<int:match_id>/events/",
        MatchEventsView.as_view(),
        name="match-events",
    ),

    path(
        "matches/<int:match_id>/stats/",
        MatchStatisticsView.as_view(),
        name="match-statistics",
    ),

    path(
        "matches/<int:match_id>/lineups/",
        MatchLineupsView.as_view(),
        name="match-lineups",
    ),

    path(
        "matches/<int:match_id>/details/<str:category>/monitor/",
        MatchDetailMonitorView.as_view(),
        name="match-detail-monitor",
    ),

    path(
        "matches/live/monitor/",
        GlobalLiveMatchMonitorView.as_view(),
        name="global-live-match-monitor",
    ),

    path(
        "matches/live/heartbeat/",
        GlobalLiveMatchHeartbeatView.as_view(),
        name="global-live-match-heartbeat",
    ),

    path(
        "matches/live/stop/",
        GlobalLiveMatchStopView.as_view(),
        name="global-live-match-stop",
    ),

    path(
        "news/",
        SportsNewsListView.as_view(),
        name="sports-news-list",
    ),

    path(
        "news/<slug:slug>/",
        SportsNewsDetailView.as_view(),
        name="sports-news-detail",
    ),

    path(
        "search/",
        SportsSearchView.as_view(),
        name="sports-search",
    ),

    path(
        "internal/cron/sports/today/",
        sports_today_cron,
        name="sports-today-cron",
    ),

    path(
        "internal/cron/sports/recent-results/",
        sports_recent_results_cron,
        name="sports-recent-results-cron",
    ),

    path(
        "internal/cron/sports/live-matches/",
        sports_live_matches_cron,
        name="sports-live-matches-cron",
    ),

    path(
        "internal/cron/sports/catalog/",
        sports_catalog_cron,
        name="sports-catalog-cron",
    ),

    path(
        "internal/cron/sports/upcoming/",
        sports_upcoming_cron,
        name="sports-upcoming-cron",
    ),

    path(
        "internal/cron/sports/cleanup/",
        sports_cleanup_cron,
        name="sports-cleanup-cron",
    ),

    path(
        "internal/cron/sports/players/",
        sports_players_by_season_cron,
        name="sports-players-by-season-cron",
    ),

    path(
        "internal/cron/sports/players-sync/",
        sports_players_cron,
        name="sports-players-cron",
    ),

    path(
        "internal/cron/sports/popular-competitions/",
        sports_popular_competitions_cron,
        name="sports-popular-competitions-cron",
    ),

    path(
        "internal/cron/sports/standings/",
        sports_standings_cron,
        name="sports-standings-cron",
    ),

    path(
        "internal/cron/sports/initialize/",
        sports_initialization_cron,
        name="sports-initialization-cron",
    ),

    path(
        "internal/cron/sports/historical-match-details/",
        sports_historical_match_details_cron,
        name="sports-historical-match-details-cron",
    ),


    # =========================================================
    # FIXTURES
    # =========================================================

    path(
        "fixtures/",
        FixturesView.as_view(),
        name="fixtures",
    ),

    path(
        "results/",
        ResultsView.as_view(),
        name="results",
    ),


    # =========================================================
    # COMPETITIONS
    # =========================================================

    path(
        "competitions/",
        CompetitionListView.as_view(),
        name="competition-list",
    ),

    path(
        "competitions/<int:competition_id>/",
        CompetitionDetailView.as_view(),
        name="competition-detail",
    ),

    path(
        "competitions/<int:competition_id>/standings/",
        CompetitionStandingsView.as_view(),
        name="competition-standings",
    ),

    path(
        "competitions/<str:competition_id>/teams/",
        CompetitionTeamsView.as_view(),
        name="competition-teams",
    ),

    path(
        "competitions/<int:competition_id>/matches/",
        CompetitionMatchesView.as_view(),
        name="competition-matches",
    ),

    path(
        "competitions/<int:competition_id>/leaderboards/",
        CompetitionLeaderboardView.as_view(),
        name="competition-leaderboards",
    ),

    path(
        "competitions/<int:competition_id>/seasons/",
        CompetitionSeasonsView.as_view(),
        name="competition-seasons",
    ),


    # =========================================================
    # TEAMS
    # =========================================================

    path(
        "teams/",
        TeamListView.as_view(),
        name="team-list",
    ),

    path(
        "teams/<int:team_id>/",
        TeamDetailView.as_view(),
        name="team-detail",
    ),

    path(
        "teams/<int:team_id>/matches/",
        TeamMatchesView.as_view(),
        name="team-matches",
    ),

    path(
        "teams/<int:team_id>/players/",
        TeamPlayersView.as_view(),
        name="team-players",
    ),

    path(
        "teams/<int:team_id>/statistics/",
        TeamStatisticsView.as_view(),
        name="team-statistics",
    ),

    path(
        "teams/<int:team_id>/standings/",
        TeamStandingsView.as_view(),
        name="team-standings",
    ),


    # =========================================================
    # PLAYERS
    # =========================================================

    path(
        "players/",
        PlayerListView.as_view(),
        name="player-list",
    ),

    path(
        "players/<int:player_id>/",
        PlayerDetailView.as_view(),
        name="player-detail",
    ),

    path(
        "players/search-suggestions/",
        PlayerSearchSuggestionsView.as_view(),
        name="player-search-suggestions",
    ),
]