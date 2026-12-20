// =====================================================
// CALL TYPES
// =====================================================

export type CallType = "audio" | "video";

export type CallScope = "private" | "group";

export type CallStatus =
  | "ringing"
  | "ongoing"
  | "ended"
  | "missed"
  | "cancelled"
  | "rejected"
  | "busy"
  | "failed";

export type CallConnectionStatus =
  | "idle"
  | "calling"
  | "ringing"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "rejected"
  | "failed"
  | "missed"
  | "busy";

export type CallParticipantStatus =
  | "invited"
  | "ringing"
  | "accepted"
  | "joined"
  | "declined"
  | "missed"
  | "left"
  | "removed"
  | "disconnected";

// =====================================================
// USER
// =====================================================

export interface CallUser {
  id: number;
  username: string;
  avatar?: string | null;
}

export interface CallCommunity {
  id: number;
  name: string;
  cover_image_url: string | null;
}

// =====================================================
// BACKEND PARTICIPANT
// =====================================================

export interface CallParticipant {
  id: number;

  user: CallUser;
  livekit_identity: string;

  status: CallParticipantStatus;

  invited_at: string | null;
  answered_at: string | null;
  joined_at: string | null;
  left_at: string | null;

  mic_on: boolean;
  camera_on: boolean;
}

// =====================================================
// BACKEND CALL
// =====================================================

export interface Call {
  id: number;

  chat: number;

  initiator: CallUser;

  room_id: string;

  call_type: CallType;
  call_scope: CallScope;

  status: CallStatus;

  end_reason: string | null;

  started_at: string | null;
  ended_at: string | null;
  ringing_expires_at: string | null;

  duration: number;

  ended_by: CallUser | null;

  created_at: string;
  updated_at: string;

  is_active: boolean;

  participants: CallParticipant[];
  community: CallCommunity | null;
}

// =====================================================
// CREATE CALL
// =====================================================

export interface CreateCallPayload {
  chat_id: number;
  call_type: CallType;
  call_scope?: CallScope;
}

export interface CreateCallResponse {
  success: boolean;
  call: Call;
  unavailable_user_ids: number[];
}

// =====================================================
// API RESPONSES
// =====================================================

export interface CallActionResponse {
  success: boolean;
  call: Call;
}

export interface CallDetailResponse {
  success: boolean;
  call: Call;
}

export interface CallListResponse {
  success: boolean;
  calls: Call[];
}

export interface CallParticipantResponse {
  success: boolean;
  participant: CallParticipant;
}

// =====================================================
// LIVEKIT
// =====================================================

export interface LiveKitToken {
  token: string;
  server_url: string;
  room_id: string;
  identity: string;
  call_id: number;
  call_type: CallType;
  call_scope: CallScope;
  call_status: CallStatus;
  participant_status: CallParticipantStatus;
  expires_in: number;
}

export interface LiveKitTokenResponse extends LiveKitToken {
  success: boolean;
}

// =====================================================
// MEDIA STATE
// =====================================================

export interface CallMediaState {
  micEnabled: boolean;
  cameraEnabled: boolean;
  speakerEnabled: boolean;
}

// =====================================================
// UI PARTICIPANT
// =====================================================

export interface CallScreenParticipant {
  id: number | string;
  userId?: number | string;

  name: string;
  username?: string;

  avatar?: string | null;

  isSpeaking?: boolean;

  micEnabled?: boolean;
  cameraEnabled?: boolean;

  status?: CallParticipantStatus;
}

// =====================================================
// CALL API ERROR
// =====================================================

export interface CallApiError {
  success?: boolean;
  message?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

// =====================================================
// TIMER
// =====================================================

export interface CallTimerState {
  seconds: number;
  isRunning: boolean;
}