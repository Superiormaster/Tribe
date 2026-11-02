import React from "react";
import { Pressable, Text, View } from "react-native";
import { Share2 } from "lucide-react-native";
import { formatCount } from "@/utils/formatCount";

type Props = {
  post: any;
  vertical?: boolean;
  dark?: boolean;
  sharesCount?: number;
  onOpen: (post: any) => void;
};

export default function ShareButton({
  post,
  vertical = false,
  dark = false,
  sharesCount = 0,
  onOpen,
}: Props) {
  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        onOpen(post);
      }}
      className={
        vertical
          ? "flex-col items-center gap-1"
          : "flex-row items-center gap-1"
      }
    >
      <View
        className={
          vertical
            ? "rounded-full bg-black/25 p-2"
            : ""
        }
      >
        <Share2
          size={vertical ? 28 : 16}
          color={dark ? "#ffffff" : "#6b7280"}
        />
      </View>

      {sharesCount > 0 && (
        <Text
          className={`text-xs ${
            dark ? "text-white" : "text-gray-500"
          }`}
        >
          {formatCount(sharesCount)}
        </Text>
      )}
    </Pressable>
  );
}