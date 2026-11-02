export type CallState =
  | "idle"
  | "calling"
  | "ringing"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "rejected"
  | "failed";

export type CallType =
  | "audio"
  | "video";

export interface ActiveCall {
  id: number;
  roomId: string;
  type: CallType;
  callerId: number;
  recipientId: number;
}