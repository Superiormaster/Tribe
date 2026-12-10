import React from "react";

import {
  UserPlus,
} from "lucide-react-native";

import CallControlButton from
  "./CallControlButton";

interface AddParticipantButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

export default function AddParticipantButton({
  onPress,
  disabled = false,
}: AddParticipantButtonProps) {
  return (
    <CallControlButton
      icon={UserPlus}
      label="Add people"
      onPress={onPress}
      disabled={disabled}
    />
  );
}