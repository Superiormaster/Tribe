import React from "react";

import {
  Image,
  Text,
  View,
} from "react-native";

import {
  Mic,
  MicOff,
} from "lucide-react-native";

import SpeakingIndicator from "./SpeakingIndicator";

interface ParticipantAvatarProps {
  name: string;
  avatar?: string | null;
  isSpeaking?: boolean;
  micEnabled?: boolean;
  size?: "small" | "medium" | "large";
  showMicStatus?: boolean;
}

const SIZE_STYLES = {
  small: {
    container: "h-12 w-12",
    image: "h-12 w-12",
    text: "text-sm",
  },
  medium: {
    container: "h-20 w-20",
    image: "h-20 w-20",
    text: "text-xl",
  },
  large: {
    container: "h-32 w-32",
    image: "h-32 w-32",
    text: "text-3xl",
  },
};

export default function ParticipantAvatar({
  name,
  avatar,
  isSpeaking = false,
  micEnabled = true,
  size = "medium",
  showMicStatus = false,
}: ParticipantAvatarProps) {
  const styles = SIZE_STYLES[size];

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <View className="items-center justify-center">
      <View
        className={`
          ${styles.container}
          items-center
          justify-center
          overflow-hidden
          rounded-full
          border-2
          ${isSpeaking ? "border-emerald-400" : "border-gray-700"}
          bg-gray-700
        `}
      >
        {avatar ? (
          <Image
            source={{ uri: avatar }}
            resizeMode="cover"
            className={styles.image}
          />
        ) : (
          <Text
            className={`
              ${styles.text}
              font-bold
              text-white
            `}
          >
            {initials || "?"}
          </Text>
        )}
      </View>

      {showMicStatus && (
        <View className="absolute bottom-0 right-0 h-6 w-6 items-center justify-center rounded-full border border-gray-800 bg-gray-900">
          {micEnabled ? (
            <Mic size={12} color="#d1d5db" />
          ) : (
            <MicOff size={12} color="#f87171" />
          )}
        </View>
      )}

      {isSpeaking && (
        <View className="mt-1">
          <SpeakingIndicator
            isSpeaking={isSpeaking}
          />
        </View>
      )}
    </View>
  );
}