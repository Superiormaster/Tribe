from rest_framework.decorators import (
    api_view,
    permission_classes,
    action,
)

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status, viewsets

from django.shortcuts import get_object_or_404

from chats.models import Call, CallParticipant, VoiceRoom

from chats.serializers import (
    CallSerializer,
    CallParticipantSerializer,
    InitiateCallSerializer,
    VoiceRoomSerializer,
    CallMediaStateSerializer,
    RemoveCallParticipantSerializer,
)

from chats.services.call_service import (
    initiate_call,
    accept_call as accept_call_service,
    reject_incoming_call,
    cancel_outgoing_call,
    leave_call,
    end_group_call,
    get_user_active_calls,
)

from chats.services.call_validation import (
    get_call_for_user,
)

from chats.services.call_token_service import (
    get_call_access_token,
)

from chats.services.call_participant_service import (
    join_call,
    mark_participant_disconnected,
    reconnect_participant,
    remove_participant,
    update_microphone_state,
    update_camera_state,
    get_call_participants,
)

from chats.services.call_history_service import (
    get_user_call_history_queryset,
    filter_call_history,
)
from django.utils import timezone

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q

User = get_user_model()

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def call_livekit_token(request, call_id):

    token_data = get_call_access_token(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        **token_data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_call(request):

    serializer = InitiateCallSerializer(
        data=request.data,
    )

    serializer.is_valid(
        raise_exception=True,
    )

    result = initiate_call(
        user=request.user,
        chat_id=serializer.validated_data["chat_id"],
        call_type=serializer.validated_data["call_type"],
        call_scope=serializer.validated_data.get("call_scope"),
    )

    return Response(
        {
            "success": True,
            "call": CallSerializer(
                result["call"],
            ).data,
            "unavailable_user_ids": result[
                "unavailable_user_ids"
            ],
        },
        status=status.HTTP_201_CREATED,
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def accept_call(request, call_id):

    result = accept_call_service(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,

        "call": CallSerializer(
            result["call"],
        ).data,

        "participant": CallParticipantSerializer(
            result["participant"],
        ).data,

        "room_id": result["room_id"],

        "call_status": result["call_status"],

        "participant_status": result[
            "participant"
        ].status,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_call(request, call_id):

    call = reject_incoming_call(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "call": CallSerializer(call).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cancel_call(request, call_id):

    call = cancel_outgoing_call(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "call": CallSerializer(call).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def join_call_view(request, call_id):

    result = join_call(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "call": CallSerializer(
            result["call"],
        ).data,
        "participant": CallParticipantSerializer(
            result["participant"],
        ).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def leave_call_view(request, call_id):

    result = leave_call(
        user=request.user,
        call_id=call_id,
    )

    if isinstance(result, dict):
        call = result["call"]
    else:
        call = result

    return Response({
        "success": True,
        "call": CallSerializer(call).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def end_group_call_view(request, call_id):

    call = end_group_call(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "call": CallSerializer(call).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def disconnect_from_call(request, call_id):

    participant = mark_participant_disconnected(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "participant": CallParticipantSerializer(
            participant,
        ).data,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reconnect_to_call(request, call_id):

    participant = reconnect_participant(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "participant": CallParticipantSerializer(
            participant,
        ).data,
    })

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_call_microphone(request, call_id):

    serializer = CallMediaStateSerializer(
        data=request.data,
        partial=True,
    )

    serializer.is_valid(
        raise_exception=True,
    )

    if "mic_on" not in serializer.validated_data:
        return Response(
            {"detail": "mic_on is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    participant = update_microphone_state(
        user=request.user,
        call_id=call_id,
        mic_on=serializer.validated_data["mic_on"],
    )

    return Response({
        "success": True,
        "participant": CallParticipantSerializer(
            participant,
        ).data,
    })

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_call_camera(request, call_id):

    serializer = CallMediaStateSerializer(
        data=request.data,
        partial=True,
    )

    serializer.is_valid(
        raise_exception=True,
    )

    if "camera_on" not in serializer.validated_data:
        return Response(
            {"detail": "camera_on is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    participant = update_camera_state(
        user=request.user,
        call_id=call_id,
        camera_on=serializer.validated_data["camera_on"],
    )

    return Response({
        "success": True,
        "participant": CallParticipantSerializer(
            participant,
        ).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def remove_call_participant(request, call_id):

    serializer = RemoveCallParticipantSerializer(
        data=request.data,
    )

    serializer.is_valid(
        raise_exception=True,
    )

    participant = remove_participant(
        user=request.user,
        call_id=call_id,
        participant_user_id=serializer.validated_data["user_id"],
    )

    return Response({
        "success": True,
        "participant": CallParticipantSerializer(
            participant,
        ).data,
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def active_calls(request):

    calls = get_user_active_calls(
        request.user,
    )

    return Response({
        "success": True,
        "calls": CallSerializer(
            calls,
            many=True,
        ).data,
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def call_detail(request, call_id):

    call = get_call_for_user(
        user=request.user,
        call_id=call_id,
    )

    return Response({
        "success": True,
        "call": CallSerializer(call).data,
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def call_history(request):

    queryset = get_user_call_history_queryset(
        request.user,
    )

    queryset = filter_call_history(
        queryset=queryset,
        status=request.query_params.get("status"),
        call_type=request.query_params.get("call_type"),
        call_scope=request.query_params.get("call_scope"),
        direction=request.query_params.get("direction"),
        start_date=request.query_params.get("start_date"),
        end_date=request.query_params.get("end_date"),
    )

    return Response({
        "success": True,
        "calls": CallSerializer(
            queryset,
            many=True,
        ).data,
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def missed_calls(request):

    queryset = (
        get_user_call_history_queryset(request.user)
        .filter(
            participants__user=request.user,
            participants__status="missed",
        )
        .distinct()
    )

    return Response({
        "success": True,
        "calls": CallSerializer(
            queryset,
            many=True,
        ).data,
    })

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@transaction.atomic
def delete_call(request, call_id):

    user = request.user

    scope = request.data.get("scope")

    if scope not in ("me", "everyone"):
        return Response(
            {
                "success": False,
                "detail": "scope must be 'me' or 'everyone'.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Only allow users who initiated or participated in the call.
    call = (
        Call.objects
        .select_for_update()
        .filter(
            Q(initiator=user) |
            Q(participants__user=user)
        )
        .distinct()
        .filter(pk=call_id)
        .first()
    )

    if not call:
        return Response(
            {
                "success": False,
                "detail": "Call not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    # Already deleted for everyone.
    if call.is_deleted:
        return Response(
            {
                "success": True,
                "detail": "Call has already been deleted for everyone.",
                "call_id": call.id,
                "scope": "everyone",
            },
            status=status.HTTP_200_OK,
        )

    # Do not allow deletion while a call is active.
    if call.status in ("ringing", "ongoing"):
        return Response(
            {
                "success": False,
                "detail": "Active calls cannot be deleted.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # DELETE FOR ME
    if scope == "me":

        call.hidden_for.add(user)

        return Response(
            {
                "success": True,
                "detail": "Call deleted for you.",
                "call_id": call.id,
                "scope": "me",
            },
            status=status.HTTP_200_OK,
        )

    # DELETE FOR EVERYONE
    if scope == "everyone":

        # Only the call initiator can delete for everyone.
        if call.initiator_id != user.id:
            return Response(
                {
                    "success": False,
                    "detail": "Only the person who initiated the call can delete it for everyone.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        call.is_deleted = True
        call.deleted_at = timezone.now()
        call.deleted_by = user

        call.save(
            update_fields=[
                "is_deleted",
                "deleted_at",
                "deleted_by",
                "updated_at",
            ]
        )

        return Response(
            {
                "success": True,
                "detail": "Call deleted for everyone.",
                "call_id": call.id,
                "scope": "everyone",
            },
            status=status.HTTP_200_OK,
        )

# COMMUNITY chat
class VoiceRoomViewSet(viewsets.ModelViewSet):

    queryset = VoiceRoom.objects.all()

    serializer_class = VoiceRoomSerializer

    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=["POST"])
    def join_room(self, request, pk=None):

        room = self.get_object()

        room.participants.add(request.user)

        return Response({
            "status": "joined"
        })

    @action(detail=True, methods=["POST"])
    def leave_room(self, request, pk=None):

        room = self.get_object()

        room.participants.remove(request.user)

        return Response({
            "status": "left"
        })