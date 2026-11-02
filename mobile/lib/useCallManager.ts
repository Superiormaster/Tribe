// import { Room } from "livekit-client";
import {
  AppState,
  type AppStateStatus,
} from "react-native";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { CallState } from "./callStore";

export function useCallManager() {
  const roomRef = useRef<any>(null);

  const [callState, setCallState] =
    useState<CallState>("idle");

  const [participants, setParticipants] =
    useState<any[]>([]);

  const connectRoom = async (
    url: string,
    token: string
  ) => {
    try {
      // Disconnect any previous room
      if (roomRef.current) {
        roomRef.current.disconnect();
      }

      setCallState("connecting");

      const { Room } = await import("livekit-client");
      const room = new Room();
      roomRef.current = room;

      // Register listeners BEFORE connecting
      room.on(
        "participantConnected",
        (participant) => {
          setParticipants((prev) => [
            ...prev,
            participant,
          ]);
        }
      );

      room.on(
        "participantDisconnected",
        (participant) => {
          setParticipants((prev) =>
            prev.filter(
              (p) => p.sid !== participant.sid
            )
          );
        }
      );

      room.on("disconnected", () => {
        setCallState("ended");
        setParticipants([]);
      });

      room.on("reconnected", () => {
        setCallState("connected");
      });

      await room.connect(url, token);

      // Enable microphone after joining
      await room.localParticipant
        .setMicrophoneEnabled(true);

      // Populate existing participants
      setParticipants(
        Array.from(
          room.remoteParticipants.values()
        )
      );

      setCallState("connected");
    } catch (error) {
      console.error(
        "Failed to connect room:",
        error
      );

      roomRef.current?.disconnect();
      roomRef.current = null;

      setParticipants([]);
      setCallState("ended");

      throw error;
    }
  };

  useEffect(() => {
    const handleAppStateChange = (
      nextState: AppStateStatus
    ) => {
      if (!roomRef.current) return;

      if (
        nextState === "background" ||
        nextState === "inactive"
      ) {
        setCallState("reconnecting");
      } else if (
        nextState === "active"
      ) {
        setCallState("connected");
      }
    };

    const subscription =
      AppState.addEventListener(
        "change",
        handleAppStateChange
      );

    return () => {
      subscription.remove();
    };
  }, []);

  const disconnect = () => {
    roomRef.current?.disconnect();
    roomRef.current = null;

    setParticipants([]);
    setCallState("ended");
  };

  return {
    room: roomRef,
    callState,
    participants,
    connectRoom,
    disconnect,
    setCallState,
  };
}