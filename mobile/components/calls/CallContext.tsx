import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { UserContext } from "@/components/UserContext";
import type { Room } from "livekit-client";
import {
  emitCallTimelineRefresh,
} from "@/lib/calls/callTimelineEvents";

import type {
  Call,
  CallConnectionStatus,
  CallScope,
  CallType,
} from "@/types/call";

import {
  getLivekitToken,
  joinCall,
  leaveCall,
  endGroupCall,
  getCallDetails,
  updateCallMicrophone,
  updateCallCamera,
} from "@/lib/calls/callApi";

import livekitService from "@/lib/calls/livekitService";

import {
  subscribeToCallSocket,
  type CallSocketPayload,
} from "@/lib/calls/callSocket";

import {
  getSocket,
} from "@/lib/socket";

export interface CallDisplayMetadata {
  name: string;
  image: string | null;
}

export interface PendingOutgoingCall {
  chatId: number;
  callType: CallType;
  callScope: CallScope;
  displayMetadata: CallDisplayMetadata | null;
}

// =====================================================
// TYPES
// =====================================================

interface CallContextValue {
  activeCall: Call | null;
  room: Room | null;

  callStatus: CallConnectionStatus;
  callDisplayMetadata: CallDisplayMetadata | null;

  setCallDisplayMetadata: (
    metadata: CallDisplayMetadata | null
  ) => void;

  micEnabled: boolean;
  cameraEnabled: boolean;
  speakerEnabled: boolean;

  isConnecting: boolean;
  isInCall: boolean;

  setActiveCall: (call: Call | null) => void;

  startMediaConnection: (call: Call) => Promise<void>;
  
  pendingOutgoingCall: PendingOutgoingCall | null;

  beginPendingOutgoingCall: (
    pending: PendingOutgoingCall
  ) => void;
  
  showIncomingCallFallback: (
    callId: number
  ) => Promise<void>;
  
  clearPendingOutgoingCall: () => void;
  
  cancelPendingOutgoingCall: () => void;
  
  isPendingOutgoingCallCancelled: () => boolean;
  incomingCallFallback: boolean;

  toggleMicrophone: () => Promise<void>;
  toggleCamera: () => Promise<void>;
  toggleSpeaker: () => Promise<void>;

  endCurrentCall: () => Promise<void>;

  resetCall: () => void;
}

const CallContext = createContext<
  CallContextValue | undefined
>(undefined);

// =====================================================
// PROVIDER
// =====================================================

interface CallProviderProps {
  children: ReactNode;
}

