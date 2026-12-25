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
def refresh_live_matches_global(self, force: bool = False):
    """
    Globally refresh all live fixtures.
    
    One provider request retrieves the live fixture collection.
    
    force=True:
        Forces an immediate refresh when a new monitoring
        session starts, regardless of the previous refresh time.
    
    force=False:
        Respects the viewer-based refresh intervals.
    """
    
    from sports.services.live import LiveMatchService
    from sports.services.cache import SportsCache
    
    # --------------------------------------------------
    # 1. Check that global monitoring is active.
    # --------------------------------------------------
    
    if not SportsCache.is_global_live_monitor_active():
        return {
            "refreshed": False,
            "reason": "no_active_monitor",
        }
    
    viewers = SportsCache.get_global_live_viewer_count()
    print("Viewer", viewers)
    
    if viewers <= 0:
        return {
            "refreshed": False,
            "reason": "no_viewers",
        }
    
    # --------------------------------------------------
    # 2. Respect refresh intervals unless forced.
    # --------------------------------------------------
    
    if not force and not SportsCache.is_global_live_refresh_due():
        return {
            "refreshed": False,
            "reason": "not_due",
        }
    
    # --------------------------------------------------
    # 3. Acquire distributed refresh lock.
    # --------------------------------------------------
    
    lock_token = SportsCache.acquire_global_live_refresh_lock()
    print('lock_token', lock_token)
    
    if not lock_token:
        return {
            "refreshed": False,
            "reason": "locked",
        }
    
    try:
    
        # --------------------------------------------------
        # 4. Recheck monitoring and viewers after locking.
        # --------------------------------------------------
    
        if not SportsCache.is_global_live_monitor_active():
            return {
                "refreshed": False,
                "reason": "no_active_monitor",
            }
    
        viewers = SportsCache.get_global_live_viewer_count()
        print("viewers", viewers)
    
        if viewers <= 0:
            return {
                "refreshed": False,
                "reason": "no_viewers",
            }
    
        # Another worker may have completed the refresh
        # while this task was waiting for the lock.
        if not force and not SportsCache.is_global_live_refresh_due():
            return {
                "refreshed": False,
                "reason": "not_due",
            }
    
        # --------------------------------------------------
        # 5. Check provider request quota.
        # --------------------------------------------------
    
        service = LiveMatchService()
        print("service", service)
    
        if not service.provider.can_make_request(
            priority="live"
        ):
            return {
                "refreshed": False,
                "reason": "quota",
            }
    
        # --------------------------------------------------
        # 6. Synchronize live matches.
        # --------------------------------------------------
    
        matches = service.sync_live_matches()
        print("Matches", matches)
    
        # --------------------------------------------------
        # 7. Record successful refresh.
        # --------------------------------------------------
    
        SportsCache.set_global_live_last_refresh()
    
        print(
            "[GLOBAL LIVE MATCHES] Refresh completed | "
            f"Matches: {len(matches)} | "
            f"Viewers: {viewers} | "
            f"Forced: {force}",
            flush=True,
        )
    
        return {
            "refreshed": True,
            "matches": len(matches),
            "viewers": viewers,
            "forced": force,
            "refreshed_at": timezone.now().isoformat(),
        }
    
    except Exception as exc:
    
        print(
            "[GLOBAL LIVE MATCHES] Refresh failed | "
            f"Error: {str(exc)}",
            flush=True,
        )
    
        return {
            "refreshed": False,
            "reason": "provider_or_sync_error",
            "error": str(exc),
        }
    
    finally:
    
        SportsCache.release_global_live_refresh_lock(
            lock_token
        )

# ============================================================
# SCHEDULED GLOBAL LIVE MATCH REFRESH
# ============================================================

