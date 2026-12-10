export type CallState =
  | "idle"
  | "calling"
  | "ringing"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "rejected"
  | "missed"
  | "busy"
  | "failed";

export type BackendCallStatus =
  | "ringing"
  | "ongoing"
  | "ended"
  | "missed"
  | "cancelled"
  | "rejected"
  | "busy"
  | "failed";

export type CallType = "audio" | "video";

export type CallScope = "private" | "group";

export interface ActiveCall {
  id: number;
  roomId: string;
  type: CallType;
  scope: CallScope;
  status: BackendCallStatus;
  callerId: number;
  chatId: number;
  participants: CallParticipant[];
}

export interface CallParticipant {
  userId: number;
  username: string;
  status:
    | "invited"
    | "ringing"
    | "accepted"
    | "joined"
    | "declined"
    | "missed"
    | "left"
    | "removed"
    | "disconnected";
  micOn: boolean;
  cameraOn: boolean;
}