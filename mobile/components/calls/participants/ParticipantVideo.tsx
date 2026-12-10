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

import ParticipantAvatar from "./ParticipantAvatar";
import SpeakingIndicator from "./SpeakingIndicator";

interface ParticipantVideoProps {
  name: string;
  avatar?: string | null;

  isSpeaking?: boolean;
  micEnabled?: boolean;
  cameraEnabled?: boolean;

  videoContent?: React.ReactNode;
}

export default function ParticipantVideo({
  name,
  avatar,
  isSpeaking = false,
  micEnabled = true,
  cameraEnabled = true,
  videoContent,
}: ParticipantVideoProps) {
  return (
    <View
      className={`
        relative
        flex-1
        min-h-[180px]
        overflow-hidden
        rounded-2xl
        border
        ${isSpeaking ? "border-emerald-400" : "border-gray-700"}
        bg-gray-900
      `}
    >
      {/* VIDEO CONTENT */}
      {cameraEnabled && videoContent ? (
        <View className="absolute inset-0">
          {videoContent}
        </View>
      ) : (
        /* CAMERA OFF */
        <View className="absolute inset-0 items-center justify-center bg-gray-900">
          <ParticipantAvatar
            name={name}
            avatar={avatar}
            size="large"
            isSpeaking={isSpeaking}
          />

          {!cameraEnabled && (
            <View className="mt-3 flex-row items-center gap-2">
              <VideoOff
                size={14}
                color="#9ca3af"
              />

              <Text className="text-xs text-gray-400">
                Camera off
              </Text>
            </View>
          )}
        </View>
      )}

      {/* PARTICIPANT INFORMATION */}
      <View
        className="
          absolute
          bottom-0
          left-0
          right-0
          flex-row
          items-center
          justify-between
          bg-gray-950/75
          px-3
          py-2
        "
      >
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-semibold text-white"
          >
            {name}
          </Text>

          {isSpeaking && (
            <SpeakingIndicator
              isSpeaking
              showLabel
            />
          )}
        </View>

        {/* MICROPHONE STATUS */}
        <View
          className={`
            ml-2
            h-8
            w-8
            items-center
            justify-center
            rounded-full
            ${micEnabled ? "bg-gray-700/90" : "bg-red-600/90"}
          `}
        >
          {micEnabled ? (
            <Mic
              size={15}
              color="#ffffff"
            />
          ) : (
            <MicOff
              size={15}
              color="#ffffff"
            />
          )}
        </View>
      </View>
    </View>
  );
}