import React from "react";

import {
  Camera,
  CameraOff,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface CameraButtonProps {
  enabled: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export default function CameraButton({
  enabled,
  onPress,
  disabled = false,
}: CameraButtonProps) {
  return (
    <CallControlButton
      icon={enabled ? Camera : CameraOff}
      label={enabled ? "Camera off" : "Camera on"}
      active={!enabled}
      onPress={onPress}
      disabled={disabled}
    />
  );
}