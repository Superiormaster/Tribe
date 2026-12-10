from __future__ import annotations

from datetime import date, timedelta

from celery import shared_task
from django.conf import settings
from django.utils import timezone


def get_sports_sync_date():
    """
    Return the date used for sports synchronization.

    Testing:
        Uses SPORTS_TEST_DATE.

    Production:
        Uses today's local date.
    """

    mode = getattr(
        settings,
        "SPORTS_FIXTURE_MODE",
        "production",
    )

    if mode == "testing":
        configured_date = getattr(
            settings,
            "SPORTS_TEST_DATE",
            None,
        )

        if not configured_date:
            raise ValueError(
                "SPORTS_TEST_DATE is required when "
                "SPORTS_FIXTURE_MODE='testing'."
            )

        return date.fromisoformat(str(configured_date))

    return timezone.localdate()

# ============================================================
# LIVE MATCHES
# ============================================================

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_live_matches(self):
    """
    Synchronize currently live matches.

    This is provider-backed and should only run when needed.
    """

    from sports.services.live import LiveMatchService

    service = LiveMatchService()

    if not service.provider.can_make_request(
        priority="live"
    ):
        return {
            "matches": 0,
            "provider_requests": 0,
            "skipped": "quota",
        }

    matches = service.sync_live_matches()

    return {
        "matches": len(matches),
        "updated_at": timezone.now().isoformat(),
    }

# ============================================================
# STANDINGS
# ============================================================

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_competition_standings(
    self,
    competition_id: int,
    season: int,
):
    """
    Synchronize one competition table.
    """

    from sports.services.standings import StandingService

    service = StandingService()

    standings = service.sync_standings(
        competition_id=competition_id,
        season=season,
    )

    return {
        "competition_id": competition_id,
        "season": season,
        "standings": len(standings),
    }


# ============================================================
# PLAYERS
# ============================================================

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_team_players(
    self,
    team_id: int,
    season: int,
):
    """
    Synchronize players for a team.
    """

    from sports.services.players import PlayerService

    service = PlayerService()

    players = service.sync_players(
        team_id=team_id,
        season=season,
    )

    return {
        "team_id": team_id,
        "season": season,
        "players": len(players),
    }


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_player(
    self,
    player_id: int,
    season: int | None = None,
):
    """
    Synchronize one player.
    """

    from sports.services.players import PlayerService

    service = PlayerService()

    player = service.sync_player(
        player_id,
        season=season,
    )

    return {
        "player_id": player_id,
        "synced": player is not None,
    }

@shared_task(
    bind=True,
    autoretry_for=(),
    max_retries=0,
)
def refresh_live_match(self, match_id):
    from sports.services.live import LiveMatchService

    service = LiveMatchService()

    result = service.refresh_live_match_if_due(
        match_id
    )

    service.queue_live_detail_refreshes(
        match_id
    )

    return result

# ============================================================
# LIVE MATCH DETAILS
# ============================================================

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def refresh_live_match_events(self, match_id: int):

    from sports.services.live import LiveMatchService

    print(
        f"[CELERY WORKER] STARTED events refresh | Match: {match_id}",
        flush=True,
    )

    service = LiveMatchService()

    events = service.get_live_events_fresh(match_id)

    print(
        f"[CELERY WORKER] COMPLETED events refresh | "
        f"Match: {match_id} | Records: {len(events)}",
        flush=True,
    )

    return {
        "match_id": match_id,
        "type": "events",
        "records": len(events),
        "refreshed_at": timezone.now().isoformat(),
    }


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def refresh_live_match_statistics(self, match_id: int):

    from sports.services.live import LiveMatchService

    print(
        f"[CELERY WORKER] STARTED statistics refresh | Match: {match_id}",
        flush=True,
    )

    service = LiveMatchService()

    statistics = service.get_live_statistics_fresh(match_id)

    print(
        f"[CELERY WORKER] COMPLETED statistics refresh | "
        f"Match: {match_id} | Records: {len(statistics)}",
        flush=True,
    )

    return {
        "match_id": match_id,
        "type": "statistics",
        "records": len(statistics),
        "refreshed_at": timezone.now().isoformat(),
    }


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def refresh_live_match_lineups(self, match_id: int):

    from sports.services.live import LiveMatchService

    print(
        f"[CELERY WORKER] STARTED lineups refresh | Match: {match_id}",
        flush=True,
    )

    service = LiveMatchService()

    lineups = service.get_live_lineups_fresh(match_id)

    print(
        f"[CELERY WORKER] COMPLETED lineups refresh | "
        f"Match: {match_id} | Records: {len(lineups)}",
        flush=True,
    )

    return {
        "match_id": match_id,
        "type": "lineups",
        "records": len(lineups),
        "refreshed_at": timezone.now().isoformat(),
    }

@shared_task(
    bind=True,
    autoretry_for=(),
    max_retries=0,
)
def refresh_live_matches_global(self):
    """
    Globally refresh all live fixtures.

    One provider request retrieves the live fixture collection.
    Only active live-page viewers can trigger this refresh.
    """

    from sports.services.live import LiveMatchService
    from sports.services.cache import SportsCache

    # Do not refresh when nobody is watching.
    if not SportsCache.is_global_live_monitor_active():
        return {
            "refreshed": False,
            "reason": "no_active_monitor",
        }

    viewers = SportsCache.get_global_live_viewer_count()

    if viewers <= 0:
        return {
            "refreshed": False,
            "reason": "no_viewers",
        }

    # Check the refresh interval.
    if not SportsCache.is_global_live_refresh_due():
        return {
            "refreshed": False,
            "reason": "not_due",
        }

    # Acquire a single distributed global lock.
    lock_token = (
        SportsCache.acquire_global_live_refresh_lock()
    )

    if not lock_token:
        return {
            "refreshed": False,
            "reason": "locked",
        }

    try:
        # Recheck after acquiring the lock.
        if SportsCache.get_global_live_viewer_count() <= 0:
            return {
                "refreshed": False,
                "reason": "no_viewers",
            }

        if not SportsCache.is_global_live_refresh_due():
            return {
                "refreshed": False,
                "reason": "not_due",
            }

        service = LiveMatchService()

        if not service.provider.can_make_request(
            priority="live"
        ):
            return {
                "refreshed": False,
                "reason": "quota",
            }

        matches = service.sync_live_matches()

        # Record the refresh only after successful synchronization.
        SportsCache.set_global_live_last_refresh()

        return {
            "refreshed": True,
            "matches": len(matches),
            "viewers": viewers,
            "refreshed_at": timezone.now().isoformat(),
        }

    except Exception as exc:

        return {
            "refreshed": False,
            "reason": "provider_or_sync_error",
            "error": str(exc),
        }

    finally:
        SportsCache.release_global_live_refresh_lock(
            lock_token
        )

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_requested_fixtures(
    self,
    date_string: str,
    competition_id: int | None = None,
):
    from sports.services.matches import MatchService
    from sports.services.cache import SportsCache

    service = MatchService()

    try:
        if competition_id:
            matches = service.sync_matches(
                date_value=date_string,
                competition_id=competition_id,
            )
        else:
            matches = service.sync_matches(
                date_value=date_string,
            )

        return {
            "date": date_string,
            "competition_id": competition_id,
            "matches": len(matches),
        }

    finally:
        SportsCache.release_fixtures_sync_lock(
            date_string,
            competition_id,
        )