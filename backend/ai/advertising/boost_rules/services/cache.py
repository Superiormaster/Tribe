from django.core.cache import cache

from .constants import (
    BOOST_CACHE_KEY_PREFIX,
    BOOST_CAMPAIGN_CACHE_TTL_SECONDS,
    BOOST_DAILY_STATE_CACHE_TTL_SECONDS,
)


def boost_cache_get(key):
    return cache.get(key)


def boost_cache_set(key, value, timeout=None):
    if timeout is None:
        timeout = BOOST_CAMPAIGN_CACHE_TTL_SECONDS

    cache.set(key, value, timeout=timeout)


def boost_cache_delete(key):
    cache.delete(key)


def invalidate_boost_campaign_cache():
    """
    Invalidate the candidate cache.

    Call this after campaign state, schedule, budget, or approval
    changes. The versioned-key strategy can be added later if you
    need more granular invalidation.
    """
    # Django's cache API does not provide a portable delete-by-prefix.
    # Maintain the current candidate key explicitly when invalidating,
    # or use a versioned namespace shared across workers.
    cache.delete(f"{BOOST_CACHE_KEY_PREFIX}:version")


def get_boost_cache_version():
    key = f"{BOOST_CACHE_KEY_PREFIX}:version"

    version = cache.get(key)

    if version is None:
        cache.add(key, 1, timeout=None)
        version = cache.get(key, 1)

    return version


def bump_boost_cache_version():
    key = f"{BOOST_CACHE_KEY_PREFIX}:version"

    if not cache.add(key, 2, timeout=None):
        try:
            cache.incr(key)
        except ValueError:
            cache.set(key, 2, timeout=None)


def get_daily_state_cache_ttl():
    return BOOST_DAILY_STATE_CACHE_TTL_SECONDS