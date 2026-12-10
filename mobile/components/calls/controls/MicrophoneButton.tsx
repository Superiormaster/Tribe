import React from "react";

import {
  Mic,
  MicOff,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface MicrophoneButtonProps {
  enabled: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export default function MicrophoneButton({
  enabled,
  onPress,
  disabled = false,
}: MicrophoneButtonProps) {
  return (
    <CallControlButton
      icon={enabled ? Mic : MicOff}
      label={enabled ? "Mute" : "Unmute"}
      active={!enabled}
      onPress={onPress}
      disabled={disabled}
    />
  );
}