import React from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  selectedCount: number;
  onApprove?: () => void;
  onReject?: () => void;
  onDelete?: () => void;
  onCancel: () => void;
};

export default function ModerationBar({
  selectedCount,
  onReject,
  onApprove,
  onDelete,
  onCancel,
}: Props) {
  return (
    <View className="absolute bottom-14 left-0 right-0 z-50 flex-row items-center justify-between bg-gray-200 p-4 dark:bg-gray-800">
      <Pressable onPress={onCancel} className="px-2 py-2">
        <Text className="font-medium text-gray-600 dark:text-white">
          Cancel
        </Text>
      </Pressable>

      <Text className="font-medium text-gray-600 dark:text-white">
        {selectedCount} selected
      </Text>

      <View className="flex-row gap-3">
        {onReject && (
          <Pressable
            onPress={onReject}
            className="rounded bg-red-600 px-4 py-2"
          >
            <Text className="font-medium text-white">Reject</Text>
          </Pressable>
        )}

        {onApprove && (
          <Pressable
            onPress={onApprove}
            className="rounded bg-green-600 px-4 py-2"
          >
            <Text className="font-medium text-white">Approve</Text>
          </Pressable>
        )}

        {onDelete && (
          <Pressable
            onPress={onDelete}
            className="rounded bg-red-500 px-4 py-2 dark:bg-red-700"
          >
            <Text className="font-medium text-gray-200">Delete</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}