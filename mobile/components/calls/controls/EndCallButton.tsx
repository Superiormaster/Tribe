import React from "react";

import {
  PhoneOff,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface EndCallButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

export default function EndCallButton({
  onPress,
  disabled = false,
}: EndCallButtonProps) {
  return (
    <CallControlButton
      icon={PhoneOff}
      label="End call"
      danger
      onPress={onPress}
      disabled={disabled}
      iconSize={25}
    />
  );
}