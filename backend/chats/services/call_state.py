from django.db import transaction
from django.utils import timezone

from rest_framework.exceptions import ValidationError

from chats.models import Call, CallParticipant

#=========================================================

#CALL STATES

#=========================================================

ACTIVE_CALL_STATUSES = {
"ringing",
"ongoing",
}

TERMINAL_CALL_STATUSES = {
"ended",
"missed",
"cancelled",
"rejected",
"busy",
"failed",
}

CALL_TRANSITIONS = {
"ringing": {
"ongoing",
"missed",
"cancelled",
"rejected",
"busy",
"failed",
},
"ongoing": {
"ended",
"failed",
},
"ended": set(),
"missed": set(),
"cancelled": set(),
"rejected": set(),
"busy": set(),
"failed": set(),
}

#=========================================================

#PARTICIPANT STATES

#=========================================================

PARTICIPANT_TRANSITIONS = {
"invited": {
"ringing",
"accepted",
"declined",
"missed",
"removed",
},
"ringing": {
"accepted",
"declined",
"missed",
"removed",
},
"accepted": {
"joined",
"left",
"disconnected",
"removed",
},
"joined": {
"left",
"disconnected",
"removed",
},
"disconnected": {
"joined",
"left",
"removed",
},
"declined": set(),
"missed": set(),
"left": set(),
"removed": set(),
}

ACTIVE_PARTICIPANT_STATUSES = {
"invited",
"ringing",
"accepted",
"joined",
"disconnected",
}

#=========================================================

#VALIDATION HELPERS

#=========================================================

def validate_call_transition(current_status, new_status):
  """
  Ensure a call is allowed to move from its current
  status to the requested status.
  """
  
  allowed = CALL_TRANSITIONS.get(current_status)
  
  if allowed is None:
      raise ValidationError(
          "The current call status is invalid."
      )
  
  if new_status not in allowed:
      raise ValidationError(
          f"Invalid call transition: "
          f"{current_status} -> {new_status}."
      )

def validate_participant_transition(current_status, new_status):
  """
  Ensure a participant status transition is valid.
  """
  
  allowed = PARTICIPANT_TRANSITIONS.get(current_status)
  
  if allowed is None:
      raise ValidationError(
          "The current participant status is invalid."
      )
  
  if new_status not in allowed:
      raise ValidationError(
          f"Invalid participant transition: "
          f"{current_status} -> {new_status}."
      )

def validate_end_reason(end_reason):
  """
  Validate the supplied call ending reason.
  """
  
  allowed_reasons = {
      choice[0]
      for choice in Call.END_REASON
  }
  
  if end_reason not in allowed_reasons:
      raise ValidationError(
          "Invalid call ending reason."
      )

def get_locked_call(call_id):
  """
  Retrieve and lock a call for safe state changes.
  """
  
  try:
      return (
          Call.objects
          .select_for_update()
          .get(pk=call_id)
      )
  
  except Call.DoesNotExist:
      raise ValidationError(
          "Call does not exist."
      )

def get_locked_participant(call, user_id):
  """
  Retrieve and lock a participant record.
  """
  
  try:
      return (
          CallParticipant.objects
          .select_for_update()
          .get(
              call=call,
              user_id=user_id,
          )
      )
  
  except CallParticipant.DoesNotExist:
      raise ValidationError(
          "User is not a participant in this call."
      )

#=========================================================

#CALL DURATION

#=========================================================

def calculate_call_duration(started_at, ended_at=None):
  """
  Calculate call duration in whole seconds.
  
  Returns zero if the call never started.
  """
  
  if not started_at:
      return 0
  
  ended_at = ended_at or timezone.now()
  
  duration = (ended_at - started_at).total_seconds()
  
  return max(0, int(duration))

#=========================================================

#PARTICIPANT TRANSITIONS

#=========================================================

