import React from "react";

import {
  Grid3X3,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface KeypadButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

export default function KeypadButton({
  onPress,
  disabled = false,
}: KeypadButtonProps) {
  return (
    <CallControlButton
      icon={Grid3X3}
      label="Keypad"
      onPress={onPress}
      disabled={disabled}
    />
  );
}