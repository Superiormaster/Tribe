import React from "react";

import {
  MessageCircle,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface MessageButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

export default function MessageButton({
  onPress,
  disabled = false,
}: MessageButtonProps) {
  return (
    <CallControlButton
      icon={MessageCircle}
      label="Message"
      onPress={onPress}
      disabled={disabled}
    />
  );
}