@transaction.atomic
def transition_participant(
  call_id,
  user_id,
  new_status,
):
  """
  Safely change a participant's status.
  
  Examples:
      invited -> ringing
      ringing -> accepted
      accepted -> joined
      joined -> left
      joined -> disconnected
  """
  
  call = get_locked_call(call_id)
  
  participant = get_locked_participant(
      call=call,
      user_id=user_id,
  )
  
  validate_participant_transition(
      participant.status,
      new_status,
  )
  
  now = timezone.now()
  
  participant.status = new_status
  
  update_fields = ["status"]
  
  if new_status == "accepted":
      participant.answered_at = now
      update_fields.append("answered_at")
  
  elif new_status == "joined":
      if not participant.joined_at:
          participant.joined_at = now
          update_fields.append("joined_at")
  
      participant.left_at = None
      update_fields.append("left_at")
  
  elif new_status in {
      "left",
      "declined",
      "missed",
      "removed",
  }:
      participant.left_at = now
      update_fields.append("left_at")
  
  elif new_status == "disconnected":
      # Preserve joined_at and leave left_at unset.
      # A temporary network interruption is not
      # the same as permanently leaving the call.
      participant.left_at = None
      update_fields.append("left_at")
  
  participant.save(
      update_fields=update_fields
  )
  
  return participant

#=========================================================

#STARTING A CALL

#=========================================================

@transaction.atomic
def start_call(call_id):
  """
  Move a ringing call into ongoing state.
  
  Called when the first participant successfully
  accepts or joins the call.
  
  For group calls, the first accepted participant
  can start the call. Other participants may join later.
  """
  
  call = get_locked_call(call_id)
  
  if call.status == "ongoing":
      return call
  
  validate_call_transition(
      call.status,
      "ongoing",
  )
  
  now = timezone.now()
  
  call.status = "ongoing"
  call.started_at = now
  call.save(
      update_fields=[
          "status",
          "started_at",
          "updated_at",
      ]
  )
  
  return call

#=========================================================

#ENDING A CALL

#=========================================================

@transaction.atomic
def end_call(
  call_id,
  end_reason="completed",
  ended_by=None,
  final_status="ended",
):
  """
  End a call and close outstanding participant
  invitations.
  
  This function does not perform authorization.
  The calling service must verify that the user is
  allowed to end the call before invoking it.
  """
  
  call = get_locked_call(call_id)
  
  if call.status in TERMINAL_CALL_STATUSES:
      return call
  
  validate_call_transition(
      call.status,
      final_status,
  )
  
  validate_end_reason(end_reason)
  
  if final_status not in TERMINAL_CALL_STATUSES:
      raise ValidationError(
          "The final call status must be terminal."
      )
  
  now = timezone.now()
  
  call.status = final_status
  call.end_reason = end_reason
  call.ended_at = now
  call.ended_by = ended_by
  
  call.duration = calculate_call_duration(
      started_at=call.started_at,
      ended_at=now,
  )
  
  call.save(
      update_fields=[
          "status",
          "end_reason",
          "ended_at",
          "ended_by",
          "duration",
          "updated_at",
      ]
  )
  
  # Close participants who have not permanently
  # answered or left the call.
  #
  # Joined participants are marked left.
  # Unanswered participants are marked missed.
  
  participants = CallParticipant.objects.filter(
      call=call,
      status__in=ACTIVE_PARTICIPANT_STATUSES,
  )
  
  for participant in participants.select_for_update():
      if participant.status in {
          "invited",
          "ringing",
      }:
          participant.status = "missed"
          participant.left_at = now
  
      else:
          participant.status = "left"
          participant.left_at = now
  
      participant.save(
          update_fields=[
              "status",
              "left_at",
          ]
      )
  
  return call

#=========================================================

#REJECTING A CALL

#=========================================================

@transaction.atomic
def reject_call(call_id, user_id):
    """
    Reject an incoming call.

    Private calls:
        Rejection ends the call.

    Group calls:
        Only the rejecting participant is declined.
        Other participants can continue.
    """

    call = get_locked_call(call_id)

    participant = get_locked_participant(
        call=call,
        user_id=user_id,
    )

    if call.call_scope == "private":

        if call.status != "ringing":
            raise ValidationError(
                "This call is no longer ringing."
            )

    elif call.call_scope == "group":

        if call.status not in {
            "ringing",
            "ongoing",
        }:
            raise ValidationError(
                "This group call is no longer active."
            )

    if participant.status not in {
        "invited",
        "ringing",
    }:
        raise ValidationError(
            "You cannot reject this call in its current state."
        )

    participant.status = "declined"
    participant.left_at = timezone.now()

    participant.save(
        update_fields=[
            "status",
            "left_at",
        ]
    )

    if call.call_scope == "private":

        return end_call(
            call_id=call.id,
            end_reason="declined",
            ended_by=participant.user,
            final_status="rejected",
        )

    return check_group_call_completion(call.id)

