import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  RoomEvent,
  Track,
  type Room,
  type Participant,
  type TrackPublication,
} from "livekit-client";
import type { TrackReference } from "@livekit/components-core";

import { useCallContext } from "@/components/calls/CallContext";

// =====================================================
// TYPES
// =====================================================

export interface LiveKitParticipantState {
  id: string;
  identity: string;
  name: string;

  isLocal: boolean;
  isSpeaking: boolean;

  micEnabled: boolean;
  cameraEnabled: boolean;

  microphoneTrack?: Track;
  cameraTrack?: Track;
  cameraTrackReference?: TrackReference;
}

export interface UseLiveKitReturn {
  room: Room | null;

  isConnected: boolean;
  isConnecting: boolean;
  connectionState: string;

  localParticipant: LiveKitParticipantState | null;

  remoteParticipants: LiveKitParticipantState[];

  participants: LiveKitParticipantState[];

  localVideoTrack?: Track;

  refreshParticipants: () => void;
}

// =====================================================
// HELPERS
// =====================================================

function getPublication(
  participant: Participant,
  source: Track.Source
): TrackPublication | undefined {
  return participant.getTrackPublication(source);
}

function getParticipantState(
  participant: Participant,
  isLocal = false
): LiveKitParticipantState {
  const microphonePublication = getPublication(
    participant,
    Track.Source.Microphone
  );

  const cameraPublication = getPublication(
    participant,
    Track.Source.Camera
  );

  const microphoneTrack =
    microphonePublication?.track;

  const cameraTrack =
    cameraPublication?.track;

  const cameraTrackReference: TrackReference | undefined =
    cameraPublication?.track
      ? {
          participant,
          publication: cameraPublication,
          source: Track.Source.Camera,
        }
      : undefined;
  
  return {
    id: participant.identity,

    identity: participant.identity,

    name:
      participant.name ||
      participant.identity,

    isLocal,
    cameraTrackReference,

    isSpeaking: participant.isSpeaking,

    micEnabled:
      Boolean(microphonePublication) &&
      !microphonePublication?.isMuted,

    cameraEnabled:
      Boolean(cameraPublication) &&
      !cameraPublication?.isMuted,

    microphoneTrack,

    cameraTrack,
  };
}

// =====================================================
// HOOK
// =====================================================

export default function useLiveKit(): UseLiveKitReturn {
  const {
    room,
    isConnecting,
  } = useCallContext();

  const [participants, setParticipants] =
    useState<LiveKitParticipantState[]>([]);

  const [connectionState, setConnectionState] =
    useState<string>("disconnected");

  // ---------------------------------------------------
  // REFRESH PARTICIPANTS
  // ---------------------------------------------------

  const refreshParticipants = useCallback(() => {
    if (!room) {
      setParticipants([]);
      return;
    }

    const currentParticipants: LiveKitParticipantState[] = [];

    // Local participant
    if (room.localParticipant) {
      currentParticipants.push(
        getParticipantState(
          room.localParticipant,
          true
        )
      );
    }

    // Remote participants
    room.remoteParticipants.forEach(
      (participant) => {
        currentParticipants.push(
          getParticipantState(
            participant,
            false
          )
        );
      }
    );

    setParticipants(currentParticipants);
  }, [room]);

  // ---------------------------------------------------
  // ROOM EVENTS
  // ---------------------------------------------------

  useEffect(() => {
    if (!room) {
      setParticipants([]);
      setConnectionState("disconnected");
      return;
    }

    const updateState = () => {
      setConnectionState(room.state);
      refreshParticipants();
    };

    const events = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,

      RoomEvent.TrackPublished,
      RoomEvent.TrackUnpublished,

      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,

      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,

      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,

      RoomEvent.ActiveSpeakersChanged,

      RoomEvent.ConnectionStateChanged,

      RoomEvent.Reconnected,
      RoomEvent.Reconnecting,
      RoomEvent.Disconnected,
    ];

    events.forEach((event) => {
      room.on(event, updateState);
    });

    updateState();

    return () => {
      events.forEach((event) => {
        room.off(event, updateState);
      });
    };
  }, [room, refreshParticipants]);

  // ---------------------------------------------------
  // LOCAL PARTICIPANT
  // ---------------------------------------------------

  const localParticipant = useMemo(() => {
    return (
      participants.find(
        (participant) => participant.isLocal
      ) ?? null
    );
  }, [participants]);

  // ---------------------------------------------------
  // REMOTE PARTICIPANTS
  // ---------------------------------------------------

  const remoteParticipants = useMemo(() => {
    return participants.filter(
      (participant) => !participant.isLocal
    );
  }, [participants]);

  // ---------------------------------------------------
  // LOCAL VIDEO TRACK
  // ---------------------------------------------------

  const localVideoTrack =
    localParticipant?.cameraTrack;

  // ---------------------------------------------------
  // CONNECTION STATE
  // ---------------------------------------------------

  const isConnected =
    connectionState === "connected";

  // ---------------------------------------------------
  // RETURN
  // ---------------------------------------------------

  return {
    room,

    isConnected,
    isConnecting,
    connectionState,

    localParticipant,

    remoteParticipants,

    participants,

    localVideoTrack,

    refreshParticipants,
  };
}