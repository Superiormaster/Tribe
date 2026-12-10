from .challenge import (
    ChallengeListView,
    ChallengeDetailView,
    ChallengeCreateView,
)

from .entry import (
    EnterChallengeView,
    WithdrawFromChallengeView,
    MyChallengeEntriesView,
    MyChallengeEntryDetailView,
)

from .result import (
    MyChallengeResultsView,
    ChallengeResultDetailView,
)

from .stats import (
    MyChallengeStatsView,
)

from .settlement import (
    SettleChallengeView,
)

from .football import (
    FootballChallengeMatchesView,
    FootballChallengeMatchOptionsView,
    FootballChallengePreviewView,
    CreateFootballChallengeView,
    SubmitFootballPredictionView,
    FootballMyBetsView,
    FootballMyBetDetailView,
    FootballChallengeRulesView,
    FootballChallengePredictionView,
)

from .head_to_head import *

from .quiz import (
    QuizTypesView,
    QuizDetailView,
    QuizStartView,
    QuizAnswerView,
    QuizTimeoutView,
    QuizResultView,
    QuizCreateView,
)

from .seasons import *

from .cron_views import (
    challenges_h2h_waiting_expiration_cron,
    challenges_h2h_expiration_cron,
    challenges_h2h_season_fixture_expiration_cron,
    challenges_h2h_season_timeout_cron,
    challenges_quiz_expiration_cron,
    challenges_h2h_timeout_cron,
    challenges_h2h_season_fixture_timeout_cron,
    challenges_football_sync_cron,
    challenges_h2h_season_rewards_cron,
)