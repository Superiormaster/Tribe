from __future__ import annotations

import json
import uuid
from typing import Any
from django.utils import timezone
from django.forms.models import model_to_dict

from django.db import models
from django.core.cache import cache


class SportsCache:
    """
    Redis cache helper for Tribe Sports.

    PostgreSQL remains the source of truth.
    Redis only reduces database/provider load.
    """

    PREFIX = "sports"
    TTL_LIVE = 45
    TTL_LIVE_EVENTS = 45
    TTL_LIVE_STATS = 60
    TTL_LIVE_LINEUPS = 5 * 60
    TTL_LIVE_EVENTS_SYNC = 15 * 60
    TTL_LIVE_STATS_SYNC = 30 * 60
    TTL_LIVE_LINEUPS_SYNC = 60 * 60
    TTL_TODAY = 10 * 60
    TTL_FIXTURES = 60 * 60
    TTL_RESULTS = 60 * 60
    TTL_MATCH = 5 * 60
    TTL_COMPETITION = 24 * 60 * 60
    TTL_STANDINGS = 30 * 60
    TTL_TEAM = 24 * 60 * 60
    TTL_TEAM_MATCHES = 30 * 60
    TTL_TEAM_PLAYERS = 6 * 60 * 60
    TTL_PLAYER = 24 * 60 * 60
    TTL_PROVIDER_QUOTA = 60 * 60
    TTL_LIVE_MONITOR = 90
    LIVE_VIEWER_TTL = 90
    LIVE_REFRESH_LOCK_TTL = 30
    LIVE_EVENTS_REFRESH_LOCK_TTL = 30
    LIVE_STATS_REFRESH_LOCK_TTL = 30
    LIVE_LINEUPS_REFRESH_LOCK_TTL = 30
    TTL_CHALLENGE_FIXTURES = 10 * 60
    TTL_GLOBAL_LIVE_MONITOR = 90
    GLOBAL_LIVE_VIEWER_TTL = 90
    GLOBAL_LIVE_REFRESH_LOCK_TTL = 120
    HIGH_INTEREST_REFRESH = 2 * 60
    NORMAL_REFRESH = 5 * 60
    LOW_INTEREST_REFRESH = 10 * 60
    DETAIL_VIEWER_TTL = 90
    DETAIL_ENQUEUE_LOCK_TTL = 30
    
    DETAIL_REFRESH_INTERVALS = {
        "events": 60,
        "statistics": 120,
        "lineups": 300,
    }
  
    CATALOG_SYNC_PAGE_KEY = "sports:catalog:sync:page"
    CATALOG_SYNC_LOCK_KEY = "sports:catalog:sync:lock"
    FIXTURES_SYNC_LOCK_PREFIX = "sports:fixtures:sync"

    @classmethod
    def key(
        cls,
        *parts: Any,
    ) -> str:
        """
        Example:

            SportsCache.key(
                "match",
                123,
                "events",
            )

        becomes:

            sports:match:123:events
        """

        values = [
            str(part)
            for part in parts
            if part is not None
        ]

        return ":".join(
            [cls.PREFIX, *values]
        )

    @classmethod
    def get(
        cls,
        key: str,
        default=None,
    ):
        return cache.get(
            key,
            default,
        )

    @classmethod
    def set(
        cls,
        key: str,
        value: Any,
        timeout: int | None = None,
    ):
        cache.set(
            key,
            value,
            timeout=timeout,
        )

    @classmethod
    def delete(
        cls,
        key: str,
    ):
        cache.delete(key)

    @classmethod
    def delete_many(
        cls,
        keys: list[str],
    ):
        if not keys:
            return

        cache.delete_many(keys)

    @classmethod
    def get_json(
        cls,
        key: str,
        default=None,
    ):
        value = cache.get(key)

        if value is None:
            return default

        if isinstance(
            value,
            (dict, list),
        ):
            return value

        try:
            return json.loads(value)

        except (
            TypeError,
            ValueError,
            json.JSONDecodeError,
        ):
            return default

    @classmethod
    def set_json(
        cls,
        key: str,
        value: Any,
        timeout: int | None = None,
    ):
        cache.set(
            key,
            json.dumps(
                value,
                default=str,
            ),
            timeout=timeout,
        )

    @classmethod
    def acquire_fixtures_sync_lock(
        cls,
        date: str,
        competition_id=None,
        timeout=120,
    ):
        key = (
            f"{cls.FIXTURES_SYNC_LOCK_PREFIX}:"
            f"{date}:"
            f"{competition_id or 'all'}"
        )
    
        return cache.add(
            key,
            "1",
            timeout=timeout,
        )
    
    @classmethod
    def release_fixtures_sync_lock(
        cls,
        date: str,
        competition_id=None,
    ):
        key = (
            f"{cls.FIXTURES_SYNC_LOCK_PREFIX}:"
            f"{date}:"
            f"{competition_id or 'all'}"
        )
    
        cache.delete(key)

    @classmethod
    def live_monitor_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "live",
            "monitor",
            match_id,
        )
  
    @classmethod
    def mark_live_monitor(
        cls,
        match_id: int,
    ):
        cls.set(
            cls.live_monitor_key(match_id),
            True,
            cls.TTL_LIVE_MONITOR,
        )

    @classmethod
    def is_live_monitor_active(
        cls,
        match_id: int,
    ) -> bool:
        return bool(
            cls.get(
                cls.live_monitor_key(match_id)
            )
        )

    @classmethod
    def live_viewer_key(
        cls,
        match_id: int,
        viewer_id: str | int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "live",
            "viewer",
            viewer_id,
        )

    @classmethod
    def mark_live_viewer(
        cls,
        match_id: int,
        viewer_id: str | int,
    ) -> None:
        """
        Mark a user as actively watching a live match.

        The key automatically expires after LIVE_VIEWER_TTL
        seconds if the frontend stops sending heartbeats.
        """

        if not viewer_id:
            return

        cls.set(
            cls.live_viewer_key(
                match_id,
                viewer_id,
            ),
            "1",
            cls.LIVE_VIEWER_TTL,
        )

    @classmethod
    def get_live_viewer_count(
        cls,
        match_id: int,
    ) -> int:
        """
        Count currently active viewers.

        Viewer keys have individual TTLs, so expired viewers
        disappear automatically.

        Uses SCAN rather than KEYS so we do not block Redis.
        """

        pattern = cls.live_viewer_key(
            match_id,
            "*",
        )

        try:
            client = cache.client.get_client()

            count = 0

            for _key in client.scan_iter(
                match=pattern,
                count=100,
            ):
                count += 1

            return count

        except Exception:
            return 0

    @classmethod
    def remove_live_viewer(
        cls,
        match_id: int,
        viewer_id: str | int,
    ) -> None:
        if not viewer_id:
            return

        cls.delete(
            cls.live_viewer_key(
                match_id,
                viewer_id,
            )
        )

    @classmethod
    def clear_live_viewers(
        cls,
        match_id: int,
    ) -> None:
        """
        Immediately remove all active viewers for a match.

        Normally this is not necessary because viewer keys
        expire automatically.
        """

        pattern = cls.live_viewer_key(
            match_id,
            "*",
        )

        try:
            client = cache.client.get_client()

            keys = list(
                client.scan_iter(
                    match=pattern,
                    count=100,
                )
            )

            if keys:
                client.delete(*keys)

        except Exception:
            pass

    @classmethod
    def live_matches_key(
        cls,
    ) -> str:
        return cls.key(
            "matches",
            "live",
        )

    @classmethod
    def get_live_matches(
        cls,
    ):
        return cls.get_json(
            cls.live_matches_key()
        )

    @classmethod
    def set_live_matches(
        cls,
        matches: Any,
    ):
        cls.set_json(
            cls.live_matches_key(),
            matches,
            cls.TTL_LIVE,
        )

    @classmethod
    def upsert_live_match(cls, match_data):
        if not match_data:
            return
    
        match_id = (
            match_data.get("provider_id")
            or match_data.get("id")
        )
    
        if not match_id:
            return
    
        current = cls.get_live_matches()
    
        if current is None:
            current = []
    
        updated = False
    
        for index, match in enumerate(current):
            existing_id = (
                match.get("provider_id")
                or match.get("id")
            )
    
            if str(existing_id) == str(match_id):
                current[index] = match_data
                updated = True
                break
    
        if not updated:
            current.append(match_data)
    
        current.sort(
            key=lambda item: item.get(
                "kickoff_at"
            ) or ""
        )
    
        cls.set_live_matches(current)

    @classmethod
    def remove_live_match(cls, match_id):
        current = cls.get_live_matches()
    
        if not current:
            return
    
        filtered = []
    
        for match in current:
            existing_id = (
                match.get("provider_id")
                or match.get("id")
            )
    
            if str(existing_id) != str(match_id):
                filtered.append(match)
    
        cls.set_live_matches(filtered)

    @classmethod
    def live_match_key(cls, provider_match_id):
        return cls.key(
            "match",
            provider_match_id,
            "live",
        )
  
    @classmethod
    def live_events_key(cls, provider_match_id):
        return cls.key(
            "match",
            provider_match_id,
            "events",
        )

    @classmethod
    def _serialize_model_list(cls, objects):
        """
        Convert Django model objects into JSON-compatible
        dictionaries before storing them in Redis.
        """
        serialized = []
    
        for obj in objects:
            if isinstance(obj, dict):
                serialized.append(obj)
                continue
    
            if not isinstance(obj, models.Model):
                serialized.append(obj)
                continue
    
            data = model_to_dict(obj)
    
            data["id"] = obj.pk
    
            serialized.append(data)
    
        return serialized
  
    @classmethod
    def set_match_events(cls, match_id, events):
        cls.set_json(
            cls.match_events_key(match_id),
            cls._serialize_model_list(events),
            timeout=cls.TTL_LIVE_EVENTS,
        )

    @classmethod
    def live_stats_key(cls, provider_match_id):
        return cls.key(
            "match",
            provider_match_id,
            "stats",
        )
  
    @classmethod
    def live_lineups_key(cls, provider_match_id):
        return cls.key(
            "match",
            provider_match_id,
            "lineups",
        )

    @classmethod
    def clear_live_matches(
        cls,
    ):
        cls.delete(
            cls.live_matches_key()
        )

    @classmethod
    def _live_refresh_lock_key(
        cls,
        match_id: int,
    ) -> str:
        return (
            f"{cls.PREFIX}:live:"
            f"refresh-lock:{match_id}"
        )
  
    @classmethod
    def acquire_live_refresh_lock(
        cls,
        match_id: int,
    ) -> str | None:
        """
        Acquire a distributed lock for refreshing a live match.

        Returns a unique lock token when acquired.
        Returns None when another request already owns the lock.

        The lock prevents many simultaneous viewers from producing
        simultaneous API-Football requests for the same match.
        """

        key = cls._live_refresh_lock_key(match_id)

        token = uuid.uuid4().hex

        acquired = cache.add(
            key,
            token,
            timeout=cls.LIVE_REFRESH_LOCK_TTL,
        )

        if not acquired:
            return None

        return token

    @classmethod
    def release_live_refresh_lock(
        cls,
        match_id: int,
        token: str | None,
    ) -> None:
        """
        Release the refresh lock.

        Only delete the lock if the token still belongs to this
        request.
        """

        if not token:
            return

        key = cls._live_refresh_lock_key(match_id)

        current_token = cache.get(key)

        if current_token == token:
            cache.delete(key)

    @classmethod
    def _live_events_refresh_lock_key(
        cls,
        match_id: int,
    ) -> str:
        return (
            f"{cls.PREFIX}:live:"
            f"events-refresh-lock:{match_id}"
        )

    @classmethod
    def acquire_live_events_refresh_lock(
        cls,
        match_id: int,
    ) -> str | None:
        """
        Acquire a distributed lock for refreshing match events.

        Only one request can refresh events for a particular
        match at a time.
        """

        key = cls._live_events_refresh_lock_key(
            match_id
        )

        token = uuid.uuid4().hex

        acquired = cache.add(
            key,
            token,
            timeout=cls.LIVE_EVENTS_REFRESH_LOCK_TTL,
        )

        if not acquired:
            return None

        return token

    @classmethod
    def release_live_events_refresh_lock(
        cls,
        match_id: int,
        token: str | None,
    ) -> None:
        """
        Release the event refresh lock only if this request
        still owns it.
        """

        if not token:
            return

        key = cls._live_events_refresh_lock_key(
            match_id
        )

        current_token = cache.get(key)

        if current_token == token:
            cache.delete(key)

    @classmethod
    def get_catalog_sync_page(cls):
        value = cache.get(
            cls.CATALOG_SYNC_PAGE_KEY
        )
    
        try:
            return int(value or 1)
        except (TypeError, ValueError):
            return 1

    @classmethod
    def set_catalog_sync_page(
        cls,
        page: int,
    ):
        cache.set(
            cls.CATALOG_SYNC_PAGE_KEY,
            int(page),
            timeout=3 * 24 * 60 * 60,
        )

    @classmethod
    def reset_catalog_sync_page(cls):
        cache.set(
            cls.CATALOG_SYNC_PAGE_KEY,
            1,
            timeout=3 * 24 * 60 * 60,
        )

    @classmethod
    def acquire_catalog_sync_lock(
        cls,
        timeout=30,
    ):
        return cache.add(
            cls.CATALOG_SYNC_LOCK_KEY,
            "1",
            timeout=timeout,
        )

    @classmethod
    def release_catalog_sync_lock(cls):
        cache.delete(
            cls.CATALOG_SYNC_LOCK_KEY
        )

    @classmethod
    def match_events_sync_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "events",
            "sync",
        )

    @classmethod
    def set_match_events_sync_time(
        cls,
        match_id: int,
        value,
        timeout: int | None = None,
    ):
        cls.set(
            cls.match_events_sync_key(
                match_id
            ),
            value,
            timeout or cls.TTL_LIVE,
        )

    @classmethod
    def today_matches_key(
        cls,
        date: str,
    ) -> str:
        return cls.key(
            "matches",
            "today",
            date,
        )

    @classmethod
    def get_today_matches(
        cls,
        date: str,
    ):
        return cls.get_json(
            cls.today_matches_key(
                date
            )
        )

    @classmethod
    def set_today_matches(
        cls,
        date: str,
        matches: Any,
    ):
        cls.set_json(
            cls.today_matches_key(
                date
            ),
            matches,
            cls.TTL_TODAY,
        )

    @classmethod
    def fixtures_key(
        cls,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ) -> str:

        return cls.key(
            "fixtures",
            date or "all",
            competition_id or "all",
            page or 1,
        )

    @classmethod
    def get_fixtures(
        cls,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ):
        return cls.get_json(
            cls.fixtures_key(
                date,
                competition_id,
                page,
            )
        )

    @classmethod
    def set_fixtures(
        cls,
        fixtures: Any,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ):
        cls.set_json(
            cls.fixtures_key(
                date,
                competition_id,
                page,
            ),
            fixtures,
            cls.TTL_FIXTURES,
        )

    @classmethod
    def results_key(
        cls,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ) -> str:

        return cls.key(
            "results",
            date or "all",
            competition_id or "all",
            page or 1,
        )

    @classmethod
    def get_results(
        cls,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ):
        return cls.get_json(
            cls.results_key(
                date,
                competition_id,
                page,
            )
        )

    @classmethod
    def set_results(
        cls,
        results: Any,
        date: str | None = None,
        competition_id: int | None = None,
        page: int | None = None,
    ):
        cls.set_json(
            cls.results_key(
                date,
                competition_id,
                page,
            ),
            results,
            cls.TTL_RESULTS,
        )

    @classmethod
    def match_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
        )

    @classmethod
    def get_match(
        cls,
        match_id: int,
    ):
        return cls.get_json(
            cls.match_key(
                match_id
            )
        )

    @classmethod
    def set_match(
        cls,
        match_id: int,
        match: Any,
        timeout: int | None = None,
    ):
        cls.set_json(
            cls.match_key(
                match_id
            ),
            match,
            timeout or cls.TTL_MATCH,
        )

    @classmethod
    def match_events_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "events",
        )

    @classmethod
    def get_match_events(
        cls,
        match_id: int,
    ):
        return cls.get_json(
            cls.match_events_key(
                match_id
            )
        )

    @classmethod
    def get_match_events_sync_time(cls, provider_match_id):
        return cls.get(
            cls.key(
                "match",
                provider_match_id,
                "events",
                "sync",
            )
        )
  
    @classmethod
    def set_match_events_sync_time(
        cls,
        provider_match_id,
        value=None,
    ):
        if value is None:
            value = timezone.now().isoformat()
    
        cls.set(
            cls.key(
                "match",
                provider_match_id,
                "events",
                "sync",
            ),
            value,
            timeout=cls.TTL_LIVE_EVENTS_SYNC,
        )

    @classmethod
    def acquire_sync_lock(
        cls,
        resource,
        provider_id,
        ttl=30,
    ):
        key = cls.key(
            "sync",
            resource,
            provider_id,
        )
    
        token = uuid.uuid4().hex
    
        if cache.add(
            key,
            token,
            timeout=ttl,
        ):
            return token
    
        return None

    @classmethod
    def match_stats_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "stats",
        )

    @classmethod
    def get_match_stats(cls, match_id):
        return cls.get_json(cls.match_stats_key(match_id))

    @classmethod
    def set_match_stats(cls, match_id, statistics):
        cls.set_json(
            cls.match_stats_key(match_id),
            cls._serialize_model_list(statistics),
            timeout=cls.TTL_LIVE_STATS,
        )

    @classmethod
    def set_match_lineups(cls, match_id, lineups):
        cls.set_json(
            cls.match_lineups_key(match_id),
            cls._serialize_model_list(lineups),
            timeout=cls.TTL_LIVE_LINEUPS,
        )

    @classmethod
    def _live_stats_refresh_lock_key(
        cls,
        match_id: int,
    ) -> str:
        return (
            f"{cls.PREFIX}:live:"
            f"stats-refresh-lock:{match_id}"
        )

    @classmethod
    def acquire_live_stats_refresh_lock(
        cls,
        match_id: int,
    ) -> str | None:
        key = cls._live_stats_refresh_lock_key(
            match_id
        )

        token = uuid.uuid4().hex

        acquired = cache.add(
            key,
            token,
            timeout=cls.LIVE_STATS_REFRESH_LOCK_TTL,
        )

        if not acquired:
            return None

        return token

    @classmethod
    def release_live_stats_refresh_lock(
        cls,
        match_id: int,
        token: str | None,
    ) -> None:
        if not token:
            return

        key = cls._live_stats_refresh_lock_key(
            match_id
        )

        current_token = cache.get(key)

        if current_token == token:
            cache.delete(key)

    @classmethod
    def match_stats_sync_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "stats",
            "sync",
        )

    @classmethod
    def get_match_stats_sync_time(
        cls,
        match_id: int,
    ):
        return cls.get(
            cls.match_stats_sync_key(
                match_id
            )
        )

    @classmethod
    def set_match_stats_sync_time(
        cls,
        match_id: int,
        value: float,
    ):
        cls.set(
            cls.match_stats_sync_key(
                match_id
            ),
            value,
            cls.TTL_LIVE_STATS_SYNC,
        )

    @classmethod
    def match_lineups_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "lineups",
        )

    @classmethod
    def get_match_lineups(
        cls,
        match_id: int,
    ):
        return cls.get_json(
            cls.match_lineups_key(
                match_id
            )
        )

    @classmethod
    def set_match_lineups(
        cls,
        match_id: int,
        lineups: Any,
    ):
        cls.set_json(
            cls.match_lineups_key(
                match_id
            ),
            lineups,
            cls.TTL_LIVE_LINEUPS,
        )

    @classmethod
    def _live_lineups_refresh_lock_key(
        cls,
        match_id: int,
    ) -> str:
        return (
            f"{cls.PREFIX}:live:"
            f"lineups-refresh-lock:{match_id}"
        )

    @classmethod
    def acquire_live_lineups_refresh_lock(
        cls,
        match_id: int,
    ) -> str | None:
        key = cls._live_lineups_refresh_lock_key(
            match_id
        )

        token = uuid.uuid4().hex

        acquired = cache.add(
            key,
            token,
            timeout=cls.LIVE_LINEUPS_REFRESH_LOCK_TTL,
        )

        if not acquired:
            return None

        return token

    @classmethod
    def release_live_lineups_refresh_lock(
        cls,
        match_id: int,
        token: str | None,
    ) -> None:
        if not token:
            return

        key = cls._live_lineups_refresh_lock_key(
            match_id
        )

        current_token = cache.get(key)

        if current_token == token:
            cache.delete(key)

    @classmethod
    def match_lineups_sync_key(
        cls,
        match_id: int,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "lineups",
            "sync",
        )

    @classmethod
    def get_match_lineups_sync_time(
        cls,
        match_id: int,
    ):
        return cls.get(
            cls.match_lineups_sync_key(
                match_id
            )
        )

    @classmethod
    def set_match_lineups_sync_time(
        cls,
        match_id: int,
        value: float,
    ):
        cls.set(
            cls.match_lineups_sync_key(
                match_id
            ),
            value,
            cls.TTL_LIVE_LINEUPS_SYNC,
        )

    @classmethod
    def competition_key(
        cls,
        competition_id: int,
    ) -> str:
        return cls.key(
            "competition",
            competition_id,
        )

    @classmethod
    def get_competition(
        cls,
        competition_id: int,
    ):
        return cls.get_json(
            cls.competition_key(
                competition_id
            )
        )

    @classmethod
    def set_competition(
        cls,
        competition_id: int,
        competition: Any,
    ):
        cls.set_json(
            cls.competition_key(
                competition_id
            ),
            competition,
            cls.TTL_COMPETITION,
        )

    @classmethod
    def standings_key(
        cls,
        competition_id: int,
        season: int,
        group: int | None = None,
    ) -> str:

        return cls.key(
            "competition",
            competition_id,
            "standings",
            season,
            group or "all",
        )

    @classmethod
    def get_standings(
        cls,
        competition_id: int,
        season: int,
        group: int | None = None,
    ):
        return cls.get_json(
            cls.standings_key(
                competition_id,
                season,
                group,
            )
        )

    @classmethod
    def set_standings(
        cls,
        competition_id: int,
        season: int,
        standings: Any,
        group: int | None = None,
    ):
        cls.set_json(
            cls.standings_key(
                competition_id,
                season,
                group,
            ),
            standings,
            cls.TTL_STANDINGS,
        )

    @classmethod
    def team_key(
        cls,
        team_id: int,
    ) -> str:
        return cls.key(
            "team",
            team_id,
        )

    @classmethod
    def get_team(
        cls,
        team_id: int,
    ):
        return cls.get_json(
            cls.team_key(
                team_id
            )
        )

    @classmethod
    def set_team(
        cls,
        team_id: int,
        team: Any,
    ):
        cls.set_json(
            cls.team_key(
                team_id
            ),
            team,
            cls.TTL_TEAM,
        )

    @classmethod
    def team_matches_key(
        cls,
        team_id: int,
        page: int = 1,
    ) -> str:
        return cls.key(
            "team",
            team_id,
            "matches",
            page,
        )

    @classmethod
    def get_team_matches(
        cls,
        team_id: int,
        page: int = 1,
    ):
        return cls.get_json(
            cls.team_matches_key(
                team_id,
                page,
            )
        )

    @classmethod
    def set_team_matches(
        cls,
        team_id: int,
        matches: Any,
        page: int = 1,
    ):
        cls.set_json(
            cls.team_matches_key(
                team_id,
                page,
            ),
            matches,
            cls.TTL_TEAM_MATCHES,
        )

    @classmethod
    def team_players_key(
        cls,
        team_id: int,
        season: int | None = None,
    ) -> str:

        return cls.key(
            "team",
            team_id,
            "players",
            season or "current",
        )

    @classmethod
    def get_team_players(
        cls,
        team_id: int,
        season: int | None = None,
    ):
        return cls.get_json(
            cls.team_players_key(
                team_id,
                season,
            )
        )

    @classmethod
    def set_team_players(
        cls,
        team_id: int,
        players: Any,
        season: int | None = None,
    ):
        cls.set_json(
            cls.team_players_key(
                team_id,
                season,
            ),
            players,
            cls.TTL_TEAM_PLAYERS,
        )

    @classmethod
    def player_key(
        cls,
        player_id: int,
    ) -> str:
        return cls.key(
            "player",
            player_id,
        )

    @classmethod
    def get_player(
        cls,
        player_id: int,
    ):
        return cls.get_json(
            cls.player_key(
                player_id
            )
        )

    @classmethod
    def set_player(
        cls,
        player_id: int,
        player: Any,
    ):
        cls.set_json(
            cls.player_key(
                player_id
            ),
            player,
            cls.TTL_PLAYER,
        )

    @classmethod
    def provider_quota_key(cls) -> str:
        return cls.key(
            "provider",
            "quota",
        )
  
    @classmethod
    def get_provider_quota(cls):
        return cls.get_json(
            cls.provider_quota_key()
        )
  
    @classmethod
    def set_provider_quota(
        cls,
        remaining: int | None,
        limit: int | None,
        minute_remaining: int | None = None,
        minute_limit: int | None = None,
    ):
        cls.set_json(
            cls.provider_quota_key(),
            {
                "remaining": remaining,
                "limit": limit,
                "minute_remaining": minute_remaining,
                "minute_limit": minute_limit,
            },
            cls.TTL_PROVIDER_QUOTA,
        )
  
    @classmethod
    def invalidate_match(
        cls,
        match_id: int,
    ):
        """
        Clear all cached information belonging to
        one match.
        """

        cls.delete_many(
            [
                cls.match_key(match_id),

                cls.match_events_key(match_id),
                cls.match_events_sync_key(match_id),

                cls.match_stats_key(match_id),
                cls.match_stats_sync_key(match_id),

                cls.match_lineups_key(match_id),
                cls.match_lineups_sync_key(match_id),
            ]
        )

    @classmethod
    def invalidate_team(
        cls,
        team_id: int,
    ):
        """
        Clear team-related caches.
        """

        cls.delete_many(
            [
                cls.team_key(
                    team_id
                ),
                cls.team_matches_key(
                    team_id
                ),
                cls.team_players_key(
                    team_id
                ),
            ]
        )

    @classmethod
    def invalidate_competition(
        cls,
        competition_id: int,
        season: int | None = None,
    ):
        keys = [
            cls.competition_key(
                competition_id
            )
        ]

        if season is not None:
            keys.append(
                cls.standings_key(
                    competition_id,
                    season,
                )
            )

        cls.delete_many(keys)
  
    @classmethod
    def provider_usage_key(
        cls,
        provider: str,
        date: str,
    ) -> str:
        return cls.key(
            "provider",
            provider,
            "usage",
            date,
        )
    
    @classmethod
    def get_provider_usage(
        cls,
        provider: str,
        date: str,
    ):
        return cls.get_json(
            cls.provider_usage_key(
                provider,
                date,
            )
        )
    
    @classmethod
    def set_provider_usage(
        cls,
        provider: str,
        date: str,
        usage: dict,
    ):
        cls.set_json(
            cls.provider_usage_key(
                provider,
                date,
            ),
            usage,
            timeout=48 * 60 * 60,
        )

    @classmethod
    def challenge_fixtures_key(
        cls,
        date=None,
        competition_id=None,
    ):
        return cls.key(
            "challenge",
            "fixtures",
            date or "all",
            competition_id or "all",
        )
  
    @classmethod
    def get_challenge_fixtures(
        cls,
        date=None,
        competition_id=None,
    ):
        return cls.get_json(
            cls.challenge_fixtures_key(
                date=date,
                competition_id=competition_id,
            )
        )
  
    @classmethod
    def set_challenge_fixtures(
        cls,
        fixtures,
        date=None,
        competition_id=None,
    ):
        return cls.set_json(
            cls.challenge_fixtures_key(
                date=date,
                competition_id=competition_id,
            ),
            fixtures,
            cls.TTL_CHALLENGE_FIXTURES,
        )

    # ============================================================
    # GLOBAL LIVE MATCH MONITORING
    # ============================================================

    @classmethod
    def global_live_monitor_key(cls):
        return cls.key(
            "live",
            "global",
            "monitor",
        )
  
    @classmethod
    def global_live_viewer_key(
        cls,
        viewer_id: str,
    ):
        return cls.key(
            "live",
            "global",
            "viewer",
            viewer_id,
        )
  
    @classmethod
    def mark_global_live_monitor(cls):
        cls.set(
            cls.global_live_monitor_key(),
            True,
            cls.TTL_GLOBAL_LIVE_MONITOR,
        )
  
    @classmethod
    def is_global_live_monitor_active(cls):
        return bool(
            cls.get(
                cls.global_live_monitor_key()
            )
        )
  
    @classmethod
    def mark_global_live_viewer(
        cls,
        viewer_id: str,
    ):
        if not viewer_id:
            return
    
        cls.set(
            cls.global_live_viewer_key(viewer_id),
            "1",
            cls.GLOBAL_LIVE_VIEWER_TTL,
        )
    
        cls.mark_global_live_monitor()
  
    @classmethod
    def remove_global_live_viewer(
        cls,
        viewer_id: str,
    ):
        if not viewer_id:
            return
    
        cls.delete(
            cls.global_live_viewer_key(viewer_id)
        )
  
    @classmethod
    def get_global_live_viewer_count(cls) -> int:
        """
        Count viewers currently watching the global live-match page.
    
        Each viewer key expires automatically after the heartbeat
        timeout.
        """
    
        pattern = cls.global_live_viewer_key("*")
    
        try:
            client = cache.client.get_client()
    
            count = 0
    
            for _ in client.scan_iter(
                match=pattern,
                count=100,
            ):
                count += 1
    
            return count
    
        except Exception:
            # Fail closed: do not trigger provider requests
            # if viewer presence cannot be established.
            return 0

    # ============================================================
    # GLOBAL LIVE REFRESH LOCK
    # ============================================================
    
    @classmethod
    def global_live_refresh_lock_key(cls):
        return cls.key(
            "live",
            "global",
            "refresh-lock",
        )
  
    @classmethod
    def acquire_global_live_refresh_lock(cls):
        token = uuid.uuid4().hex
    
        acquired = cache.add(
            cls.global_live_refresh_lock_key(),
            token,
            timeout=cls.GLOBAL_LIVE_REFRESH_LOCK_TTL,
        )
    
        return token if acquired else None
  
    @classmethod
    def release_global_live_refresh_lock(
        cls,
        token: str | None,
    ):
        if not token:
            return
    
        key = cls.global_live_refresh_lock_key()
    
        current_token = cache.get(key)
    
        if current_token == token:
            cache.delete(key)
  
    # ============================================================
    # GLOBAL LIVE REFRESH TIMESTAMP
    # ============================================================
    
    @classmethod
    def global_live_last_refresh_key(cls):
        return cls.key(
            "live",
            "global",
            "last-refresh",
        )
  
    @classmethod
    def get_global_live_last_refresh(cls):
        return cls.get(
            cls.global_live_last_refresh_key()
        )
  
    @classmethod
    def set_global_live_last_refresh(cls):
        cls.set(
            cls.global_live_last_refresh_key(),
            timezone.now().timestamp(),
            timeout=24 * 60 * 60,
        )
  
    @classmethod
    def get_global_live_refresh_interval(cls):
        viewers = cls.get_global_live_viewer_count()
    
        if viewers >= 5:
            return cls.HIGH_INTEREST_REFRESH
    
        if viewers >= 2:
            return cls.NORMAL_REFRESH
    
        if viewers == 1:
            return cls.LOW_INTEREST_REFRESH
    
        return None
  
    @classmethod
    def is_global_live_refresh_due(cls):
        if not cls.is_global_live_monitor_active():
            return False
    
        interval = cls.get_global_live_refresh_interval()
    
        if interval is None:
            return False
    
        last_refresh = cls.get_global_live_last_refresh()
    
        if last_refresh is None:
            return True
    
        try:
            elapsed = (
                timezone.now().timestamp()
                - float(last_refresh)
            )
        except (TypeError, ValueError):
            return True
    
        return elapsed >= interval
  
    @classmethod
    def has_global_live_viewers(cls) -> bool:
        if not cls.is_global_live_monitor_active():
            return False
    
        return cls.get_global_live_viewer_count() > 0

    # ============================================================
    # MATCH DETAIL VIEWERS
    # ============================================================
    
    @classmethod
    def detail_viewer_key(
        cls,
        match_id: int,
        category: str,
        viewer_id: str,
    ) -> str:
        return cls.key(
            "match",
            match_id,
            "details",
            category,
            "viewer",
            viewer_id,
        )

    @classmethod
    def mark_detail_viewer(
        cls,
        match_id: int,
        category: str,
        viewer_id: str,
    ) -> bool:
        if (
            not viewer_id
            or category not in cls.DETAIL_REFRESH_INTERVALS
        ):
            return False
    
        cls.set(
            cls.detail_viewer_key(
                match_id,
                category,
                viewer_id,
            ),
            "1",
            cls.DETAIL_VIEWER_TTL,
        )
    
        return True
  
    @classmethod
    def remove_detail_viewer(
        cls,
        match_id: int,
        category: str,
        viewer_id: str,
    ) -> None:
        if not viewer_id:
            return
    
        cls.delete(
            cls.detail_viewer_key(
                match_id,
                category,
                viewer_id,
            )
        )
    
    
    @classmethod
    def get_detail_viewer_count(
        cls,
        match_id: int,
        category: str,
    ) -> int:
        if category not in cls.DETAIL_REFRESH_INTERVALS:
            return 0
    
        pattern = cls.detail_viewer_key(
            match_id,
            category,
            "*",
        )
    
        try:
            client = cache.client.get_client()
    
            return sum(
                1
                for _ in client.scan_iter(
                    match=pattern,
                    count=100,
                )
            )
    
        except Exception:
            return 0
  
    @classmethod
    def has_detail_viewers(
        cls,
        match_id: int,
        category: str,
    ) -> bool:
        return (
            cls.get_detail_viewer_count(
                match_id,
                category,
            ) > 0
        )
  
    # ============================================================
    # DETAIL TASK ENQUEUE DEDUPLICATION
    # ============================================================
    
    @classmethod
    def acquire_detail_enqueue_lock(
        cls,
        match_id: int,
        category: str,
    ) -> bool:
        key = cls.key(
            "match",
            match_id,
            "details",
            category,
            "enqueue-lock",
        )
    
        return cache.add(
            key,
            "1",
            timeout=cls.DETAIL_ENQUEUE_LOCK_TTL,
        )
  
    @classmethod
    def release_detail_enqueue_lock(
        cls,
        match_id: int,
        category: str,
    ) -> None:
        key = cls.key(
            "match",
            match_id,
            "details",
            category,
            "enqueue-lock",
        )
    
        cls.delete(key)