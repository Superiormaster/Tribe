import React from "react";
import { Pressable } from "react-native";
import { Forward } from "lucide-react-native";

type Props = {
  isCurrentUser: boolean;
  onClick?: () => void;
};

export default function ForwardButton({
  isCurrentUser,
  onClick,
}: Props) {
  return (
    <Pressable
      onPress={onClick}
      className={`absolute top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/40 p-2 ${
        isCurrentUser ? "-left-10" : "-right-10"
      }`}
    >
      <Forward
        size={18}
        color="#ffffff"
      />
    </Pressable>
  );
}