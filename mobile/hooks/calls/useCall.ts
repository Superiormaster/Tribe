import {
  useCallback,
  useState,
} from "react";

import {
  Call,
  CallScope,
  CallType,
} from "@/types/call";
import {
  emitCallTimelineRefresh,
} from "@/lib/calls/callTimelineEvents";

import {
  startCall as createCallRequest,
  acceptCall as acceptCallRequest,
  rejectCall as rejectCallRequest,
  cancelCall as cancelCallRequest,
  getActiveCalls,
  getCallHistory,
  getMissedCalls,
} from "@/lib/calls/callApi";

import type {
  CallDisplayMetadata,
} from "@/components/calls/CallContext";
import {
  useCallContext,
} from "@/components/calls/CallContext";

// =====================================================
// TYPES
// =====================================================

interface UseCallReturn {
  activeCall: Call | null;

  activeCalls: Call[];
  callHistory: Call[];
  missedCalls: Call[];

  isLoading: boolean;
  error: string | null;

  startCall: (
    chatId: number,
    type: CallType,
    scope?: CallScope,
    displayMetadata?: CallDisplayMetadata
  ) => Promise<Call>;

  acceptIncomingCall: (
    call: Call
  ) => Promise<Call>;

  rejectIncomingCall: (
    callId: number
  ) => Promise<void>;

  cancelOutgoingCall: (
    callId?: number
  ) => Promise<void>;

  endCall: () => Promise<void>;

  loadActiveCalls: () => Promise<Call[]>;
  loadCallHistory: () => Promise<Call[]>;
  loadMissedCalls: () => Promise<Call[]>;

  clearError: () => void;
}

// =====================================================
// ERROR HELPER
// =====================================================

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong while handling the call.";
}

// =====================================================
// HOOK
// =====================================================