@shared_task(
    bind=True,
    autoretry_for=(),
    max_retries=0,
)
def scheduled_live_matches_refresh(self):
    """
    Scheduled global live-match synchronization.

    The external Cron Job triggers this task every 5 minutes.

    The backend decides whether an API request is necessary.

    Rules:
        - Only refresh around expected match times.
        - Begin checking 5 minutes before kickoff.
        - Include matches expected to finish within 3 hours.
        - Wait 15 minutes between scheduled provider requests.
        - Maximum 48 scheduled live requests per Lagos day.
        - Do not compete with active viewer-based monitoring.
        - Never automatically retry provider requests.
    """

    from datetime import datetime, time, timedelta

    from django.core.cache import cache
    from django.db.models import Q

    from sports.models import Match
    from sports.services.cache import SportsCache
    from sports.services.live import LiveMatchService

    # --------------------------------------------------
    # CONFIGURATION
    # --------------------------------------------------

    REFRESH_INTERVAL_SECONDS = 15 * 60

    MAX_DAILY_LIVE_REQUESTS = 75

    KICKOFF_LOOKAHEAD_MINUTES = 5

    EXPECTED_MATCH_DURATION_HOURS = 3

    LOCK_TIMEOUT_SECONDS = 180

    now = timezone.now()
    local_now = timezone.localtime(now)
    local_date = timezone.localdate()

    # --------------------------------------------------
    # 1. Do not compete with active viewer monitoring.
    # --------------------------------------------------

    if SportsCache.is_global_live_monitor_active():

        return {
            "refreshed": False,
            "reason": "viewer_monitor_active",
            "provider_requests": 0,
        }

    # --------------------------------------------------
    # 2. Check whether any matches are near their
    #    expected playing window.
    # --------------------------------------------------

    earliest_kickoff = (
        now - timedelta(
            hours=EXPECTED_MATCH_DURATION_HOURS
        )
    )

    latest_kickoff = (
        now + timedelta(
            minutes=KICKOFF_LOOKAHEAD_MINUTES
        )
    )

    qualifying_matches = Match.objects.filter(
        kickoff_at__gte=earliest_kickoff,
        kickoff_at__lte=latest_kickoff,
        is_finished=False,
        is_postponed=False,
    ).exclude(
        status_short__in=[
            "FT",
            "AET",
            "PEN",
            "CANC",
            "PST",
            "ABD",
            "AWD",
            "WO",
        ]
    )

    if not qualifying_matches.exists():

        return {
            "refreshed": False,
            "reason": "no_matches_near_kickoff",
            "provider_requests": 0,
        }

    # --------------------------------------------------
    # 3. Build daily quota and refresh cache keys.
    # --------------------------------------------------

    quota_key = SportsCache.key(
        "live",
        "scheduled",
        "daily-requests",
        local_date.isoformat(),
    )

    last_refresh_key = SportsCache.key(
        "live",
        "scheduled",
        "last-refresh",
    )

    lock_key = SportsCache.key(
        "live",
        "scheduled",
        "refresh-lock",
    )

    # Calculate seconds remaining until Lagos midnight.

    tomorrow = local_date + timedelta(days=1)

    midnight = timezone.make_aware(
        datetime.combine(
            tomorrow,
            time.min,
        ),
        timezone.get_current_timezone(),
    )

    seconds_until_midnight = max(
        60,
        int((midnight - local_now).total_seconds()),
    )

    # --------------------------------------------------
    # 4. Check the 15-minute refresh interval.
    # --------------------------------------------------

    last_refresh = cache.get(
        last_refresh_key
    )

    if last_refresh:

        elapsed = (
            now.timestamp() - float(last_refresh)
        )

        if elapsed < REFRESH_INTERVAL_SECONDS:

            return {
                "refreshed": False,
                "reason": "refresh_interval_not_reached",
                "seconds_remaining": int(
                    REFRESH_INTERVAL_SECONDS - elapsed
                ),
                "provider_requests": 0,
            }

    # --------------------------------------------------
    # 5. Acquire a distributed lock.
    # --------------------------------------------------

    lock_token = str(self.request.id)

    if not cache.add(
        lock_key,
        lock_token,
        timeout=LOCK_TIMEOUT_SECONDS,
    ):

        return {
            "refreshed": False,
            "reason": "already_running",
            "provider_requests": 0,
        }

    try:

        # --------------------------------------------------
        # 6. Recheck conditions after acquiring the lock.
        # --------------------------------------------------

        if SportsCache.is_global_live_monitor_active():

            return {
                "refreshed": False,
                "reason": "viewer_monitor_active",
                "provider_requests": 0,
            }

        last_refresh = cache.get(
            last_refresh_key
        )

        if last_refresh:

            elapsed = (
                timezone.now().timestamp()
                - float(last_refresh)
            )

            if elapsed < REFRESH_INTERVAL_SECONDS:

                return {
                    "refreshed": False,
                    "reason": "refresh_interval_not_reached",
                    "provider_requests": 0,
                }

        if not qualifying_matches.exists():

            return {
                "refreshed": False,
                "reason": "no_matches_near_kickoff",
                "provider_requests": 0,
            }

        # --------------------------------------------------
        # 7. Check the daily scheduled request allowance.
        # --------------------------------------------------

        cache.add(
            quota_key,
            0,
            timeout=seconds_until_midnight,
        )

        daily_requests = int(
            cache.get(quota_key, 0)
        )

        if daily_requests >= MAX_DAILY_LIVE_REQUESTS:

            return {
                "refreshed": False,
                "reason": "daily_live_request_limit",
                "daily_requests": daily_requests,
                "daily_limit": MAX_DAILY_LIVE_REQUESTS,
                "provider_requests": 0,
            }

        # --------------------------------------------------
        # 8. Check the provider's own quota.
        # --------------------------------------------------

        service = LiveMatchService()

        if not service.provider.can_make_request(
            priority="live"
        ):

            return {
                "refreshed": False,
                "reason": "provider_quota",
                "provider_requests": 0,
            }

        # --------------------------------------------------
        # 9. Reserve one scheduled provider request.
        #
        # Count attempts, including failed attempts,
        # because the provider may still charge quota.
        # --------------------------------------------------

        cache.incr(
            quota_key,
            1,
        )

        # Record the attempt before calling the provider.
        # This prevents repeated calls after failures.

        cache.set(
            last_refresh_key,
            timezone.now().timestamp(),
            timeout=60 * 60 * 24 * 2,
        )

        # --------------------------------------------------
        # 10. Synchronize the complete live fixture list.
        #
        # This should make one global provider request,
        # not one request for every match.
        # --------------------------------------------------

        matches = service.sync_live_matches()

        print(
            "[SCHEDULED LIVE MATCHES] Refresh completed | "
            f"Matches: {len(matches)} | "
            f"Daily requests: {cache.get(quota_key, 0)}/"
            f"{MAX_DAILY_LIVE_REQUESTS}",
            flush=True,
        )

        return {
            "refreshed": True,
            "matches": len(matches),
            "daily_requests": int(
                cache.get(quota_key, 0)
            ),
            "daily_limit": MAX_DAILY_LIVE_REQUESTS,
            "provider_requests": 1,
            "refreshed_at": timezone.now().isoformat(),
        }

    except Exception as exc:

        print(
            "[SCHEDULED LIVE MATCHES] Refresh failed | "
            f"Error: {str(exc)}",
            flush=True,
        )

        return {
            "refreshed": False,
            "reason": "provider_or_sync_error",
            "error": str(exc),
            "provider_requests": 1,
        }

    finally:

        # Only release the lock if this task still owns it.
        if cache.get(lock_key) == lock_token:
            cache.delete(lock_key)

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

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def sync_sports_fixtures(
    self,
    mode: str,
    days: int = 1,
):
    """
    Synchronize scheduled football fixtures.

    Modes:
        today
        upcoming
        recent_results

    Executed by Celery worker, not the HTTP request.
    """

    from datetime import timedelta

    from sports.services.matches import MatchService

    if mode not in {
        "today",
        "upcoming",
        "recent_results",
    }:
        raise ValueError(
            f"Unsupported sports synchronization mode: {mode}"
        )

    if days < 1:
        raise ValueError(
            "days must be at least 1."
        )

    sync_date = get_sports_sync_date()

    service = MatchService()

    dates = []

    if mode == "today":
        dates = [sync_date]

    elif mode == "upcoming":
        dates = [
            sync_date + timedelta(days=offset)
            for offset in range(1, days + 1)
        ]

    elif mode == "recent_results":
        dates = [
            sync_date - timedelta(days=1),
            sync_date,
        ]

    total_matches = 0
    results = []

    for current_date in dates:

        matches = service.sync_matches(
            date_value=current_date,
        )

        count = len(matches)

        total_matches += count

        results.append({
            "date": current_date.isoformat(),
            "matches": count,
        })
        print("results", results)

    return {
        "mode": mode,
        "total_matches": total_matches,
        "dates": results,
        "completed_at": timezone.now().isoformat(),
    }