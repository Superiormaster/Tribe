import logging

from rest_framework.exceptions import ValidationError

from chats.models import Call, CallParticipant
from notifications.models import (
DevicePushToken,
UserNotificationPreference,
)
from notifications.push import send_call_to_device

logger = logging.getLogger(__name__)

#=========================================================

#NOTIFICATION PREFERENCES

#=========================================================

def user_allows_call_push(user):
  """
  Check whether the user allows push notifications.
  
  Calls are treated separately from ordinary messages.
  Quiet hours will not suppress incoming calls.
  """
  
  try:
      preferences = user.notification_preferences
      return preferences.push_enabled
  
  except UserNotificationPreference.DoesNotExist:
      return True

#=========================================================

#DEVICE TOKENS

#=========================================================

def get_active_device_tokens(user):
  """
  Get all active registered device tokens for a user.
  """
  
  return (
      DevicePushToken.objects
      .filter(
          user=user,
          is_active=True,
      )
      .exclude(token="")
      .order_by("-last_seen_at")
  )

#=========================================================

#CALL NOTIFICATION PAYLOAD

#=========================================================

def build_incoming_call_payload(call, recipient):
  """
  Build an incoming-call payload.
  """
  
  caller = call.initiator
  
  caller_name = (
      getattr(caller, "username", None)
      or getattr(caller, "first_name", None)
      or "Tribe user"
  )
  
  return {
      "type": "incoming_call",
      "callId": str(call.id),
      "roomId": call.room_id,
      "callType": call.call_type,
      "callScope": call.call_scope,
      "callerId": str(caller.id),
      "callerName": str(caller_name),
      "chatId": str(call.chat_id or ""),
      "recipientId": str(recipient.id),
      "createdAt": call.created_at.isoformat(),
  }

#=========================================================

#SEND INCOMING CALL PUSH

#=========================================================

def send_incoming_call_push(call, recipient):
  """
  Send incoming-call pushes to all active devices
  registered to the recipient.
  """
  
  if not isinstance(call, Call):
      raise ValidationError("Invalid call.")
  
  if call.status != "ringing":
      return {
          "sent": 0,
          "failed": 0,
          "skipped": True,
      }
  
  participant_exists = CallParticipant.objects.filter(
      call=call,
      user=recipient,
      status="ringing",
  ).exists()
  
  if not participant_exists:
      raise ValidationError(
          "User is not an incoming-call recipient."
      )
  
  if not user_allows_call_push(recipient):
      return {
          "sent": 0,
          "failed": 0,
          "skipped": True,
          "reason": "push_disabled",
      }
  
  devices = get_active_device_tokens(recipient)
  
  if not devices.exists():
      return {
          "sent": 0,
          "failed": 0,
          "skipped": True,
          "reason": "no_active_devices",
      }
  
  call_payload = build_incoming_call_payload(
      call,
      recipient,
  )
  
  sent = 0
  failed = 0
  
  for device in devices:
      try:
          send_call_to_device(
              token=device.token,
              call=call_payload,
              recipient_id=recipient.id,
          )
  
          sent += 1
  
      except Exception:
          failed += 1
  
          logger.exception(
              "Incoming call push failed. "
              "Call=%s User=%s Device=%s",
              call.id,
              recipient.id,
              device.id,
          )
  
  return {
      "sent": sent,
      "failed": failed,
      "skipped": False,
  }

#=========================================================

#GROUP CALL NOTIFICATIONS

#=========================================================

def send_group_call_pushes(call):
  """
  Send incoming-call notifications to all ringing
  participants in a group call.
  """
  
  if call.call_scope != "group":
      raise ValidationError(
          "This function is only for group calls."
      )
  
  if call.status != "ringing":
      return {
          "sent": 0,
          "failed": 0,
      }
  
  participants = (
      CallParticipant.objects
      .filter(
          call=call,
          status="ringing",
      )
      .exclude(user=call.initiator)
      .select_related("user")
  )
  
  total_sent = 0
  total_failed = 0
  
  for participant in participants:
      result = send_incoming_call_push(
          call,
          participant.user,
      )
  
      total_sent += result["sent"]
      total_failed += result["failed"]
  
  return {
      "sent": total_sent,
      "failed": total_failed,
  }