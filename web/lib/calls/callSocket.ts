import type { Socket } from "socket.io-client";

import type {
  CallType,
  CallScope,
} from "@/types/call";

// =====================================================
// SUPPORTED BACKEND EVENTS
// =====================================================

export const CALL_SOCKET_EVENTS = [
  "call:incoming",
  "call:ringing",
  "call:accepted",
  "call:rejected",
  "call:busy",
  "call:cancelled",
  "call:missed",
  "call:ended",
  "call:participant_joined",
  "call:participant_left",
  "call:participant_removed",
  "call:reconnecting",
  "call:reconnected",
  "call:media_state",
  "call:error",
] as const;

export type CallSocketEvent =
  (typeof CALL_SOCKET_EVENTS)[number];

// =====================================================
// BACKEND EVENT PAYLOAD
// Matches build_call_event_payload() in Django.
// =====================================================

export interface CallSocketPayload {
  callId: string;
  roomId: string;
  callType: CallType;
  callScope: CallScope;
  status: string;
  initiatorId: string;
  chatId: string;
  createdAt: string;

  actorId?: string;
  startedAt?: string;
  endedAt?: string;

  // Optional event-specific information.
  userId?: string;
  micOn?: boolean;
  cameraOn?: boolean;
  message?: string;
  error?: string;

  [key: string]: unknown;
}

// =====================================================
// EVENT HANDLERS
// =====================================================

export type CallSocketHandlers = Partial<
  Record<
    CallSocketEvent,
    (payload: CallSocketPayload) => void
  >
>;

// =====================================================
// SUBSCRIBE
// Reuses the authenticated global socket.
// =====================================================

export function subscribeToCallSocket(
  socket: Socket | null | undefined,
  handlers: CallSocketHandlers
): () => void {
  if (!socket) {
    return () => {};
  }

  const registeredHandlers: Array<{
    event: CallSocketEvent;
    handler: (payload: CallSocketPayload) => void;
  }> = [];

  for (const event of CALL_SOCKET_EVENTS) {
    const callback = handlers[event];

    if (!callback) {
      continue;
    }

    const handler = (
      payload: CallSocketPayload
    ) => {
      if (
        !payload ||
        typeof payload !== "object" ||
        !payload.callId
      ) {
        console.warn(
          `[CallSocket] Invalid payload received for ${event}.`,
          payload
        );

        return;
      }

      try {
        callback(payload);
      } catch (error) {
        console.error(
          `[CallSocket] Error handling ${event}:`,
          error
        );
      }
    };

    socket.on(event, handler);

    registeredHandlers.push({
      event,
      handler,
    });
  }

  return () => {
    registeredHandlers.forEach(
      ({ event, handler }) => {
        socket.off(event, handler);
      }
    );
  };
}

// =====================================================
// CONNECTION STATUS
// =====================================================

export function isCallSocketConnected(
  socket: Socket | null | undefined
): boolean {
  return Boolean(socket?.connected);
}