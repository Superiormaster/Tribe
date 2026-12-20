from django.urls import path

from .views import (
    ChallengeListView,
    ChallengeDetailView,
    ChallengeCreateView,
    EnterChallengeView,
    WithdrawFromChallengeView,
    MyChallengeEntriesView,
    MyChallengeEntryDetailView,
    MyChallengeResultsView,
    ChallengeResultDetailView,
    FootballChallengeMatchesView,
    FootballChallengeMatchOptionsView,
    FootballChallengePreviewView,
    FootballChallengePredictionView,
    CreateFootballChallengeView,
    SubmitFootballPredictionView,
    FootballMyBetsView,
    FootballChallengeRulesView,
    FootballMyBetDetailView,
    MyChallengeStatsView,
    SettleChallengeView,
    QuizTimeoutView,

    # Head-to-head
    CreateHeadToHeadView,
    StartHeadToHeadView,
    HeadToHeadMatchDetailView,
    SubmitHeadToHeadActionView,
    HeadToHeadHeartbeatView,
    JoinHeadToHeadView,
    HeadToHeadRoomListView,
    HeadToHeadChallengeDetailView,
  
    CreatePracticeMatchView,
    PracticeMatchDetailView,
    SubmitPracticeActionView,

    # Seasons
    HeadToHeadSeasonListCreateView,
    HeadToHeadSeasonDetailView,
    HeadToHeadSeasonJoinView,
    HeadToHeadSeasonWithdrawView,
    HeadToHeadSeasonPlayersView,
    HeadToHeadSeasonMyPlayerView,
    HeadToHeadSeasonFixturesView,
    HeadToHeadSeasonCurrentFixturesView,
    HeadToHeadSeasonDayFixturesView,
    HeadToHeadSeasonFixtureEnterView,
    HeadToHeadSeasonFixtureReadyView,
    HeadToHeadSeasonFixtureMatchView,
    HeadToHeadSeasonListView,
    HeadToHeadSeasonLeaderboardView,
    HeadToHeadSeasonRewardsView,
    HeadToHeadSeasonMyRewardView,
    HeadToHeadSeasonFixtureDetailView,

    # Season admin
    HeadToHeadSeasonOpenView,
    HeadToHeadSeasonLockView,
    HeadToHeadSeasonStartView,
    HeadToHeadSeasonCompleteView,
    HeadToHeadSeasonCancelView,
    HeadToHeadSeasonHistoryListView,

    # Quiz
    QuizTypesView,
    QuizDetailView,
    QuizStartView,
    QuizAnswerView,
    QuizResultView,
    QuizCreateView,

    # Cron Job
    challenges_h2h_waiting_expiration_cron,
    challenges_h2h_expiration_cron,
    challenges_h2h_season_fixture_expiration_cron,
    challenges_h2h_season_rewards_cron,
    challenges_h2h_season_timeout_cron,
    challenges_quiz_expiration_cron,
    challenges_h2h_timeout_cron,
    challenges_h2h_season_fixture_timeout_cron,
    challenges_football_sync_cron,
)


