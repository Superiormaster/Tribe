import React from "react";

import {
  Text,
  View,
} from "react-native";

import {
  Mic,
  MicOff,
  VideoOff,
} from "lucide-react-native";

import ParticipantAvatar from
  "../participants/ParticipantAvatar";

interface GroupParticipantItemProps {
  name: string;
  avatar?: string | null;

  isSpeaking?: boolean;
  micEnabled?: boolean;
  cameraEnabled?: boolean;

  isCurrentUser?: boolean;
  isVideoCall?: boolean;

  videoContent?: React.ReactNode;
}

export default function GroupParticipantItem({
  name,
  avatar,

  isSpeaking = false,
  micEnabled = true,
  cameraEnabled = false,

  isCurrentUser = false,
  isVideoCall = false,

  videoContent,
}: GroupParticipantItemProps) {
  const showVideo =
    isVideoCall &&
    cameraEnabled &&
    !!videoContent;

  return (
    <View
      className={`
        relative
        min-h-[180px]
        flex-1
        overflow-hidden
        rounded-2xl
        border
        ${isSpeaking ? "border-emerald-400" : "border-gray-700"}
        bg-gray-900
      `}
    >
      {/* VIDEO OR AVATAR */}
      {showVideo ? (
        <View className="absolute inset-0">
          {videoContent}
        </View>
      ) : (
        <View className="flex-1 items-center justify-center px-2">
          <ParticipantAvatar
            name={name}
            avatar={avatar}
            size="large"
            isSpeaking={isSpeaking}
          />

          {isVideoCall && !cameraEnabled && (
            <View className="mt-3 flex-row items-center gap-1.5">
              <VideoOff
                size={13}
                color="#9ca3af"
              />

              <Text className="text-xs text-gray-400">
                Camera off
              </Text>
            </View>
          )}
        </View>
      )}

      {/* BOTTOM INFORMATION */}
      <View
        className="
          absolute
          bottom-0
          left-0
          right-0
          flex-row
          items-center
          justify-between
          bg-gray-950/80
          px-3
          py-2
        "
      >
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-semibold text-white"
          >
            {isCurrentUser ? "You" : name}
          </Text>

          {isSpeaking && (
            <Text className="mt-0.5 text-[10px] font-medium text-emerald-400">
              Speaking
            </Text>
          )}
        </View>

        <View
          className={`
            ml-2
            h-7
            w-7
            items-center
            justify-center
            rounded-full
            ${micEnabled ? "bg-gray-700" : "bg-red-600"}
          `}
        >
          {micEnabled ? (
            <Mic
              size={13}
              color="#ffffff"
            />
          ) : (
            <MicOff
              size={13}
              color="#ffffff"
            />
          )}
        </View>
      </View>
    </View>
  );
}