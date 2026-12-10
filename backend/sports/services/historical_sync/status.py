from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from sports.services.cache import SportsCache


class HistoricalSyncStatus:

    CATEGORIES = (
        "events",
        "statistics",
        "lineups",
    )

    TTL = 8 * 24 * 60 * 60

    @classmethod
    def _key(cls, match_id: int, category: str) -> str:
        return SportsCache.key(
            "historical",
            "match",
            match_id,
            category,
            "status",
        )

    @classmethod
    def is_completed(
        cls,
        match_id: int,
        category: str,
    ) -> bool:

        return bool(
            SportsCache.get(
                cls._key(match_id, category)
            )
        )

    @classmethod
    def mark_completed(
        cls,
        match_id: int,
        category: str,
    ) -> None:

        SportsCache.set(
            cls._key(match_id, category),
            timezone.now().isoformat(),
            timeout=cls.TTL,
        )

    @classmethod
    def clear(
        cls,
        match_id: int,
        category: str | None = None,
    ) -> None:

        categories = (
            [category]
            if category
            else cls.CATEGORIES
        )

        for item in categories:
            SportsCache.delete(
                cls._key(match_id, item)
            )

    @classmethod
    def get_status(cls, match_id: int) -> dict:

        return {
            category: cls.is_completed(
                match_id,
                category,
            )
            for category in cls.CATEGORIES
        }