#=========================================================

#MISSED CALL

#=========================================================

@transaction.atomic
def mark_call_missed(call_id):
    """
    Mark a call as missed after its ringing timeout.
    """

    call = get_locked_call(call_id)

    if call.status != "ringing":
        return call

    now = timezone.now()

    if not call.ringing_expires_at:
        return call

    if call.ringing_expires_at > now:
        return call

    return end_call(
        call_id=call.id,
        end_reason="timeout",
        final_status="missed",
    )

#=========================================================

#CANCELLING A CALL

#=========================================================

@transaction.atomic
def cancel_call(call_id, ended_by):
  """
  Cancel a ringing call.
  
  The calling service must verify that ended_by
  is the call initiator.
  """
  
  call = get_locked_call(call_id)
  
  if call.status != "ringing":
      raise ValidationError(
          "Only a ringing call can be cancelled."
      )
  
  if call.initiator_id != ended_by.id:
      raise ValidationError(
          "Only the caller can cancel this call."
      )
  
  return end_call(
      call_id=call.id,
      end_reason="cancelled",
      ended_by=ended_by,
      final_status="cancelled",
  )

#=========================================================

#BUSY CALL

#=========================================================

@transaction.atomic
def mark_call_busy(call_id, ended_by=None):
  """
  Mark a private call as busy.
  
  For group calls, an individual busy participant
  should be handled separately without ending the
  entire group call.
  """
  
  call = get_locked_call(call_id)
  
  if call.call_scope != "private":
      raise ValidationError(
          "Busy call termination is only supported for private calls."
      )
  
  if call.status != "ringing":
      raise ValidationError(
          "Only a ringing call can be marked busy."
      )
  
  return end_call(
      call_id=call.id,
      end_reason="busy",
      ended_by=ended_by,
      final_status="busy",
  )

#=========================================================

#PARTICIPANT DISCONNECTION

#=========================================================

@transaction.atomic
def mark_participant_disconnected(
  call_id,
  user_id,
):
  """
  Mark a participant as temporarily disconnected.
  
  Do not end the call immediately. The participant
  may reconnect within the allowed reconnect window.
  """
  
  call = get_locked_call(call_id)
  
  if call.status != "ongoing":
      raise ValidationError(
          "Only ongoing calls support reconnection."
      )
  
  participant = get_locked_participant(
      call=call,
      user_id=user_id,
  )
  
  if participant.status not in {
      "accepted",
      "joined",
  }:
      raise ValidationError(
          "This participant cannot be marked disconnected."
      )
  
  validate_participant_transition(
      participant.status,
      "disconnected",
  )
  
  participant.status = "disconnected"
  participant.save(
      update_fields=["status"]
  )
  
  return participant

#=========================================================

#PARTICIPANT RECONNECTION

#=========================================================

@transaction.atomic
def mark_participant_reconnected(
  call_id,
  user_id,
):
  """
  Restore a disconnected participant.
  
  The call must still be ongoing.
  """
  
  call = get_locked_call(call_id)
  
  if call.status != "ongoing":
      raise ValidationError(
          "This call is no longer active."
      )
  
  participant = get_locked_participant(
      call=call,
      user_id=user_id,
  )
  
  validate_participant_transition(
      participant.status,
      "joined",
  )
  
  participant.status = "joined"
  participant.left_at = None
  
  if not participant.joined_at:
      participant.joined_at = timezone.now()
  
  participant.save(
      update_fields=[
          "status",
          "joined_at",
          "left_at",
      ]
  )
  
  return participant

#=========================================================

#GROUP CALL COMPLETION CHECK

#=========================================================

@transaction.atomic
def check_group_call_completion(call_id):
  """
  Check whether a group call has any remaining
  participants who can continue.
  
  End the call when nobody remains joined,
  accepted or disconnected.
  
  Invited/ringing participants do not keep an
  already-started group call alive.
  """
  
  call = get_locked_call(call_id)
  
  if call.call_scope != "group":
      return call
  
  if call.status != "ongoing":
      return call
  
  remaining = CallParticipant.objects.filter(
      call=call,
      status__in={
          "joined",
          "disconnected",
      },
  ).exists()
  
  if remaining:
      return call
  
  return end_call(
      call_id=call.id,
      end_reason="all_left",
      final_status="ended",
  )