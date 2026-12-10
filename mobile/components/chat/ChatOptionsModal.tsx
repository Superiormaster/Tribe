import React from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

type Props = {
  open: boolean;
  onClose: () => void;
  blocked: boolean;
  muted: boolean;
  onBlock: () => void;
  onMute: () => void;
  onReport: () => void;
  onProfile: () => void;
};

export default function ChatOptionsModal({
  open,
  onClose,
  blocked,
  muted,
  onBlock,
  onMute,
  onReport,
  onProfile,
}: Props) {
  if (!open) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1">
        {/* BACKDROP */}
        <Pressable
          onPress={onClose}
          className="absolute inset-0 bg-black/20"
        />

        {/* MENU */}
        <View className="absolute right-2 top-40 z-[100] w-36 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-[#111b21]">
          {/* USER INFO */}
          <Pressable
            onPress={onProfile}
            className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              User Info
            </Text>
          </Pressable>

          {/* BLOCK */}
          <Pressable
            onPress={onBlock}
            className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              {blocked
                ? "Unblock"
                : "Block"}
            </Text>
          </Pressable>

          {/* MUTE */}
          <Pressable
            onPress={onMute}
            className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              {muted
                ? "Unmute"
                : "Mute"}
            </Text>
          </Pressable>

          {/* REPORT */}
          <Pressable
            onPress={onReport}
            className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              Report
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}