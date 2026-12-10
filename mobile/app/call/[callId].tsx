import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

import {
  router,
  useLocalSearchParams,
} from "expo-router";

import { UserContext } from "@/components/UserContext";
import {
  useCallContext,
} from "@/components/calls/CallContext";

import CallScreen from "@/components/calls/CallScreen";
import type {
  CallStatusType,
} from "@/components/calls/CallStatus";

import useCall from "@/hooks/calls/useCall";

import {
  getCallDetails,
} from "@/lib/calls/callApi";

import type {
  Call,
  CallConnectionStatus,
} from "@/types/call";

// =====================================================
// STATUS MAPPING
// =====================================================

function getScreenStatus(
  status: CallConnectionStatus
): CallStatusType {
  switch (status) {
    case "calling":
    case "ringing":
    case "connecting":
    case "connected":
    case "reconnecting":
    case "ended":
    case "rejected":
    case "missed":
    case "busy":
    case "failed":
      return status;

    case "idle":
    default:
      return "calling";
  }
}

// =====================================================
// SCREEN
// =====================================================

export default function ActiveCallScreen() {
  const { callId: routeCallId } =
    useLocalSearchParams<{
      callId: string;
    }>();

  const userContext = useContext(UserContext);

  const {
    activeCall,
    callStatus,
    micEnabled,
    cameraEnabled,
    speakerEnabled,
    isConnecting,
    setActiveCall,
    toggleMicrophone,
    toggleCamera,
    toggleSpeaker,
    endCurrentCall,
  } = useCallContext();

  const {
    endCall,
    clearError,
    error,
  } = useCall();

  const currentUserId = Number(
    userContext?.user?.id
  );

  const callId = Number(routeCallId);

  const [call, setCall] = useState<Call | null>(
    activeCall?.id === callId
      ? activeCall
      : null
  );

  const [loading, setLoading] = useState(
    activeCall?.id !== callId
  );

  const [screenError, setScreenError] =
    useState<string | null>(null);

  const [duration, setDuration] = useState(0);

  // =====================================================
  // LOAD CALL
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const loadCall = async () => {
      if (!callId || Number.isNaN(callId)) {
        setScreenError("Invalid call.");
        setLoading(false);
        return;
      }

      if (activeCall?.id === callId) {
        setCall(activeCall);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setScreenError(null);

        const response =
          await getCallDetails(callId);

        if (!response?.success || !response.call) {
          throw new Error("Unable to load call details.");
        }

        if (!mounted) return;

        setCall(response.call);
        setActiveCall(response.call);
      } catch (err: any) {
        if (!mounted) return;

        setScreenError(
          err?.message || "Unable to load this call."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadCall();

    return () => {
      mounted = false;
    };
  }, [callId, activeCall, setActiveCall]);

  // =====================================================
  // KEEP CALL DATA UPDATED
  // =====================================================

  useEffect(() => {
    if (activeCall?.id === callId) {
      setCall(activeCall);
    }
  }, [activeCall, callId]);

  // =====================================================
  // CALL DURATION
  // =====================================================

  useEffect(() => {
    if (!call) return;

    setDuration(call.duration || 0);
  }, [call?.id, call?.duration]);

  useEffect(() => {
    if (callStatus !== "connected") {
      return;
    }

    const interval = setInterval(() => {
      setDuration((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [callStatus]);

  // =====================================================
  // FORMAT DURATION
  // =====================================================

  const formattedDuration = useMemo(() => {
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }, [duration]);

  // =====================================================
  // PARTICIPANTS
  // =====================================================

  const participants = useMemo(() => {
    if (!call?.participants) {
      return [];
    }

    return call.participants.map((participant) => ({
      id: participant.user.id,
      name: participant.user.username,
      avatar: participant.user.avatar ?? null,
      micEnabled: participant.mic_on,
      cameraEnabled: participant.camera_on,
      isSpeaking: false,
    }));
  }, [call?.participants]);

  // =====================================================
  // PRIVATE CALL PARTICIPANT
  // =====================================================

  const otherParticipant = useMemo(() => {
    if (!call) return null;

    const other = call.participants?.find(
      (participant) =>
        participant.user.id !== currentUserId
    );

    if (other) {
      return other.user;
    }

    if (call.initiator.id !== currentUserId) {
      return call.initiator;
    }

    return null;
  }, [call, currentUserId]);

  // =====================================================
  // CALL DISPLAY INFORMATION
  // =====================================================

  const callScope = call?.call_scope ?? "private";
  const callType = call?.call_type ?? "audio";

  const title =
    callScope === "group"
      ? "Group call"
      : otherParticipant?.username || "Unknown user";

  // =====================================================
  // END CALL
  // =====================================================

  const handleEndCall = useCallback(async () => {
    try {
      clearError();

      await endCall();

      router.replace("/main/home");
    } catch (err: any) {
      setScreenError(
        err?.message || "Unable to end the call."
      );
    }
  }, [endCall, clearError]);

  // =====================================================
  // BACK
  // =====================================================

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  // =====================================================
  // ADD PARTICIPANT
  // =====================================================

  const handleAddParticipant = useCallback(() => {
    // Participant invitation will be connected
    // when the add-participant flow is integrated.
  }, []);

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-800">
        <ActivityIndicator
          size="large"
          color="#22d3ee"
        />

        <Text className="mt-4 text-sm text-gray-400">
          Loading call...
        </Text>
      </View>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (!call || screenError) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-800 px-6">
        <Text className="text-center text-lg font-semibold text-white">
          {screenError || error || "Call not found."}
        </Text>

        <Text
          onPress={() => router.replace("/main/home")}
          className="mt-5 rounded-xl bg-cyan-500 px-6 py-3 font-semibold text-gray-950"
        >
          Return home
        </Text>
      </View>
    );
  }

  // =====================================================
  // CALL SCREEN
  // =====================================================

  return (
    <CallScreen
      callScope={callScope}
      callType={callType}
      title={title}
      name={otherParticipant?.username}
      avatar={otherParticipant?.avatar ?? null}
      participants={participants}
      currentUserId={currentUserId}
      status={getScreenStatus(callStatus)}
      duration={duration}
      micEnabled={micEnabled}
      speakerEnabled={speakerEnabled}
      cameraEnabled={cameraEnabled}
      disabled={isConnecting}
      onBack={handleBack}
      onToggleMicrophone={toggleMicrophone}
      onToggleSpeaker={toggleSpeaker}
      onToggleCamera={
        callType === "video"
          ? toggleCamera
          : undefined
      }
      onEndCall={handleEndCall}
      onAddParticipant={
        callScope === "group"
          ? handleAddParticipant
          : undefined
      }
    />
  );
}