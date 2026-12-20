import {
  AudioSession,
  AndroidAudioTypePresets,
} from "@livekit/react-native";

import { Platform } from "react-native";

import {
  Room,
  RoomEvent,
  ConnectionState,
  Track,
} from "livekit-client";

import type { LiveKitToken } from "@/types/call";

// =====================================================
// TYPES
// =====================================================

export type AudioOutput =
| "speaker"
| "earpiece"
| "headset"
| "bluetooth"
| "default"
| "force_speaker";

export interface LiveKitConnectionOptions {
tokenData: LiveKitToken;
autoSubscribe?: boolean;
}

// =====================================================
// LIVEKIT SERVICE
// =====================================================

class LiveKitService {
private room: Room | null = null;

private audioSessionStarted = false;

private connecting = false;

private async configureAudioSession(): Promise<void> {
  await AudioSession.configureAudio({
    android: {
      preferredOutputList: [
        "bluetooth",
        "headset",
        "speaker",
        "earpiece",
      ],
      audioTypeOptions: AndroidAudioTypePresets.communication,
    },
    ios: {
      defaultOutput: "speaker",
    },
  });
}

// ---------------------------------------------------
// GET ROOM
// ---------------------------------------------------

getRoom(): Room | null {
return this.room;
}

// ---------------------------------------------------
// CONNECTION STATE
// ---------------------------------------------------

isConnected(): boolean {
return (
this.room?.state === ConnectionState.Connected
);
}

isConnecting(): boolean {
return this.connecting;
}

// ---------------------------------------------------
// CONNECT
// ---------------------------------------------------

async connect({
tokenData,
autoSubscribe = true,
}: LiveKitConnectionOptions): Promise<Room> {
if (this.connecting) {
throw new Error(
"A LiveKit connection is already in progress."
);
}

if (
  this.room &&
  this.room.state === ConnectionState.Connected
) {
  await this.disconnect();
}

if (!tokenData.token || !tokenData.server_url) {
  throw new Error(
    "Invalid LiveKit connection credentials."
  );
}

if (!tokenData.room_id) {
  throw new Error(
    "LiveKit room ID is missing."
  );
}

this.connecting = true;

const room = new Room({
  adaptiveStream: true,
  dynacast: true,
});

this.room = room;

try {
  // Start native audio before connecting.
  await this.configureAudioSession();

  await AudioSession.startAudioSession();
  this.audioSessionStarted = true;
  
  await room.connect(tokenData.server_url, tokenData.token, {
    autoSubscribe,
  });

  // Enable microphone after joining.
  await room.localParticipant.setMicrophoneEnabled(
    true
  );

  // Enable camera only for video calls.
  if (tokenData.call_type === "video") {
    await room.localParticipant.setCameraEnabled(
      true
    );
  }

  return room;
} catch (error) {
  try {
    await room.disconnect();
  } catch {
    // Ignore secondary disconnect errors.
  }

  if (this.room === room) {
    this.room = null;
  }

  await this.stopAudioSession();

  throw error;
} finally {
  this.connecting = false;
}

}

// ---------------------------------------------------
// DISCONNECT
// ---------------------------------------------------

async disconnect(): Promise<void> {
const room = this.room;

this.room = null;

try {
  if (room) {
    await room.disconnect();
  }
} finally {
  await this.stopAudioSession();
}

}

// ---------------------------------------------------
// MICROPHONE
// ---------------------------------------------------

async setMicrophoneEnabled(
enabled: boolean
): Promise<void> {
const room = this.requireRoom();

await room.localParticipant.setMicrophoneEnabled(
  enabled
);

}

// ---------------------------------------------------
// CAMERA
// ---------------------------------------------------

async setCameraEnabled(
enabled: boolean
): Promise<void> {
const room = this.requireRoom();

await room.localParticipant.setCameraEnabled(
  enabled
);

}

// ---------------------------------------------------
// SWITCH CAMERA
// ---------------------------------------------------

async switchCamera(): Promise<void> {
const room = this.requireRoom();

const publication =
  room.localParticipant.getTrackPublication(
    Track.Source.Camera
  );

if (!publication?.track) {
  throw new Error(
    "Camera is not currently active."
  );
}

const track = publication.track;

if ("restartTrack" in track) {
  await (
    track as typeof track & {
      restartTrack: (
        options?: {
          facingMode?: "user" | "environment";
        }
      ) => Promise<void>;
    }
  ).restartTrack();
}

}

// ---------------------------------------------------
// AUDIO OUTPUT
// ---------------------------------------------------

async getAvailableAudioOutputs(): Promise<string[]> {
if (!this.audioSessionStarted) {
throw new Error(
"Audio session has not started."
);
}

return AudioSession.getAudioOutputs();

}

async setAudioOutput(
output: AudioOutput
): Promise<void> {
if (!this.audioSessionStarted) {
throw new Error(
"Audio session has not started."
);
}

await AudioSession.selectAudioOutput(output);

}

async setSpeakerEnabled(enabled: boolean): Promise<void> {
  const outputs = await this.getAvailableAudioOutputs();

  let preferredOutput: string | null = null;

  if (Platform.OS === "android") {
    if (enabled) {
      preferredOutput = outputs.includes("speaker")
        ? "speaker"
        : null;
    } else {
      preferredOutput = outputs.includes("earpiece")
        ? "earpiece"
        : null;
    }
  } else if (Platform.OS === "ios") {
    if (enabled) {
      preferredOutput = outputs.includes("force_speaker")
        ? "force_speaker"
        : null;
    } else {
      preferredOutput = outputs.includes("default")
        ? "default"
        : null;
    }
  }

  if (!preferredOutput) {
    throw new Error(
      `Requested audio output is unavailable. Available outputs: ${outputs.join(", ")}`
    );
  }

  await this.setAudioOutput(preferredOutput as AudioOutput);
}

// ---------------------------------------------------
// AUDIO SESSION
// ---------------------------------------------------

private async stopAudioSession(): Promise<void> {
if (!this.audioSessionStarted) {
return;
}

this.audioSessionStarted = false;

try {
  await AudioSession.stopAudioSession();
} catch (error) {
  console.warn(
    "Unable to stop LiveKit audio session:",
    error
  );
}

}

// ---------------------------------------------------
// ROOM VALIDATION
// ---------------------------------------------------

private requireRoom(): Room {
if (!this.room) {
throw new Error(
"You are not connected to a LiveKit room."
);
}

if (
  this.room.state !== ConnectionState.Connected
) {
  throw new Error(
    "LiveKit room is not connected."
  );
}

return this.room;

}
}

// =====================================================
// SINGLETON
// =====================================================

export const livekitService = new LiveKitService();

export default livekitService;