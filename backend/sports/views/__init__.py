from .matches import (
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
)

from .fixtures import (
    FixturesView,
)

from .results import (
    ResultsView,
)

from .competitions import (
    CompetitionListView,
    CompetitionDetailView,
    CompetitionStandingsView,
    CompetitionMatchesView,
    CompetitionSeasonsView,
    CompetitionTeamsView,
)

from .teams import (
    TeamListView,
    TeamDetailView,
    TeamMatchesView,
    TeamPlayersView,
    TeamStatisticsView,
    TeamStandingsView,
)

from .players import (
    PlayerListView,
    PlayerDetailView,
)

from .player_search import PlayerSearchSuggestionsView

from .sports_news import (
    SportsNewsListView,
    SportsNewsDetailView,
)

from .leaderboards import (
    CompetitionLeaderboardView,
)

from .cron_views import (
    sports_catalog_cron,
    sports_initialization_cron,
    sports_recent_results_cron,
    sports_today_cron,
    sports_upcoming_cron,
    sports_cleanup_cron,
    sports_players_cron,
    sports_popular_competitions_cron,
    sports_players_by_season_cron,
    sports_standings_cron,
    sports_live_matches_cron,
    sports_historical_match_details_cron,
)

from .search import SportsSearchView