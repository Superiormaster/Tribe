from django.db.models import Q, Count
from django.utils.dateparse import parse_date

from rest_framework.exceptions import PermissionDenied, ValidationError

from chats.models import Call, CallParticipant


# =========================================================
# VALIDATION
# =========================================================

def validate_history_user(user):
    if not user or not user.is_authenticated:
        raise PermissionDenied("Authentication is required.")

    return user


# =========================================================
# BASE HISTORY QUERYSET
# =========================================================

def get_user_call_history_queryset(user):
    """
    Return all calls involving the authenticated user.

    Includes:
    - Calls initiated by the user.
    - Calls received by the user.
    - Private calls.
    - Group calls.
    - Missed and rejected calls.
    - Completed calls.

    Excludes calls deleted for everyone or hidden by this user.
    """

    validate_history_user(user)

    return (
        Call.objects
        .filter(
            Q(participants__user=user) |
            Q(initiator=user)
        )
        .exclude(is_deleted=True)
        .exclude(hidden_for=user)
        .distinct()
        .select_related(
            "initiator",
            "ended_by",
            "chat",
        )
        .prefetch_related(
            "participants",
            "participants__user",
        )
        .order_by("-created_at")
    )


# =========================================================
# FILTER HISTORY
# =========================================================

def filter_call_history(
    queryset,
    status=None,
    call_type=None,
    call_scope=None,
    direction=None,
    start_date=None,
    end_date=None,
):
    """
    Apply optional filters to a call history queryset.

    direction:
        incoming
        outgoing

    status:
        ringing, ongoing, ended, missed, cancelled,
        rejected, busy, failed

    call_type:
        audio, video

    call_scope:
        private, group
    """

    if status:
        valid_statuses = dict(Call.CALL_STATUS).keys()

        if status not in valid_statuses:
            raise ValidationError("Invalid call status.")

        queryset = queryset.filter(status=status)

    if call_type:
        valid_types = dict(Call.CALL_TYPE).keys()

        if call_type not in valid_types:
            raise ValidationError("Invalid call type.")

        queryset = queryset.filter(call_type=call_type)

    if call_scope:
        valid_scopes = dict(Call.CALL_SCOPE).keys()

        if call_scope not in valid_scopes:
            raise ValidationError("Invalid call scope.")

        queryset = queryset.filter(call_scope=call_scope)

    if start_date:
        parsed_start = parse_date(str(start_date))

        if not parsed_start:
            raise ValidationError("Invalid start date.")

        queryset = queryset.filter(
            created_at__date__gte=parsed_start
        )

    if end_date:
        parsed_end = parse_date(str(end_date))

        if not parsed_end:
            raise ValidationError("Invalid end date.")

        queryset = queryset.filter(
            created_at__date__lte=parsed_end
        )

    if start_date and end_date:
        if parsed_start > parsed_end:
            raise ValidationError(
                "Start date cannot be after end date."
            )

    return queryset


# =========================================================
# USER CALL HISTORY
# =========================================================

def get_call_history(
    user,
    status=None,
    call_type=None,
    call_scope=None,
    direction=None,
    start_date=None,
    end_date=None,
):
    """
    Retrieve filtered call history for a user.
    """

    validate_history_user(user)

    queryset = get_user_call_history_queryset(user)

    if direction == "outgoing":
        queryset = queryset.filter(initiator=user)

    elif direction == "incoming":
        queryset = queryset.exclude(initiator=user)

    queryset = filter_call_history(
        queryset=queryset,
        status=status,
        call_type=call_type,
        call_scope=call_scope,
        start_date=start_date,
        end_date=end_date,
    )

    return queryset


# =========================================================
# SINGLE CALL HISTORY DETAIL
# =========================================================

def get_call_history_detail(user, call_id):
    """
    Retrieve one call record only if the user participated.
    """

    validate_history_user(user)

    call = (
        get_user_call_history_queryset(user)
        .filter(pk=call_id)
        .first()
    )

    if not call:
        raise ValidationError(
            "Call history record not found."
        )

    return call


# =========================================================
# MISSED CALL HISTORY
# =========================================================

def get_missed_calls(user):
    """
    Retrieve calls missed by the authenticated user.

    A group call is considered missed for a participant
    when their individual participant status is missed.
    """

    validate_history_user(user)

    return (
        get_user_call_history_queryset(user)
        .filter(
            participants__user=user,
            participants__status="missed",
        )
        .order_by("-created_at")
        .distinct()
    )


# =========================================================
# MISSED CALL COUNT
# =========================================================

def get_missed_call_count(user):
    """
    Return the number of visible missed calls for the user.
    """

    validate_history_user(user)

    return (
        CallParticipant.objects
        .filter(
            user=user,
            status="missed",
        )
        .filter(
            call__is_deleted=False,
        )
        .exclude(
            call__hidden_for=user,
        )
        .count()
    )


# =========================================================
# CALL HISTORY SUMMARY
# =========================================================

def get_call_history_summary(user):
    """
    Return call history counts for the authenticated user.
    """

    validate_history_user(user)

    queryset = get_user_call_history_queryset(user)

    total_calls = queryset.count()

    outgoing_calls = queryset.filter(
        initiator=user
    ).count()

    incoming_calls = queryset.exclude(
        initiator=user
    ).count()

    audio_calls = queryset.filter(
        call_type="audio"
    ).count()

    video_calls = queryset.filter(
        call_type="video"
    ).count()

    missed_calls = get_missed_call_count(user)

    return {
        "total_calls": total_calls,
        "outgoing_calls": outgoing_calls,
        "incoming_calls": incoming_calls,
        "audio_calls": audio_calls,
        "video_calls": video_calls,
        "missed_calls": missed_calls,
    }