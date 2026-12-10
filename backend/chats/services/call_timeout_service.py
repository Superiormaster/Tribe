import logging

from django.db import transaction
from django.utils import timezone

from chats.models import Call
from chats.services.call_state import mark_call_missed


logger = logging.getLogger(__name__)


# =========================================================
# EXPIRE A SINGLE CALL
# =========================================================

def expire_call(call_id):
    """
    Expire a call if its ringing timeout has passed.

    Returns:
        True  - call was successfully marked as missed.
        False - call was not eligible for expiration.
    """

    now = timezone.now()

    with transaction.atomic():
        call = (
            Call.objects
            .select_for_update()
            .filter(pk=call_id)
            .first()
        )

        if not call:
            return False

        if call.status != "ringing":
            return False

        if not call.ringing_expires_at:
            return False

        if call.ringing_expires_at > now:
            return False

        try:
            mark_call_missed(call.id)

            call.refresh_from_db(
                fields=["status"],
            )

            if call.status != "missed":
                logger.warning(
                    "Call %s was not transitioned to missed.",
                    call.id,
                )
                return False

            logger.info(
                "Call %s expired and was marked as missed.",
                call.id,
            )

            return True

        except Exception:
            logger.exception(
                "Failed to expire call %s.",
                call.id,
            )
            raise


# =========================================================
# EXPIRE ALL DUE CALLS
# =========================================================

def expire_due_calls(batch_size=100):
    """
    Find and expire calls whose ringing deadlines have passed.

    Returns:
        Number of calls successfully expired.
    """

    now = timezone.now()

    expired_count = 0

    call_ids = list(
        Call.objects
        .filter(
            status="ringing",
            ringing_expires_at__isnull=False,
            ringing_expires_at__lte=now,
        )
        .order_by("ringing_expires_at")
        .values_list("id", flat=True)[:batch_size]
    )

    for call_id in call_ids:
        try:
            if expire_call(call_id):
                expired_count += 1

        except Exception:
            logger.exception(
                "Error processing expired call %s.",
                call_id,
            )

    if expired_count:
        logger.info(
            "Expired %s ringing calls.",
            expired_count,
        )

    return expired_count


# =========================================================
# CHECK WHETHER A CALL HAS EXPIRED
# =========================================================

def is_call_expired(call):
    """
    Check whether a ringing call has passed its deadline.
    """

    if call.status != "ringing":
        return False

    if not call.ringing_expires_at:
        return False

    return call.ringing_expires_at <= timezone.now()