import React from "react";
import { Modal, Pressable, Text, View } from "react-native";

interface Props {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function PermanentMediaTypeModal({
  open,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center bg-black/70 px-4">
        <View className="w-full max-w-md rounded-2xl bg-white p-6 dark:bg-gray-900">
          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            Permanent Change
          </Text>

          <Text className="mt-4 text-base leading-6 text-gray-600 dark:text-gray-300">
            You are about to permanently change this community from
            <Text className="font-bold"> Reels </Text>
            to
            <Text className="font-bold"> Videos</Text>.
          </Text>

          <Text className="mt-3 text-sm leading-5 text-red-500">
            This change cannot be reversed by community owners or moderators.
            Only the Tribe team can restore the previous media format upon
            request.
          </Text>

          <View className="mt-6 flex-row justify-end gap-3">
            <Pressable
              onPress={onCancel}
              className="rounded-lg border border-gray-300 px-4 py-2.5 dark:border-gray-700"
            >
              <Text className="font-medium text-gray-700 dark:text-gray-200">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              className="rounded-lg bg-red-600 px-4 py-2.5"
            >
              <Text className="font-medium text-white">
                I Understand
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}