export default function useCall(): UseCallReturn {
  const {
    activeCall,
    setActiveCall,
    setCallDisplayMetadata,
    startMediaConnection,
    endCurrentCall,
    resetCall,
  
    pendingOutgoingCall,
    beginPendingOutgoingCall,
    clearPendingOutgoingCall,
    isPendingOutgoingCallCancelled,
  } = useCallContext();

  const [activeCalls, setActiveCalls] =
    useState<Call[]>([]);

  const [callHistory, setCallHistory] =
    useState<Call[]>([]);

  const [missedCalls, setMissedCalls] =
    useState<Call[]>([]);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // ---------------------------------------------------
  // START CALL
  // ---------------------------------------------------
  
  const startCall = useCallback(
    async (
      chatId: number,
      type: CallType,
      scope?: CallScope,
      displayMetadata?: CallDisplayMetadata
    ): Promise<Call> => {
      if (!Number.isSafeInteger(chatId) || chatId <= 0) {
        throw new Error("Invalid chat ID.");
      }
  
      if (activeCall || pendingOutgoingCall) {
        throw new Error("You already have an active call.");
      }
  
      const callScope = scope ?? "private";
  
      const metadata = displayMetadata ?? null;
  
      setIsLoading(true);
      setError(null);
  
      // SHOW OUTGOING MODAL IMMEDIATELY.
      beginPendingOutgoingCall({
        chatId,
        callType: type,
        callScope,
        displayMetadata: metadata,
      });
  
      try {
        const response = await createCallRequest(
          chatId,
          type,
          callScope
        );
  
        if (!response.success || !response.call) {
          throw new Error("Unable to create the call.");
        }
  
        const call = response.call;
  
        // Check whether the user pressed End Call
        // while Django was creating the call.
        const wasCancelled =
          isPendingOutgoingCallCancelled();
  
        clearPendingOutgoingCall();
  
        // If cancelled, cancel the actual backend call
        // now that its ID is available.
        if (wasCancelled) {
          try {
            await cancelCallRequest(call.id);
        
            emitCallTimelineRefresh({
              callId: call.id,
              reason: "cancelled",
            });
        
            resetCall();
        
            return call;
          } catch (cancelError) {
            // Cancellation failed. Keep the real call
            // visible so the user can try ending it again.
            setCallDisplayMetadata(metadata);
  
            setActiveCall(call);
  
            throw cancelError;
          }
        }
  
        // Convert pending call into the real call.
        setCallDisplayMetadata(metadata);
  
        setActiveCall(call);
  
        // Do not connect to LiveKit here.
        // Wait until the recipient joins.
  
        return call;
  
      } catch (err) {
        const message = getErrorMessage(err);
  
        setError(message);
  
        clearPendingOutgoingCall();
  
        throw err;
  
      } finally {
        setIsLoading(false);
      }
    },
    [
      activeCall,
      pendingOutgoingCall,
      beginPendingOutgoingCall,
      clearPendingOutgoingCall,
      isPendingOutgoingCallCancelled,
      setActiveCall,
      setCallDisplayMetadata,
      resetCall,
    ]
  );

  // ---------------------------------------------------
  // ACCEPT INCOMING CALL
  // ---------------------------------------------------
  
  const acceptIncomingCall = useCallback(
    async (call: Call): Promise<Call> => {
      if (!call?.id) {
        throw new Error("Invalid call.");
      }
  
      if (activeCall && activeCall.id !== call.id) {
        throw new Error(
          "Another call is already active."
        );
      }
  
      setIsLoading(true);
      setError(null);
  
      try {
        console.log(
          "[CALL] Accepting incoming call:",
          call.id
        );
  
        const response = await acceptCallRequest(
          call.id
        );
  
        if (!response.success || !response.call) {
          throw new Error(
            "Unable to accept this call."
          );
        }
  
        // Update shared call state immediately.
        setActiveCall(response.call);

        console.log(
          "[CALL] Incoming call accepted:",
          response.call.id,
          response.call.status
        );
  
        return response.call;
  
        // IMPORTANT:
        // Do not wait for LiveKit here.
        // Navigation must happen immediately after acceptance.
  
      } catch (err) {
        const message = getErrorMessage(err);
  
        setError(message);
  
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [
      activeCall,
      setActiveCall,
    ]
  );

  // ---------------------------------------------------
  // REJECT INCOMING CALL
  // ---------------------------------------------------

  const rejectIncomingCall = useCallback(
    async (callId: number): Promise<void> => {
      if (!Number.isSafeInteger(callId) || callId <= 0) {
        throw new Error("Invalid call ID.");
      }

      setIsLoading(true);
      setError(null);

      try {
        await rejectCallRequest(callId);

        emitCallTimelineRefresh({
          callId,
          reason: "rejected",
        });
  
        if (activeCall?.id === callId) {
          resetCall();
        }
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [activeCall, resetCall]
  );

  // ---------------------------------------------------
  // CANCEL OUTGOING CALL
  // ---------------------------------------------------

  const cancelOutgoingCall = useCallback(
    async (callId?: number): Promise<void> => {
      const targetCallId = callId ?? activeCall?.id;

      if (!targetCallId) {
        throw new Error("No active call to cancel.");
      }

      setIsLoading(true);
      setError(null);

      try {
        await cancelCallRequest(targetCallId);

        emitCallTimelineRefresh({
          callId: targetCallId,
          reason: "cancelled",
        });
  
        if (activeCall?.id === targetCallId) {
          resetCall();
        }
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [activeCall, resetCall]
  );

  // ---------------------------------------------------
  // END ACTIVE CALL
  // ---------------------------------------------------

  const endCall = useCallback(
    async (): Promise<void> => {
      setError(null);

      try {
        await endCurrentCall();
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      }
    },
    [endCurrentCall]
  );

  // ---------------------------------------------------
  // LOAD ACTIVE CALLS
  // ---------------------------------------------------

  const loadActiveCalls = useCallback(
    async (): Promise<Call[]> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getActiveCalls();

        const calls = response.calls ?? [];

        setActiveCalls(calls);

        return calls;
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ---------------------------------------------------
  // LOAD CALL HISTORY
  // ---------------------------------------------------

  const loadCallHistory = useCallback(
    async (): Promise<Call[]> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getCallHistory();

        const calls = response.calls ?? [];

        setCallHistory(calls);

        return calls;
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ---------------------------------------------------
  // LOAD MISSED CALLS
  // ---------------------------------------------------

  const loadMissedCalls = useCallback(
    async (): Promise<Call[]> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getMissedCalls();

        const calls = response.calls ?? [];

        setMissedCalls(calls);

        return calls;
      } catch (err) {
        const message = getErrorMessage(err);

        setError(message);

        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ---------------------------------------------------
  // CLEAR ERROR
  // ---------------------------------------------------

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // ---------------------------------------------------
  // RETURN
  // ---------------------------------------------------

  return {
    activeCall,

    activeCalls,
    callHistory,
    missedCalls,

    isLoading,
    error,

    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    cancelOutgoingCall,
    endCall,

    loadActiveCalls,
    loadCallHistory,
    loadMissedCalls,

    clearError,
  };
}