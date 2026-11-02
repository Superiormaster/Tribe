import React from "react";
import {
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

type Props = {
  open: boolean;
  canDeleteForEveryone: boolean;

  onClose: () => void;
  onDeleteForMe: () => void;
  onDeleteForEveryone: () => void;
};

export default function DeleteModal({
  open,
  canDeleteForEveryone,
  onClose,
  onDeleteForMe,
  onDeleteForEveryone,
}: Props) {
  if (!open) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-4">
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          className="absolute inset-0"
        />

        {/* Modal */}
        <View className="w-full max-w-md overflow-hidden rounded-2xl bg-gray-400 p-4 dark:bg-[#202c33]">
          <Text className="mb-4 text-lg font-semibold text-gray-700 dark:text-white">
            Delete message?
          </Text>

          <View className="flex-col">
            {/* Delete for me */}
            <Pressable
              onPress={onDeleteForMe}
              className="border-b border-gray-700 py-4 active:opacity-70"
            >
              <Text className="text-base text-gray-900 dark:text-white">
                Delete for me
              </Text>
            </Pressable>

            {/* Delete for everyone */}
            {canDeleteForEveryone && (
              <Pressable
                onPress={onDeleteForEveryone}
                className="border-b border-gray-700 py-4 active:opacity-70"
              >
                <Text className="text-base text-red-600 dark:text-red-400">
                  Delete for everyone
                </Text>
              </Pressable>
            )}

            {/* Cancel */}
            <Pressable
              onPress={onClose}
              className="py-4 active:opacity-70"
            >
              <Text className="text-base text-gray-800 dark:text-gray-400">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}