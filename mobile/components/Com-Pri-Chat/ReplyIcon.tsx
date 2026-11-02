import React from "react";
import { View } from "react-native";
import { Reply } from "lucide-react-native";

type Props = {
  dragging: boolean;
  dragX: number;
  trigger: number;
  isCurrentUser: boolean;
};

export default function ReplyIcon({
  dragging,
  dragX,
  trigger,
  isCurrentUser,
}: Props) {
  if (!dragging || dragX <= 8) return null;

  const opacity = Math.min(1, dragX / trigger);
  const scale = Math.min(1, 0.7 + dragX / 300);

  return (
    <View
      pointerEvents="none"
      className={`absolute top-1/2 ${
        isCurrentUser ? "-left-8" : "-right-8"
      }`}
      style={{
        opacity,
        transform: [
          { translateY: -12 },
          { scale },
        ],
      }}
    >
      <Reply
        size={20}
        color="#6b7280"
      />
    </View>
  );
}