export function CallProvider({
  children,
}: CallProviderProps) {
  const userContext = useContext(UserContext);
  const currentUserId = Number(userContext?.user?.id);
  const [callDisplayMetadata, setCallDisplayMetadata] = useState<CallDisplayMetadata | null>(null);

  const [activeCall, setActiveCall] =
    useState<Call | null>(null);

  const [pendingOutgoingCall, setPendingOutgoingCall] =
    useState<PendingOutgoingCall | null>(null);
  
  const pendingOutgoingCallRef =
    useRef<PendingOutgoingCall | null>(null);
  
  const pendingOutgoingCallCancelledRef =
    useRef(false);
  
  const [room, setRoom] = useState<Room | null>(null);
  
  const [
    incomingCallFallback,
    setIncomingCallFallback,
  ] = useState(false);

  const [callStatus, setCallStatus] =
    useState<CallConnectionStatus>("idle");

  const [micEnabled, setMicEnabled] =
    useState(true);

  const [cameraEnabled, setCameraEnabled] =
    useState(false);

  const [speakerEnabled, setSpeakerEnabled] =
    useState(true);

  const [isConnecting, setIsConnecting] =
    useState(false);

  const mountedRef = useRef(true);

  const activeCallRef = useRef<Call | null>(null);

  const connectingRef = useRef(false);
  const endingRef = useRef(false);
  
  const mediaRoomRef = useRef<Room | null>(null);
  
  const connectionPromiseRef = useRef<Promise<void> | null>(null);
  const connectionCallIdRef = useRef<number | null>(null);
  const connectionAttemptRef = useRef(0);

  // ---------------------------------------------------
  // KEEP REFS SYNCHRONIZED
  // ---------------------------------------------------

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  // ---------------------------------------------------
  // MOUNT CLEANUP
  // ---------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ---------------------------------------------------
  // SET ACTIVE CALL
  // ---------------------------------------------------

  const updateActiveCall = useCallback(
    (call: Call | null) => {
      activeCallRef.current = call;
      setActiveCall(call);
    },
    []
  );

  // ---------------------------------------------------
  // PENDING OUTGOING CALL
  // ---------------------------------------------------
  
  const beginPendingOutgoingCall = useCallback(
    (pending: PendingOutgoingCall) => {
      pendingOutgoingCallCancelledRef.current = false;
  
      pendingOutgoingCallRef.current = pending;
  
      setPendingOutgoingCall(pending);
    },
    []
  );
  
  const clearPendingOutgoingCall = useCallback(() => {
    pendingOutgoingCallRef.current = null;
  
    pendingOutgoingCallCancelledRef.current = false;
  
    setPendingOutgoingCall(null);
  }, []);
  
  const cancelPendingOutgoingCall = useCallback(() => {
    pendingOutgoingCallCancelledRef.current = true;
  
    pendingOutgoingCallRef.current = null;
  
    setPendingOutgoingCall(null);
  }, []);
  
  const isPendingOutgoingCallCancelled = useCallback(() => {
    return pendingOutgoingCallCancelledRef.current;
  }, []);
  
  // ---------------------------------------------------
  // RESET CALL
  // ---------------------------------------------------

  const resetCall = useCallback(() => {
    connectionAttemptRef.current += 1;
    connectionPromiseRef.current = null;
    connectionCallIdRef.current = null;
    activeCallRef.current = null;
    mediaRoomRef.current = null;

    connectingRef.current = false;
    endingRef.current = false;

    setActiveCall(null);
    setRoom(null);
    setCallDisplayMetadata(null);

    setCallStatus("idle");
    setIncomingCallFallback(false);
  
    pendingOutgoingCallRef.current = null;
    pendingOutgoingCallCancelledRef.current = false;
  
    setPendingOutgoingCall(null);

    setMicEnabled(true);
    setCameraEnabled(false);
    setSpeakerEnabled(true);

    setIsConnecting(false);
  }, []);

  // ---------------------------------------------------
  // REFRESH CALL FROM DJANGO
  // ---------------------------------------------------

  const refreshCall = useCallback(
    async (callId: number): Promise<Call | null> => {
      try {
        const response = await getCallDetails(callId);

        if (!mountedRef.current) {
          return null;
        }

        const updatedCall = response.call;

        const currentCall = activeCallRef.current;

        // Do not replace an unrelated active call.
        if (
          currentCall &&
          currentCall.id !== updatedCall.id
        ) {
          return null;
        }

        updateActiveCall(updatedCall);

        return updatedCall;
      } catch (error) {
        console.error(
          "[CallContext] Unable to refresh call:",
          error
        );

        return null;
      }
    },
    [updateActiveCall]
  );
  
  // ---------------------------------------------------
  // TIMELINE INCOMING CALL FALLBACK
  // ---------------------------------------------------
  
  const showIncomingCallFallback = useCallback(
    async (callId: number) => {
      if (
        !Number.isSafeInteger(callId) ||
        callId <= 0
      ) {
        return;
      }
  
      const currentCall = activeCallRef.current;
  
      // Already displaying this incoming call.
      if (
        currentCall?.id === callId &&
        callStatus === "ringing"
      ) {
        return;
      }
  
      // Never replace another active call.
      if (
        currentCall &&
        currentCall.id !== callId
      ) {
        return;
      }
  
      try {
        console.log(
          "[CallContext] Activating timeline fallback:",
          callId
        );
  
        const call = await refreshCall(callId);
  
        if (!call || !mountedRef.current) {
          return;
        }
  
        // Ensure the fetched call is still the active call.
        if (
          activeCallRef.current?.id !== callId
        ) {
          return;
        }
  
        // Only allow genuinely active incoming calls.
        if (
          !call.is_active ||
          call.status !== "ringing" ||
          Number(call.initiator?.id) === currentUserId
        ) {
          console.log(
            "[CallContext] Fallback rejected: call is no longer ringing.",
            callId
          );
  
          return;
        }
  
        setIncomingCallFallback(true);
  
        setCallStatus("ringing");
  
        console.log(
          "[CallContext] Timeline fallback activated:",
          callId
        );
  
      } catch (error) {
        console.error(
          "[CallContext] Timeline fallback failed:",
          error
        );
      }
    },
    [
      callStatus,
      currentUserId,
      refreshCall,
    ]
  );

  // ---------------------------------------------------
  // HANDLE REMOTE CALL TERMINATION
  // ---------------------------------------------------

  const handleRemoteTermination = useCallback(
    async (payload: CallSocketPayload) => {
      const callId = Number(payload.callId);
  
      emitCallTimelineRefresh({
        callId,
        reason: "ended",
      });
  
      const currentCall = activeCallRef.current;
  
      if (
        !currentCall ||
        currentCall.id !== callId
      ) {
        return;
      }
  
      if (endingRef.current) {
        return;
      }
  
      endingRef.current = true;

      try {
        await livekitService.disconnect();
      } catch (error) {
        console.error(
          "[CallContext] Remote disconnect error:",
          error
        );
      } finally {
        if (mountedRef.current) {
          resetCall();
        }
      }
    },
    [resetCall]
  );

  // ---------------------------------------------------
  // HANDLE INCOMING CALL
  // ---------------------------------------------------

  const handleIncomingCall = useCallback(
    async (payload: CallSocketPayload) => {
      const callId = Number(payload.callId);

      if (!Number.isSafeInteger(callId) || callId <= 0) {
        return;
      }

      const currentCall = activeCallRef.current;

      // Ignore duplicate incoming events.
      if (currentCall?.id === callId) {
        return;
      }

      // Do not replace an existing call.
      if (currentCall) {
        console.warn(
          "[CallContext] Incoming call received while another call is active."
        );
        return;
      }

      const incomingCall = await refreshCall(callId);

      if (!incomingCall || !mountedRef.current) {
        return;
      }

      setIncomingCallFallback(false);
      setCallStatus("ringing");
    },
    [refreshCall]
  );

  // ---------------------------------------------------
  // HANDLE CALL UPDATES
  // ---------------------------------------------------

  const handleCallUpdate = useCallback(
    async (payload: CallSocketPayload) => {
      const callId = Number(payload.callId);
  
      if (!Number.isSafeInteger(callId) || callId <= 0) {
        return;
      }
  
      emitCallTimelineRefresh({
        callId,
        reason: "updated",
      });
  
      const currentCall = activeCallRef.current;
  
      if (!currentCall || currentCall.id !== callId) {
        return;
      }
  
      const updatedCall = await refreshCall(callId);

      if (
        updatedCall &&
        updatedCall.status !== "ringing"
      ) {
        setIncomingCallFallback(false);
      }
    },
    [refreshCall]
  );

  // ---------------------------------------------------
  // SOCKET EVENT SUBSCRIPTION
  // Uses the existing authenticated global socket.
  // ---------------------------------------------------
  
  useEffect(() => {
    let mounted = true;
  
    let unsubscribe: (() => void) | null = null;
  
    const initializeCallSocket = async () => {
      try {
        const socket = await getSocket();
  
        if (!mounted) {
          return;
        }
  
        if (!socket) {
          console.warn(
            "[CallContext] Global socket unavailable."
          );
          return;
        }
  
        console.log(
          "[CallContext] Registering call listeners.",
          {
            socketId: socket.id,
            connected: socket.connected,
          }
        );
  
        unsubscribe = subscribeToCallSocket(
          socket,
          {
            "call:incoming": (payload) => {
              console.log(
                "📞 [CallContext] INCOMING CALL EVENT:",
                payload
              );
  
              void handleIncomingCall(payload);
            },
  
            "call:ringing": handleCallUpdate,
  
            "call:accepted": (payload) => {
              console.log(
                "📞 [CALL ACCEPTED EVENT RECEIVED]",
                payload
              );
            
              void handleCallUpdate(payload);
            },
  
            "call:rejected": handleCallUpdate,
  
            "call:busy": handleCallUpdate,
  
            "call:cancelled": handleRemoteTermination,
  
            "call:missed": handleRemoteTermination,
  
            "call:ended": handleRemoteTermination,
  
            "call:participant_joined": handleCallUpdate,
  
            "call:participant_left": handleCallUpdate,
  
            "call:participant_removed": handleCallUpdate,
  
            "call:reconnecting": handleCallUpdate,
  
            "call:reconnected": handleCallUpdate,
  
            "call:media_state": handleCallUpdate,
  
            "call:error": (payload) => {
              console.error(
                "[CallContext] Call signaling error:",
                payload.message || payload.error
              );
            },
          }
        );
  
        console.log(
          "✅ [CallContext] Call listeners registered."
        );
  
      } catch (error) {
        console.error(
          "[CallContext] Socket subscription failed:",
          error
        );
      }
    };
  
    void initializeCallSocket();
  
    return () => {
      mounted = false;
  
      unsubscribe?.();
  
      console.log(
        "[CallContext] Call listeners removed."
      );
    };
  }, [
    handleIncomingCall,
    handleCallUpdate,
    handleRemoteTermination,
  ]);

  // ---------------------------------------------------
  // START MEDIA CONNECTION
  // ---------------------------------------------------

  const startMediaConnection = useCallback(
    async (call: Call): Promise<void> => {
      // Reuse an existing connection attempt for this same call.
      if (connectionPromiseRef.current) {
        if (connectionCallIdRef.current === call.id) {
          return connectionPromiseRef.current;
        }
  
        throw new Error(
          "Another call connection is already in progress."
        );
      }
  
      if (endingRef.current) {
        throw new Error("The current call is ending.");
      }
  
      if (
        activeCallRef.current &&
        activeCallRef.current.id !== call.id
      ) {
        throw new Error("Another call is already active.");
      }
  
      if (
        !call.is_active ||
        !["ringing", "ongoing"].includes(call.status)
      ) {
        throw new Error("This call is no longer active.");
      }
  
      const attempt = ++connectionAttemptRef.current;
  
      const assertConnectionIsCurrent = () => {
        if (
          !mountedRef.current ||
          endingRef.current ||
          connectionAttemptRef.current !== attempt
        ) {
          throw new Error("Call connection was cancelled.");
        }
      };
  
      connectingRef.current = true;
      endingRef.current = false;
  
      setIsConnecting(true);
      setCallStatus("connecting");
  
      updateActiveCall(call);
  
      const connectionPromise = (async () => {
        let connectedRoom: Room | null = null;
  
        try {
          const tokenData = await getLivekitToken(call.id);
  
          assertConnectionIsCurrent();
  
          connectedRoom = await livekitService.connect({
            tokenData,
          });
  
          assertConnectionIsCurrent();
  
          await joinCall(call.id);
  
          assertConnectionIsCurrent();
  
          mediaRoomRef.current = connectedRoom;
  
          setRoom(connectedRoom);
          setMicEnabled(true);
  
          const videoEnabled = call.call_type === "video";
  
          setCameraEnabled(videoEnabled);
          setCallStatus("connected");
        } catch (error) {
          // Only clean up the room created by this attempt.
          if (
            connectedRoom &&
            livekitService.getRoom() === connectedRoom
          ) {
            try {
              await livekitService.disconnect();
            } catch (disconnectError) {
              console.error(
                "[CallContext] Connection cleanup failed:",
                disconnectError
              );
            }
          }
  
          if (
            mountedRef.current &&
            connectionAttemptRef.current === attempt &&
            !endingRef.current
          ) {
            setCallStatus("failed");
          }
  
          console.error(
            "[CallContext] Media connection failed:",
            error
          );
  
          throw error;
        } finally {
          if (connectionAttemptRef.current === attempt) {
            connectingRef.current = false;
  
            if (mountedRef.current) {
              setIsConnecting(false);
            }
          }
        }
      })();
  
      connectionPromiseRef.current = connectionPromise;
      connectionCallIdRef.current = call.id;
  
      try {
        await connectionPromise;
      } finally {
        if (connectionPromiseRef.current === connectionPromise) {
          connectionPromiseRef.current = null;
          connectionCallIdRef.current = null;
        }
      }
    },
    [updateActiveCall]
  );

  // ---------------------------------------------------
  // MICROPHONE
  // ---------------------------------------------------

  const toggleMicrophone = useCallback(
    async () => {
      const nextValue = !micEnabled;

      await livekitService.setMicrophoneEnabled(
        nextValue
      );

      try {
        const call = activeCallRef.current;

        if (call) {
          await updateCallMicrophone(
            call.id,
            nextValue
          );
        }

        setMicEnabled(nextValue);
      } catch (error) {
        await livekitService.setMicrophoneEnabled(
          !nextValue
        );

        throw error;
      }
    },
    [micEnabled]
  );

  // ---------------------------------------------------
  // CAMERA
  // ---------------------------------------------------

  const toggleCamera = useCallback(
    async () => {
      const nextValue = !cameraEnabled;

      await livekitService.setCameraEnabled(
        nextValue
      );

      try {
        const call = activeCallRef.current;

        if (call) {
          await updateCallCamera(
            call.id,
            nextValue
          );
        }

        setCameraEnabled(nextValue);
      } catch (error) {
        await livekitService.setCameraEnabled(
          !nextValue
        );

        throw error;
      }
    },
    [cameraEnabled]
  );

  // ---------------------------------------------------
  // SPEAKER
  // ---------------------------------------------------

  const toggleSpeaker = useCallback(
    async () => {
      const nextValue = !speakerEnabled;

      await livekitService.setSpeakerEnabled(
        nextValue
      );

      setSpeakerEnabled(nextValue);
    },
    [speakerEnabled]
  );

  // ---------------------------------------------------
  // END CURRENT CALL
  // ---------------------------------------------------
  
  const endCurrentCall = useCallback(
    async () => {
      const call = activeCallRef.current;
  
      if (endingRef.current) {
        return;
      }
  
      endingRef.current = true;
      connectionAttemptRef.current += 1;
  
      try {
        await livekitService.disconnect();
  
        if (call) {
          const isInitiator =
            Number.isSafeInteger(currentUserId) &&
            currentUserId > 0 &&
            Number(call.initiator.id) === currentUserId;
  
          // Only the group-call initiator ends the entire call.
          if (
            call.call_scope === "group" &&
            isInitiator
          ) {
            await endGroupCall(call.id);
          } else {
            await leaveCall(call.id);
          }
          
          emitCallTimelineRefresh({
            callId: call.id,
            reason:
              call.call_scope === "group" && isInitiator
                ? "ended"
                : "left",
          });
        }
      } finally {
        if (mountedRef.current) {
          resetCall();
        }
      }
    },
    [currentUserId, resetCall]
  );

  // ---------------------------------------------------
  // CONTEXT VALUE
  // ---------------------------------------------------

  const value: CallContextValue = {
    activeCall,
    room,
    callDisplayMetadata,
    setCallDisplayMetadata,

    callStatus,

    micEnabled,
    cameraEnabled,
    speakerEnabled,

    isConnecting,

    isInCall: callStatus === "connected",

    setActiveCall: updateActiveCall,
    incomingCallFallback,

    startMediaConnection,
    pendingOutgoingCall,
    showIncomingCallFallback,

    beginPendingOutgoingCall,
    clearPendingOutgoingCall,
    cancelPendingOutgoingCall,
    isPendingOutgoingCallCancelled,

    toggleMicrophone,
    toggleCamera,
    toggleSpeaker,

    endCurrentCall,

    resetCall,
  };

  return (
    <CallContext.Provider value={value}>
      {children}
    </CallContext.Provider>
  );
}

// =====================================================
// HOOK
// =====================================================

export function useCallContext() {
  const context = useContext(CallContext);

  if (!context) {
    throw new Error(
      "useCallContext must be used inside CallProvider."
    );
  }

  return context;
}

export default CallContext;