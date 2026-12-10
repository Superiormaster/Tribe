import React from "react";

import {
  Volume2,
  VolumeX,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface SpeakerButtonProps {
  enabled: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export default function SpeakerButton({
  enabled,
  onPress,
  disabled = false,
}: SpeakerButtonProps) {
  return (
    <CallControlButton
      icon={enabled ? Volume2 : VolumeX}
      label={enabled ? "Speaker" : "Earpiece"}
      active={enabled}
      onPress={onPress}
      disabled={disabled}
    />
  );
}