urlpatterns = [
    # ============================================================
    # Challenges
    # ============================================================

    path(
        "",
        ChallengeListView.as_view(),
        name="challenge-list",
    ),

    path(
        "create/",
        ChallengeCreateView.as_view(),
        name="challenge-create",
    ),

    path(
        "<int:id>/",
        ChallengeDetailView.as_view(),
        name="challenge-detail",
    ),

    # Challenge entry
    path(
        "enter/",
        EnterChallengeView.as_view(),
        name="challenge-enter",
    ),

    path(
        "<int:challenge_id>/withdraw/",
        WithdrawFromChallengeView.as_view(),
        name="challenge-withdraw",
    ),

    # My entries
    path(
        "my-entries/",
        MyChallengeEntriesView.as_view(),
        name="my-challenge-entries",
    ),

    path(
        "my-entries/<int:entry_id>/",
        MyChallengeEntryDetailView.as_view(),
        name="my-challenge-entry-detail",
    ),

    # Results
    path(
        "my-results/",
        MyChallengeResultsView.as_view(),
        name="my-challenge-results",
    ),

    path(
        "results/<int:result_id>/",
        ChallengeResultDetailView.as_view(),
        name="challenge-result-detail",
    ),

    # ============================================================
    # Football
    # ============================================================

    path(
        "football/matches/",
        FootballChallengeMatchesView.as_view(),
        name="football-challenge-matches",
    ),

    path(
        "football/matches/<int:match_id>/options/",
        FootballChallengeMatchOptionsView.as_view(),
        name="football-challenge-match-options",
    ),

    path(
        "football/preview/",
        FootballChallengePreviewView.as_view(),
        name="football-challenge-preview",
    ),

    path(
        "football/create/",
        CreateFootballChallengeView.as_view(),
        name="football-challenge-create",
    ),

    path(
        "football/rules/",
        FootballChallengeRulesView.as_view(),
        name="football-challenge-rules",
    ),

    path(
        "my-entries/<int:entry_id>/football-predictions/",
        SubmitFootballPredictionView.as_view(),
        name="football-entry-predictions",
    ),

    path(
        "my-bets/",
        FootballMyBetsView.as_view(),
        name="football-my-bets",
    ),

    path(
        "my-bets/<int:challenge_id>/",
        FootballMyBetDetailView.as_view(),
        name="football-my-bet-detail",
    ),

    path(
        "<int:challenge_id>/prediction/",
        FootballChallengePredictionView.as_view(),
        name="football-challenge-prediction",
    ),

    # ============================================================
    # CHALLENGES CRON JOBS
    # ============================================================

    path(
        "cron/h2h-waiting-expiration/",
        challenges_h2h_waiting_expiration_cron,
    ),

    path(
        "cron/h2h-expiration/",
        challenges_h2h_expiration_cron,
    ),

    path(
        "cron/h2h-season-fixture-expiration/",
        challenges_h2h_season_fixture_expiration_cron,
    ),

    path(
        "cron/h2h-season-timeout/",
        challenges_h2h_season_timeout_cron,
    ),

    path(
        "cron/quiz-expiration/",
        challenges_quiz_expiration_cron,
    ),

    path(
        "cron/h2h-timeout/",
        challenges_h2h_timeout_cron,
    ),

    path(
        "cron/h2h-season-fixture-timeout/",
        challenges_h2h_season_fixture_timeout_cron,
    ),
  
    path(
        "cron/football-sync/",
        challenges_football_sync_cron,
    ),

    path(
        "cron/h2h-season-rewards/",
        challenges_h2h_season_rewards_cron,
        name="challenges_h2h_season_rewards_cron",
    ),

    # ============================================================
    # Statistics / settlement
    # ============================================================

    path(
        "my-stats/",
        MyChallengeStatsView.as_view(),
        name="my-challenge-stats",
    ),

    path(
        "<int:challenge_id>/settle/",
        SettleChallengeView.as_view(),
        name="challenge-settle",
    ),

    # ============================================================
    # Solo / Instant Head-to-Head
    # ============================================================

    # Specific H2H challenge
    path(
        "head-to-head/<int:challenge_id>/details/",
        HeadToHeadChallengeDetailView.as_view(),
        name="head-to-head-challenge-detail",
    ),

    # Create the single waiting match for this challenge
    path(
        "head-to-head/create/",
        CreateHeadToHeadView.as_view(),
        name="head-to-head-create",
    ),

    # Join the single waiting match for this challenge
    path(
        "head-to-head/<int:challenge_id>/join/",
        JoinHeadToHeadView.as_view(),
        name="head-to-head-join",
    ),

    # Future room-list functionality
    path(
        "head-to-head/rooms/",
        HeadToHeadRoomListView.as_view(),
        name="head-to-head-room-list",
    ),

    # Actual H2H match
    path(
        "head-to-head/<int:match_id>/",
        HeadToHeadMatchDetailView.as_view(),
        name="head-to-head-match-detail",
    ),

    path(
        "head-to-head/<int:match_id>/start/",
        StartHeadToHeadView.as_view(),
        name="head-to-head-start",
    ),

    path(
        "head-to-head/<int:match_id>/rounds/<int:round_id>/action/",
        SubmitHeadToHeadActionView.as_view(),
        name="head-to-head-round-action",
    ),

    path(
        "head-to-head/heartbeat/",
        HeadToHeadHeartbeatView.as_view(),
        name="head-to-head-heartbeat",
    ),

    path(
        "head-to-head/practice/create/",
        CreatePracticeMatchView.as_view(),
        name="create-practice-match",
    ),

    path(
        "head-to-head/practice/<int:match_id>/",
        PracticeMatchDetailView.as_view(),
        name="practice-match-detail",
    ),

    path(
        "head-to-head/practice/<int:match_id>/rounds/<int:round_id>/action/",
        SubmitPracticeActionView.as_view(),
        name="submit-practice-action",
    ),

    # ============================================================
    # Head-to-Head Seasons
    # ============================================================

    path(
        "seasons/",
        HeadToHeadSeasonListCreateView.as_view(),
        name="head-to-head-season-list-create",
    ),

    path(
        "seasons/<int:season_id>/",
        HeadToHeadSeasonDetailView.as_view(),
        name="head-to-head-season-detail",
    ),

    path(
        "seasons/history/",
        HeadToHeadSeasonHistoryListView.as_view(),
        name="head-to-head-season-history",
    ),

    path(
        "seasons/<int:season_id>/join/",
        HeadToHeadSeasonJoinView.as_view(),
        name="head-to-head-season-join",
    ),

    path(
        "seasons/<int:season_id>/withdraw/",
        HeadToHeadSeasonWithdrawView.as_view(),
        name="head-to-head-season-withdraw",
    ),

    path(
        "seasons/<int:season_id>/players/",
        HeadToHeadSeasonPlayersView.as_view(),
        name="head-to-head-season-players",
    ),

    path(
        "seasons/<int:season_id>/players/me/",
        HeadToHeadSeasonMyPlayerView.as_view(),
        name="head-to-head-season-my-player",
    ),

    # Fixtures
    path(
        "seasons/<int:season_id>/fixtures/",
        HeadToHeadSeasonFixturesView.as_view(),
        name="head-to-head-season-fixtures",
    ),

    path(
        "seasons/<int:season_id>/fixtures/current/",
        HeadToHeadSeasonCurrentFixturesView.as_view(),
        name="head-to-head-season-current-fixtures",
    ),

    path(
        "seasons/<int:season_id>/fixtures/day/<int:day>/",
        HeadToHeadSeasonDayFixturesView.as_view(),
        name="head-to-head-season-day-fixtures",
    ),

    path(
        "season-fixtures/<int:fixture_id>/enter/",
        HeadToHeadSeasonFixtureEnterView.as_view(),
        name="head-to-head-season-fixture-enter",
    ),

    path(
        "season-fixtures/<int:fixture_id>/ready/",
        HeadToHeadSeasonFixtureReadyView.as_view(),
        name="head-to-head-season-fixture-ready",
    ),

    path(
        "season-fixtures/<int:fixture_id>/match/",
        HeadToHeadSeasonFixtureMatchView.as_view(),
        name="head-to-head-season-fixture-match",
    ),

    path(
        "season-fixtures/<int:fixture_id>/",
        HeadToHeadSeasonFixtureDetailView.as_view(),
        name="head-to-head-season-fixture-detail",
    ),

    # Leaderboard
    path(
        "seasons/leaderboard/",
        HeadToHeadSeasonListView.as_view(),
        name="season-leaderboard-list",
    ),

    path(
        "seasons/<int:season_id>/leaderboard/",
        HeadToHeadSeasonLeaderboardView.as_view(),
        name="season-leaderboard",
    ),

    # Rewards
    path(
        "seasons/<int:season_id>/rewards/",
        HeadToHeadSeasonRewardsView.as_view(),
        name="head-to-head-season-rewards",
    ),

    path(
        "seasons/<int:season_id>/rewards/me/",
        HeadToHeadSeasonMyRewardView.as_view(),
        name="head-to-head-season-my-reward",
    ),

    # ============================================================
    # Season admin / system lifecycle
    # ============================================================

    path(
        "seasons/<int:season_id>/open/",
        HeadToHeadSeasonOpenView.as_view(),
        name="head-to-head-season-open",
    ),

    path(
        "seasons/<int:season_id>/lock/",
        HeadToHeadSeasonLockView.as_view(),
        name="head-to-head-season-lock",
    ),

    path(
        "seasons/<int:season_id>/start/",
        HeadToHeadSeasonStartView.as_view(),
        name="head-to-head-season-start",
    ),

    path(
        "seasons/<int:season_id>/complete/",
        HeadToHeadSeasonCompleteView.as_view(),
        name="head-to-head-season-complete",
    ),

    path(
        "seasons/<int:season_id>/cancel/",
        HeadToHeadSeasonCancelView.as_view(),
        name="head-to-head-season-cancel",
    ),

    # ============================================================
    # Quiz
    # ============================================================

    path(
        "quiz/types/",
        QuizTypesView.as_view(),
        name="quiz-types",
    ),

    path(
        "quiz/create/",
        QuizCreateView.as_view(),
        name="quiz-create",
    ),

    path(
        "quiz/<int:challenge_id>/",
        QuizDetailView.as_view(),
        name="quiz-detail",
    ),

    path(
        "quiz/<int:challenge_id>/start/",
        QuizStartView.as_view(),
        name="quiz-start",
    ),

    path(
        "quiz/timeout/",
        QuizTimeoutView.as_view(),
        name="quiz-timeout",
    ),

    path(
        "quiz/answer/",
        QuizAnswerView.as_view(),
        name="quiz-answer",
    ),

    path(
        "quiz/<int:challenge_id>/result/",
        QuizResultView.as_view(),
        name="quiz-result",
    ),
]