import React from "react";

import {
  View,
} from "react-native";

import MicrophoneButton from "./MicrophoneButton";
import SpeakerButton from "./SpeakerButton";
import CameraButton from "./CameraButton";
import EndCallButton from "./EndCallButton";
import AddParticipantButton from "./AddParticipantButton";
import KeypadButton from "./KeypadButton";
import MessageButton from "./MessageButton";

interface CallControlsProps {
  micEnabled: boolean;
  speakerEnabled: boolean;

  cameraEnabled?: boolean;
  showCamera?: boolean;

  showAddParticipant?: boolean;
  showKeypad?: boolean;
  showMessage?: boolean;

  disabled?: boolean;

  onToggleMicrophone: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera?: () => void;

  onEndCall: () => void;

  onAddParticipant?: () => void;
  onOpenKeypad?: () => void;
  onOpenMessage?: () => void;
}

export default function CallControls({
  micEnabled,
  speakerEnabled,

  cameraEnabled = false,
  showCamera = false,

  showAddParticipant = false,
  showKeypad = false,
  showMessage = false,

  disabled = false,

  onToggleMicrophone,
  onToggleSpeaker,
  onToggleCamera,

  onEndCall,

  onAddParticipant,
  onOpenKeypad,
  onOpenMessage,
}: CallControlsProps) {
  return (
    <View
      className="
        w-full
        items-center
        justify-center
        border-t
        border-gray-700
        bg-gray-900
        px-3
        py-5
      "
    >
      <View
        className="
          w-full
          flex-row
          flex-wrap
          items-center
          justify-center
          gap-x-5
          gap-y-5
        "
      >
        <MicrophoneButton
          enabled={micEnabled}
          onPress={onToggleMicrophone}
          disabled={disabled}
        />

        <SpeakerButton
          enabled={speakerEnabled}
          onPress={onToggleSpeaker}
          disabled={disabled}
        />

        {showCamera && onToggleCamera && (
          <CameraButton
            enabled={cameraEnabled}
            onPress={onToggleCamera}
            disabled={disabled}
          />
        )}

        {showKeypad && onOpenKeypad && (
          <KeypadButton
            onPress={onOpenKeypad}
            disabled={disabled}
          />
        )}

        {showMessage && onOpenMessage && (
          <MessageButton
            onPress={onOpenMessage}
            disabled={disabled}
          />
        )}

        {showAddParticipant && onAddParticipant && (
          <AddParticipantButton
            onPress={onAddParticipant}
            disabled={disabled}
          />
        )}

        <EndCallButton
          onPress={onEndCall}
          disabled={false}
        />
      </View>
    </View>
  );
}