import asyncio
import logging

from celery import shared_task

from chats.services.call_timeout_service import (
    expire_call,
    expire_due_calls,
)


logger = logging.getLogger(__name__)


# =========================================================
# EXPIRE ONE CALL
# =========================================================

@shared_task(
    bind=True,
    max_retries=3,
    default_retry_delay=5,
)
def expire_call_task(self, call_id):
    """
    Expire one ringing call after its timeout.

    Safe to execute more than once.
    """

    try:
        expired = expire_call(call_id)

        if expired:
            logger.info(
                "Call %s successfully expired.",
                call_id,
            )

        return {
            "success": True,
            "call_id": str(call_id),
            "expired": expired,
        }

    except Exception as exc:
        logger.exception(
            "Failed to expire call %s.",
            call_id,
        )

        raise self.retry(exc=exc)


# =========================================================
# EXPIRE ALL DUE CALLS
# =========================================================

@shared_task(
    bind=True,
    max_retries=3,
    default_retry_delay=10,
)
def expire_due_calls_task(self, batch_size=100):
    """
    Periodically process calls whose ringing deadlines
    have passed.

    This acts as a backup if an individual timeout task
    was never scheduled or executed.
    """

    try:
        expired_count = expire_due_calls(
            batch_size=batch_size,
        )

        logger.info(
            "Expired %s overdue calls.",
            expired_count,
        )

        return {
            "success": True,
            "expired_count": expired_count,
        }

    except Exception as exc:
        logger.exception(
            "Failed to process overdue calls."
        )

        raise self.retry(exc=exc)


# =========================================================
# CLEAN UP LIVEKIT ROOM
# =========================================================

@shared_task(
    bind=True,
    max_retries=3,
    default_retry_delay=15,
)
def cleanup_call_room_task(self, call_id):
    """
    Delete a LiveKit room after its call has ended.

    The room service is asynchronous, so asyncio.run()
    is used from this synchronous Celery task.
    """

    try:
        from chats.models import Call
        from chats.services.call_room_service import (
            delete_call_room,
        )

        call = Call.objects.filter(
            pk=call_id,
        ).first()

        if not call:
            return {
                "success": False,
                "reason": "call_not_found",
            }

        if call.status in ("ringing", "ongoing"):
            return {
                "success": False,
                "reason": "call_still_active",
            }

        deleted = asyncio.run(
            delete_call_room(call)
        )

        return {
            "success": True,
            "call_id": str(call_id),
            "room_deleted": deleted,
        }

    except Exception as exc:
        logger.exception(
            "Failed to clean up LiveKit room for call %s.",
            call_id,
        )

        raise self.retry(exc=exc)