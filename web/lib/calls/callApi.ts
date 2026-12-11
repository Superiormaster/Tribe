import { apiRequest } from "@/utils/api";

import {
  Call,
  CallType,
  CallScope,
  CallParticipant,
  CreateCallResponse,
  CallActionResponse,
  CallListResponse,
  CallDetailResponse,
  CallParticipantResponse,
  LiveKitTokenResponse,
} from "@/types/call";

// =====================================================
// CREATE CALL
// =====================================================

export const startCall = async (
  chatId: number,
  type: CallType,
  scope?: CallScope
): Promise<CreateCallResponse> => {
  return apiRequest<CreateCallResponse>(
    "api/chats/calls/create/",
    {
      method: "POST",
      data: {
        chat_id: chatId,
        call_type: type,
        ...(scope ? { call_scope: scope } : {}),
      },
    }
  );
};

// =====================================================
// ACTIVE CALLS
// =====================================================

export const getActiveCalls = async (): Promise<CallListResponse> => {
  return apiRequest<CallListResponse>(
    "api/chats/calls/active/"
  );
};

// =====================================================
// ACCEPT CALL
// =====================================================

export const acceptCall = async (
  callId: number
): Promise<CallActionResponse> => {
  return apiRequest<CallActionResponse>(
    `api/chats/calls/${callId}/accept/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// REJECT CALL
// =====================================================

export const rejectCall = async (
  callId: number
): Promise<CallActionResponse> => {
  return apiRequest<CallActionResponse>(
    `api/chats/calls/${callId}/reject/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// CANCEL OUTGOING CALL
// =====================================================

export const cancelCall = async (
  callId: number
): Promise<CallActionResponse> => {
  return apiRequest<CallActionResponse>(
    `api/chats/calls/${callId}/cancel/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// JOIN CALL
// =====================================================

export const joinCall = async (
  callId: number
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/join/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// LIVEKIT TOKEN
// =====================================================

export const getLivekitToken = async (
  callId: number
): Promise<LiveKitTokenResponse> => {
  return apiRequest<LiveKitTokenResponse>(
    `api/chats/calls/${callId}/token/`
  );
};

// =====================================================
// LEAVE CALL
// =====================================================

export const leaveCall = async (
  callId: number
): Promise<CallActionResponse> => {
  return apiRequest<CallActionResponse>(
    `api/chats/calls/${callId}/leave/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// END GROUP CALL
// =====================================================

export const endGroupCall = async (
  callId: number
): Promise<CallActionResponse> => {
  return apiRequest<CallActionResponse>(
    `api/chats/calls/${callId}/end-group/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// DISCONNECT
// =====================================================

export const disconnectFromCall = async (
  callId: number
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/disconnect/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// RECONNECT
// =====================================================

export const reconnectToCall = async (
  callId: number
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/reconnect/`,
    {
      method: "POST",
    }
  );
};

// =====================================================
// MICROPHONE
// =====================================================

export const updateCallMicrophone = async (
  callId: number,
  micOn: boolean
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/microphone/`,
    {
      method: "PATCH",
      data: {
        mic_on: micOn,
      },
    }
  );
};

// =====================================================
// CAMERA
// =====================================================

export const updateCallCamera = async (
  callId: number,
  cameraOn: boolean
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/camera/`,
    {
      method: "PATCH",
      data: {
        camera_on: cameraOn,
      },
    }
  );
};

// =====================================================
// REMOVE GROUP PARTICIPANT
// =====================================================

export const removeCallParticipant = async (
  callId: number,
  participantUserId: number
): Promise<CallParticipantResponse> => {
  return apiRequest<CallParticipantResponse>(
    `api/chats/calls/${callId}/remove-participant/`,
    {
      method: "POST",
      data: {
        user_id: participantUserId,
      },
    }
  );
};

// =====================================================
// CALL DETAILS
// =====================================================

export const getCallDetails = async (
  callId: number
): Promise<CallDetailResponse> => {
  return apiRequest<CallDetailResponse>(
    `api/chats/calls/${callId}/`
  );
};

// =====================================================
// CALL HISTORY
// =====================================================

export const getCallHistory = async (params?: {
  status?: string;
  call_type?: CallType;
  call_scope?: CallScope;
  direction?: "incoming" | "outgoing";
  start_date?: string;
  end_date?: string;
}): Promise<CallListResponse> => {
  return apiRequest<CallListResponse>(
    "api/chats/calls/history/",
    {
      method: "GET",
      params,
    }
  );
};

// =====================================================
// MISSED CALLS
// =====================================================

export const getMissedCalls = async (): Promise<CallListResponse> => {
  return apiRequest<CallListResponse>(
    "api/chats/calls/missed/"
  );
};