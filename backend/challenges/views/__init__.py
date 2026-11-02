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