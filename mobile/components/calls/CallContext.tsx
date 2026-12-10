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

import type {
  Call,
  CallConnectionStatus,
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
  useGlobalSocketContext,
} from "@/components/GlobalSocketProvider";

export interface CallDisplayMetadata {
  name: string;
  image: string | null;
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
  const { socketRef } = useGlobalSocketContext();
  const userContext = useContext(UserContext);
  const currentUserId = Number(userContext?.user?.id);
  const [callDisplayMetadata, setCallDisplayMetadata] = useState<CallDisplayMetadata | null>(null);

  const [activeCall, setActiveCall] =
    useState<Call | null>(null);

  const [room, setRoom] = useState<Room | null>(null);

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
  // RESET CALL
  // ---------------------------------------------------

  const resetCall = useCallback(() => {
    activeCallRef.current = null;
    mediaRoomRef.current = null;

    connectingRef.current = false;
    endingRef.current = false;

    setActiveCall(null);
    setRoom(null);
    setCallDisplayMetadata(null);

    setCallStatus("idle");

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
  // HANDLE REMOTE CALL TERMINATION
  // ---------------------------------------------------

  const handleRemoteTermination = useCallback(
    async (payload: CallSocketPayload) => {
      const currentCall = activeCallRef.current;

      const callId = Number(payload.callId);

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

      const currentCall = activeCallRef.current;

      if (!currentCall || currentCall.id !== callId) {
        return;
      }

      await refreshCall(callId);
    },
    [refreshCall]
  );

  // ---------------------------------------------------
  // SOCKET EVENT SUBSCRIPTION
  // ---------------------------------------------------

  useEffect(() => {
    const socket = socketRef.current;

    if (!socket) {
      return;
    }

    const unsubscribe = subscribeToCallSocket(
      socket,
      {
        "call:incoming": handleIncomingCall,

        "call:ringing": handleCallUpdate,

        "call:accepted": handleCallUpdate,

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

    return unsubscribe;
  }, [
    socketRef,
    handleIncomingCall,
    handleCallUpdate,
    handleRemoteTermination,
  ]);

  // ---------------------------------------------------
  // START MEDIA CONNECTION
  // ---------------------------------------------------

  const startMediaConnection = useCallback(
    async (call: Call): Promise<void> => {
      if (connectingRef.current) {
        throw new Error(
          "A call connection is already in progress."
        );
      }
  
      if (
        activeCallRef.current &&
        activeCallRef.current.id !== call.id
      ) {
        throw new Error(
          "Another call is already active."
        );
      }
  
      connectingRef.current = true;
      endingRef.current = false;
  
      setIsConnecting(true);
      setCallStatus("connecting");
  
      updateActiveCall(call);
  
      let connectedRoom: Room | null = null;
  
      try {
        // 1. Obtain authorized LiveKit credentials.
        const tokenData = await getLivekitToken(
          call.id
        );
  
        // 2. Connect to the LiveKit room.
        // This must resolve only after room connection succeeds.
        connectedRoom = await livekitService.connect({
          tokenData,
        });
  
        if (!mountedRef.current) {
          await livekitService.disconnect();
          return;
        }
  
        // 3. Now that media connection succeeded,
        // register participation in Django.
        try {
          await joinCall(call.id);
        } catch (error) {
          // Do not leave the user connected to LiveKit
          // if Django rejects the join operation.
          await livekitService.disconnect();
  
          throw error;
        }
  
        if (!mountedRef.current) {
          await livekitService.disconnect();
          return;
        }
  
        mediaRoomRef.current = connectedRoom;
  
        setRoom(connectedRoom);
  
        setMicEnabled(true);
  
        const videoEnabled =
          call.call_type === "video";
  
        setCameraEnabled(videoEnabled);
  
        setCallStatus("connected");
  
      } catch (error) {
        console.error(
          "[CallContext] Media connection failed:",
          error
        );
  
        if (connectedRoom) {
          try {
            await livekitService.disconnect();
          } catch (disconnectError) {
            console.error(
              "[CallContext] Cleanup failed:",
              disconnectError
            );
          }
        }
  
        if (mountedRef.current) {
          setCallStatus("failed");
        }
  
        throw error;
  
      } finally {
        connectingRef.current = false;
  
        if (mountedRef.current) {
          setIsConnecting(false);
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
            // Other participants leave without ending the group call.
            await leaveCall(call.id);
          }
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

    startMediaConnection,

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