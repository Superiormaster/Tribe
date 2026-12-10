from __future__ import annotations

from sports.services.provider import (
    BaseSportsProvider,
    get_sports_provider,
)

from .fixtures import MatchFixturesMixin
from .events import MatchEventsMixin
from .lineups import MatchLineupsMixin
from .statistics import MatchStatisticsMixin


class MatchServiceError(Exception):
    """Base exception for match service errors."""


class MatchService(
    MatchFixturesMixin,
    MatchEventsMixin,
    MatchLineupsMixin,
    MatchStatisticsMixin,
):
    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = provider or get_sports_provider()