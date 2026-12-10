from __future__ import annotations

from typing import Any

from sports.models import Match

from .service import LiveMatchService


class LiveMatchServiceError(Exception):
    """Base exception for live match service errors."""


def sync_live_matches() -> list[Match]:
    """
    Synchronize all currently live matches.
    """
    service = LiveMatchService()
    return service.sync_live_matches()


def sync_live_match(
    match_id: int,
) -> Match | None:
    """
    Synchronize one live match.
    """
    service = LiveMatchService()
    return service.sync_live_match(match_id)


def sync_live_details(
    match_id: int,
) -> dict[str, Any]:
    """
    Synchronize score, events, lineups, and statistics.
    """
    service = LiveMatchService()
    return service.sync_live_details(match_id)


def get_live_matches():
    """
    Read locally cached live matches.

    No external API request.
    """
    service = LiveMatchService()
    return service.get_cached_live_matches()


def cleanup_stale_live_matches(
    max_age_minutes: int = 20,
) -> int:
    """
    Mark stale live matches as no longer live.
    """
    service = LiveMatchService()
    return service.cleanup_stale_live_matches(
        max_age_minutes=max_age_minutes
    )


def start_live_monitor(
    match_id: int,
    viewer_id: str,
) -> Match | None:
    """
    Start active monitoring for a live match.
    """
    service = LiveMatchService()
    return service.start_live_monitor(
        match_id,
        viewer_id,
    )


def heartbeat_live_monitor(
    match_id: int,
    viewer_id: str,
) -> bool:
    """
    Renew the live-monitor heartbeat for a viewer.
    """
    service = LiveMatchService()
    return service.heartbeat_live_monitor(
        match_id,
        viewer_id,
    )