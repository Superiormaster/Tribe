import { useCallback, useMemo, useState } from "react";

import { CallParticipant } from "@/types/call";

interface UseCallParticipantsOptions {
  initialParticipants?: CallParticipant[];
  currentUserId?: number | string;
}

type ManagedCallParticipant = CallParticipant & {
  isSpeaking?: boolean;
};

export default function useCallParticipants({
  initialParticipants = [],
  currentUserId,
}: UseCallParticipantsOptions = {}) {
  const [participants, setParticipants] =
    useState<ManagedCallParticipant[]>(initialParticipants);

  const addParticipant = useCallback(
    (participant: ManagedCallParticipant) => {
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

  const removeParticipant = useCallback(
    (participantId: number | string) => {
      setParticipants((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(participantId)
        )
      );
    },
    []
  );

  const updateParticipant = useCallback(
    (
      participantId: number | string,
      updates: Partial<ManagedCallParticipant>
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

  const setSpeaking = useCallback(
    (participantId: number | string, isSpeaking: boolean) => {
      setParticipants((previous) =>
        previous.map((participant) =>
          String(participant.id) === String(participantId)
            ? { ...participant, isSpeaking }
            : participant
        )
      );
    },
    []
  );

  const setMicrophone = useCallback(
    (participantId: number | string, micEnabled: boolean) => {
      updateParticipant(participantId, { mic_on: micEnabled });
    },
    [updateParticipant]
  );

  const setCamera = useCallback(
    (participantId: number | string, cameraEnabled: boolean) => {
      updateParticipant(participantId, { camera_on: cameraEnabled });
    },
    [updateParticipant]
  );

  const replaceParticipants = useCallback(
    (updatedParticipants: ManagedCallParticipant[]) => {
      setParticipants(updatedParticipants);
    },
    []
  );

  const clearParticipants = useCallback(() => {
    setParticipants([]);
  }, []);

  const currentParticipant = useMemo(
    () =>
      participants.find(
        (participant) =>
          currentUserId !== undefined &&
          String(participant.id) === String(currentUserId)
      ) ?? null,
    [participants, currentUserId]
  );

  const otherParticipants = useMemo(
    () =>
      participants.filter(
        (participant) =>
          currentUserId === undefined ||
          String(participant.id) !== String(currentUserId)
      ),
    [participants, currentUserId]
  );

  const speakingParticipants = useMemo(
    () => participants.filter((participant) => participant.isSpeaking),
    [participants]
  );

  return {
    participants,
    participantCount: participants.length,
    currentParticipant,
    otherParticipants,
    speakingParticipants,

    addParticipant,
    removeParticipant,
    updateParticipant,

    setSpeaking,
    setMicrophone,
    setCamera,

    replaceParticipants,
    clearParticipants,
  };
}