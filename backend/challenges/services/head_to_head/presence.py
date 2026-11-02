# challenges/services/head_to_head/presence.py

import time

import redis
from django.conf import settings


redis_client = redis.from_url(
    settings.REDIS_URL,
    decode_responses=True,
)


class HeadToHeadPresence:
    """
    Temporary online presence for Tribe Duels.

    Redis presence is only an indication that the user
    recently connected/heartbeated.

    It is NOT authoritative match state.
    """

    KEY_PREFIX = "tribe:duel:presence"

    # User is considered recently online for 30 seconds.
    TTL = 30

    @classmethod
    def _key(cls, user_id):
        return f"{cls.KEY_PREFIX}:{user_id}"

    @classmethod
    def mark_online(cls, user_id):
        if not user_id:
            raise ValueError(
                "user_id is required."
            )

        key = cls._key(user_id)

        now = int(time.time())

        redis_client.hset(
            key,
            mapping={
                "user_id": str(user_id),
                "last_seen": str(now),
            },
        )

        redis_client.expire(
            key,
            cls.TTL,
        )

    @classmethod
    def heartbeat(cls, user_id):
        cls.mark_online(user_id)

    @classmethod
    def mark_offline(cls, user_id):
        if not user_id:
            return

        redis_client.delete(
            cls._key(user_id)
        )

    @classmethod
    def is_online(cls, user_id):
        if not user_id:
            return False

        return bool(
            redis_client.exists(
                cls._key(user_id)
            )
        )

    @classmethod
    def get(cls, user_id):
        if not user_id:
            return None

        data = redis_client.hgetall(
            cls._key(user_id)
        )

        if not data:
            return None

        return {
            "user_id": int(
                data["user_id"]
            ),
            "last_seen": int(
                data["last_seen"]
            ),
        }