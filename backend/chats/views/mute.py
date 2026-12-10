from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta

from chats.models import Chat, ChatParticipant

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mute_chat(request, chat_id):
  chat = get_object_or_404(Chat, id=chat_id)
  
  participant = ChatParticipant.objects.filter(
      chat=chat,
      user=request.user,
      deleted=False,
  ).first()
  
  if not participant:
      return Response(
          {"detail": "Not a participant."},
          status=403,
      )
  
  duration = request.data.get("duration", "8h")
  
  if duration == "forever":
      muted_until = None
  
  elif duration == "8h":
      muted_until = timezone.now() + timedelta(hours=8)
  
  elif duration == "1w":
      muted_until = timezone.now() + timedelta(days=7)
  
  else:
      return Response(
          {"detail": "Invalid duration."},
          status=400,
      )
  
  participant.is_muted = True
  participant.muted_until = muted_until
  participant.save(
      update_fields=["is_muted", "muted_until"]
  )
  
  return Response({
      "success": True,
      "is_muted": True,
      "muted_until": participant.muted_until,
      "duration": duration,
  })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def unmute_chat(request, chat_id):
    chat = get_object_or_404(Chat, id=chat_id)
    
    participant = ChatParticipant.objects.filter(
        chat=chat,
        user=request.user,
        deleted=False,
    ).first()
    
    if not participant:
        return Response(
            {"detail": "Not a participant."},
            status=403,
        )
    
    participant.is_muted = False
    participant.muted_until = None
    
    participant.save(
        update_fields=["is_muted", "muted_until"]
    )
    
    return Response({
        "success": True,
        "is_muted": False,
    })