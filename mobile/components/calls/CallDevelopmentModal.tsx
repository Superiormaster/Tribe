import React from "react";

import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Phone,
  Video,
  Construction,
  X,
} from "lucide-react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  callType?: "voice" | "video";
};

export default function CallDevelopmentModal({
  visible,
  onClose,
  callType = "voice",
}: Props) {
  const isVideo = callType === "video";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-6">

        {/* BACKDROP */}

        <Pressable
          onPress={onClose}
          className="absolute inset-0"
        />

        {/* MODAL */}

        <View className="w-full max-w-sm overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-[#111b21]">

          {/* CLOSE BUTTON */}

          <View className="mb-5 flex-row justify-end">
            <Pressable
              onPress={onClose}
              className="rounded-full bg-gray-100 p-2 dark:bg-gray-800"
              hitSlop={10}
            >
              <X
                size={20}
                color="#9ca3af"
              />
            </Pressable>
          </View>

          {/* ICON */}

          <View className="mb-5 items-center">

            <View className="h-20 w-20 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/20">

              {isVideo ? (
                <Video
                  size={36}
                  color="#6366f1"
                  strokeWidth={1.8}
                />
              ) : (
                <Phone
                  size={36}
                  color="#6366f1"
                  strokeWidth={1.8}
                />
              )}

            </View>

          </View>

          {/* STATUS */}

          <View className="mb-4 items-center">

            <View className="flex-row items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 dark:bg-amber-500/10">

              <Construction
                size={14}
                color="#d97706"
              />

              <Text className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                UNDER DEVELOPMENT
              </Text>

            </View>

          </View>

          {/* TITLE */}

          <Text className="text-center text-2xl font-bold text-gray-900 dark:text-white">
            {isVideo
              ? "Video Calls Coming Soon"
              : "Voice Calls Coming Soon"}
          </Text>

          {/* DESCRIPTION */}

          <Text className="mt-3 text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
            {isVideo
              ? "We're working on bringing video calls to Tribe. This feature is currently under development and will be available in a future update."
              : "We're working on bringing voice calls to Tribe. This feature is currently under development and will be available in a future update."}
          </Text>

          {/* FOOTER */}

          <View className="mt-7">

            <Pressable
              onPress={onClose}
              className="items-center rounded-xl bg-indigo-600 py-4 active:bg-indigo-700"
            >
              <Text className="font-bold text-white">
                Got it
              </Text>
            </Pressable>

          </View>

          {/* BRAND */}

          <Text className="mt-4 text-center text-xs text-gray-400">
            Tribe · Find Your Tribe
          </Text>

        </View>
      </View>
    </Modal>
  );
}