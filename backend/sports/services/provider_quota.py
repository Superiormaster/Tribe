from __future__ import annotations

import time
import uuid

import redis

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from sports.models import SportsProviderUsage
from sports.services.cache import SportsCache


redis_client = redis.from_url(
    settings.REDIS_URL,
    decode_responses=True,
)


class SportsProviderQuotaService:

    DEFAULT_INTERNAL_LIMIT = 100
    DEFAULT_PER_MINUTE_LIMIT = 10

    INTERNAL_DAILY_LIMIT = getattr(
        settings,
        "SPORTS_INTERNAL_DAILY_LIMIT",
        DEFAULT_INTERNAL_LIMIT,
    )

    RATE_LIMIT_WINDOW = 60

    PRIORITY_RESERVES = {
        "critical": 0,
        "live": 5,
        "essential": 10,
        "normal": 20,
        "low": 30,
    }

    @classmethod
    def _today(cls):
        return timezone.localdate()

    # ==========================================================
    # DATABASE DAILY QUOTA
    # ==========================================================

    @classmethod
    def get_usage(cls, provider):

        today = cls._today()

        usage, _ = SportsProviderUsage.objects.get_or_create(
            provider=provider,
            date=today,
            defaults={
                "internal_limit": cls.INTERNAL_DAILY_LIMIT,
                "request_count": 0,
            },
        )

        return usage

    @classmethod
    def can_request(
        cls,
        provider,
        *,
        priority="normal",
    ) -> bool:

        reserve = cls.PRIORITY_RESERVES.get(
            priority,
            cls.PRIORITY_RESERVES["normal"],
        )

        usage = cls.get_usage(provider)

        return (
            usage.request_count + 1 + reserve
            <= usage.internal_limit
        )

    # ==========================================================
    # REDIS GLOBAL RATE LIMIT
    # ==========================================================

    @classmethod
    def _rate_limit_key(cls, provider):

        return f"tribe:sports:rate:{provider}"

    @classmethod
    def get_provider_per_minute_limit(cls):

        return int(
            getattr(
                settings,
                "SPORTS_PROVIDER_PER_MINUTE_LIMIT",
                cls.DEFAULT_PER_MINUTE_LIMIT,
            )
        )

    @classmethod
    def _reserve_provider_slot(cls, provider) -> int:
        """
        Atomically reserves a request slot in Redis.

        Returns:
            0  -> slot successfully reserved
            >0 -> milliseconds to wait before retrying
        """

        limit = cls.get_provider_per_minute_limit()

        if limit <= 0:
            raise ValueError(
                "SPORTS_PROVIDER_PER_MINUTE_LIMIT must be greater than zero."
            )

        key = cls._rate_limit_key(provider)

        token = uuid.uuid4().hex

        script = """
        local key = KEYS[1]

        local limit = tonumber(ARGV[1])
        local window_ms = tonumber(ARGV[2])
        local token = ARGV[3]

        local redis_time = redis.call("TIME")

        local now_ms =
            tonumber(redis_time[1]) * 1000
            + math.floor(
                tonumber(redis_time[2]) / 1000
            )

        local window_start = now_ms - window_ms

        redis.call(
            "ZREMRANGEBYSCORE",
            key,
            "-inf",
            window_start
        )

        local count = redis.call("ZCARD", key)

        if count < limit then

            redis.call(
                "ZADD",
                key,
                now_ms,
                token
            )

            redis.call(
                "EXPIRE",
                key,
                120
            )

            return 0
        end

        local oldest = redis.call(
            "ZRANGE",
            key,
            0,
            0,
            "WITHSCORES"
        )

        if #oldest < 2 then
            return 100
        end

        local oldest_time = tonumber(oldest[2])

        local wait_ms =
            oldest_time + window_ms - now_ms + 10

        if wait_ms < 10 then
            wait_ms = 10
        end

        return wait_ms
        """

        return int(
            redis_client.eval(
                script,
                1,
                key,
                limit,
                cls.RATE_LIMIT_WINDOW * 1000,
                token,
            )
        )

    @classmethod
    def allow_provider_request(cls, provider) -> bool:
        """
        Compatibility method.

        True means a slot has been reserved.
        False means the caller must wait.
        """

        return (
            cls._reserve_provider_slot(provider) == 0
        )

    @classmethod
    def get_provider_request_count(cls, provider):

        key = cls._rate_limit_key(provider)

        now = time.time()

        window_start = (
            now - cls.RATE_LIMIT_WINDOW
        )

        redis_client.zremrangebyscore(
            key,
            "-inf",
            window_start,
        )

        return int(
            redis_client.zcard(key)
        )

    # ==========================================================
    # RESERVE REQUEST
    # ==========================================================

    @classmethod
    def reserve_request(
        cls,
        provider,
        *,
        priority="normal",
    ) -> bool:
        """
        Waits for a global Redis request slot.

        Daily quota is checked before waiting and reserved
        only after a Redis slot has been acquired.
        """

        while True:

            # Check daily quota before waiting.
            if not cls.can_request(
                provider,
                priority=priority,
            ):
                return False

            # Atomically reserve a global Redis slot.
            wait_ms = cls._reserve_provider_slot(
                provider
            )

            if wait_ms > 0:

                wait_seconds = wait_ms / 1000

                print(
                    f"\n⏳ SPORTS API RATE LIMIT"
                )

                print(
                    f"Provider: {provider}"
                )

                print(
                    f"Waiting {wait_seconds:.2f} seconds "
                    f"for the next request slot..."
                )

                time.sleep(wait_seconds)

                continue

            # A Redis slot is now reserved.
            # Lock and verify the daily quota again.
            with transaction.atomic():

                today = cls._today()

                reserve = cls.PRIORITY_RESERVES.get(
                    priority,
                    cls.PRIORITY_RESERVES["normal"],
                )

                usage, _ = (
                    SportsProviderUsage.objects
                    .select_for_update()
                    .get_or_create(
                        provider=provider,
                        date=today,
                        defaults={
                            "internal_limit":
                                cls.INTERNAL_DAILY_LIMIT,
                            "request_count": 0,
                        },
                    )
                )

                if (
                    usage.request_count
                    + 1
                    + reserve
                    > usage.internal_limit
                ):
                    return False

                usage.request_count += 1

                usage.last_request_at = timezone.now()

                usage.save(
                    update_fields=[
                        "request_count",
                        "last_request_at",
                    ]
                )

                cls._cache_usage(
                    provider=provider,
                    usage=usage,
                    today=today,
                )

                return True

    # ==========================================================
    # PROVIDER-REPORTED QUOTA
    # ==========================================================

    @classmethod
    @transaction.atomic
    def update_provider_quota(
        cls,
        provider,
        *,
        provider_remaining=None,
        provider_limit=None,
    ):

        today = cls._today()

        usage, _ = (
            SportsProviderUsage.objects
            .select_for_update()
            .get_or_create(
                provider=provider,
                date=today,
                defaults={
                    "internal_limit":
                        cls.INTERNAL_DAILY_LIMIT,
                    "request_count": 0,
                },
            )
        )

        update_fields = []

        if provider_remaining is not None:

            usage.last_remaining = provider_remaining

            update_fields.append("last_remaining")

        if provider_limit is not None:

            usage.provider_limit = provider_limit

            update_fields.append("provider_limit")

        if update_fields:

            usage.save(
                update_fields=update_fields
            )

        cls._cache_usage(
            provider=provider,
            usage=usage,
            today=today,
        )

        return usage

    # ==========================================================
    # CACHE
    # ==========================================================

    @classmethod
    def _cache_usage(
        cls,
        *,
        provider,
        usage,
        today,
    ):

        SportsCache.set_provider_usage(
            provider=provider,
            date=str(today),
            usage={
                "request_count": usage.request_count,

                "internal_limit": usage.internal_limit,

                "remaining_internal": max(
                    usage.internal_limit
                    - usage.request_count,
                    0,
                ),

                "provider_remaining":
                    usage.last_remaining,

                "provider_limit":
                    usage.provider_limit,

                "provider_minute_count":
                    cls.get_provider_request_count(
                        provider
                    ),

                "provider_minute_limit":
                    cls.get_provider_per_minute_limit(),
            },
        )