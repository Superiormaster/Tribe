import React from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

type Props = {
  open: boolean;
  count: number;
  onClose: () => void;
  onDeleteChat: () => void;
};

export default function InboxDeleteModal({
  open,
  count,
  onClose,
  onDeleteChat,
}: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
        />

        <View className="w-full max-w-md overflow-hidden rounded-2xl bg-gray-400 p-4 dark:bg-[#202c33]">
          {/* TITLE */}
          <Text className="mb-2 text-lg font-semibold text-gray-800 dark:text-white">
            {count === 1
              ? "Delete this chat?"
              : `Delete ${count} chats?`}
          </Text>

          {/* ACTIONS */}
          <View className="flex-col">
            <Pressable
              onPress={onDeleteChat}
              className="border-b border-gray-700 py-4"
            >
              <Text className="text-gray-900 dark:text-white">
                Delete
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              className="py-4"
            >
              <Text className="text-gray-800 dark:text-gray-400">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}