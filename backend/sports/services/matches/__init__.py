from __future__ import annotations

from sports.models import (
    Match,
    MatchEvent,
    MatchLineup,
    MatchTeamStatistics,
)

from .service import MatchService, MatchServiceError


def sync_matches(**kwargs) -> list[Match]:
    service = MatchService()
    return service.sync_matches(**kwargs)


def sync_match(match_id: int) -> Match | None:
    service = MatchService()
    return service.sync_match(match_id)


def sync_match_events(match_id: int) -> list[MatchEvent]:
    service = MatchService()
    return service.sync_match_events(match_id)


def sync_match_lineups(match_id: int) -> list[MatchLineup]:
    service = MatchService()
    return service.sync_match_lineups(match_id)


def sync_match_statistics(
    match_id: int,
) -> list[MatchTeamStatistics]:
    service = MatchService()
    return service.sync_match_statistics(match_id)


__all__ = [
    "MatchService",
    "MatchServiceError",
    "sync_matches",
    "sync_match",
    "sync_match_events",
    "sync_match_lineups",
    "sync_match_statistics",
]