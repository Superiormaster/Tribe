from __future__ import annotations

from sports.services.provider import (
    BaseSportsProvider,
    get_sports_provider,
)
from sports.services.matches import MatchService

from .match_refresh import LiveMatchRefreshMixin
from .utils import LiveMatchUtilsMixin
from .monitoring import LiveMatchMonitoringMixin
from .synchronization import LiveMatchSynchronizationMixin
from .details import LiveMatchDetailsMixin


class LiveMatchService(
    LiveMatchRefreshMixin,
    LiveMatchDetailsMixin,
    LiveMatchSynchronizationMixin,
    LiveMatchMonitoringMixin,
    LiveMatchUtilsMixin,
):
    LIVE_STATUSES = {
        "1H",
        "2H",
        "ET",
        "P",
        "LIVE",
        "HT",
        "BT",
        "INT",
    }

    FINISHED_STATUSES = {
        "FT",
        "AET",
        "PEN",
        "CANC",
        "PST",
        "ABD",
        "AWD",
        "WO",
    }

    HIGH_INTEREST_REFRESH = 2 * 60
    NORMAL_REFRESH = 5 * 60
    LOW_INTEREST_REFRESH = 10 * 60

    EVENTS_REFRESH = 2 * 60
    STATS_REFRESH = 5 * 60
    LINEUPS_REFRESH = 30 * 60

    def __init__(
        self,
        provider: BaseSportsProvider | None = None,
    ):
        self.provider = (
            provider or get_sports_provider()
        )

        self.match_service = MatchService(
            provider=self.provider
        )