import { useCallback, useState } from "react";

import {
  Call,
  CallConnectionStatus,
  CallParticipant,
  CallMediaState,
} from "@/types/call";

interface UseCallStateOptions {
  initialCall?: Call | null;
}

export default function useCallState({
  initialCall = null,
}: UseCallStateOptions = {}) {
  const [call, setCall] = useState<Call | null>(initialCall);

  const [status, setStatus] = useState<CallConnectionStatus>(
    initialCall?.status === "ongoing"
      ? "connected"
      : initialCall?.status === "ringing"
        ? "ringing"
        : "calling"
  );

  const [participants, setParticipants] = useState<CallParticipant[]>(
    initialCall?.participants ?? []
  );

  const [mediaState, setMediaState] = useState<CallMediaState>({
    micEnabled: true,
    cameraEnabled: true,
    speakerEnabled: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateCall = useCallback((updatedCall: Call | null) => {
    setCall(updatedCall);

    if (updatedCall?.participants) {
      setParticipants(updatedCall.participants);
    }
  }, []);

  const updateStatus = useCallback(
    (newStatus: CallConnectionStatus) => {
      setStatus(newStatus);
    },
    []
  );

  const updateParticipants = useCallback(
    (updatedParticipants: CallParticipant[]) => {
      setParticipants(updatedParticipants);
    },
    []
  );

  const addParticipant = useCallback(
    (participant: CallParticipant) => {
      setParticipants((previous) => {
        const exists = previous.some(
          (item) => String(item.id) === String(participant.id)
        );

        if (exists) {
          return previous.map((item) =>
            String(item.id) === String(participant.id)
              ? { ...item, ...participant }
              : item
          );
        }

        return [...previous, participant];
      });
    },
    []
  );

  const removeParticipant = useCallback((participantId: number | string) => {
    setParticipants((previous) =>
      previous.filter(
        (item) => String(item.id) !== String(participantId)
      )
    );
  }, []);

  const updateParticipant = useCallback(
    (
      participantId: number | string,
      updates: Partial<CallParticipant>
    ) => {
      setParticipants((previous) =>
        previous.map((participant) =>
          String(participant.id) === String(participantId)
            ? { ...participant, ...updates }
            : participant
        )
      );
    },
    []
  );

  const updateMediaState = useCallback(
    (updates: Partial<CallMediaState>) => {
      setMediaState((previous) => ({
        ...previous,
        ...updates,
      }));
    },
    []
  );

  const setMicrophone = useCallback((enabled: boolean) => {
    setMediaState((previous) => ({
      ...previous,
      micEnabled: enabled,
    }));
  }, []);

  const setCamera = useCallback((enabled: boolean) => {
    setMediaState((previous) => ({
      ...previous,
      cameraEnabled: enabled,
    }));
  }, []);

  const setSpeaker = useCallback((enabled: boolean) => {
    setMediaState((previous) => ({
      ...previous,
      speakerEnabled: enabled,
    }));
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setCall(null);
    setStatus("ended");
    setParticipants([]);

    setMediaState({
      micEnabled: true,
      cameraEnabled: true,
      speakerEnabled: false,
    });

    setLoading(false);
    setError(null);
  }, []);

  return {
    call,
    status,
    participants,
    mediaState,
    loading,
    error,

    setCall,
    setStatus,
    setParticipants,
    setLoading,
    setError,

    updateCall,
    updateStatus,
    updateParticipants,
    addParticipant,
    removeParticipant,
    updateParticipant,

    updateMediaState,
    setMicrophone,
    setCamera,
    setSpeaker,

    clearError,
    reset,
  };
}