import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Info } from "lucide-react-native";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  canManage: boolean;
  isOwner: boolean;
  canLeave: boolean;
  onLeave: () => void;
  onSettings: () => void;
  onApproved: () => void;
  onRejected: () => void;
  onJoinRequests: () => void;
  onInfo: () => void;
};

export default function CommunityMenuModal({
  isOpen,
  onClose,
  canManage,
  isOwner,
  onLeave,
  canLeave,
  onSettings,
  onApproved,
  onRejected,
  onJoinRequests,
  onInfo,
}: Props) {
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50">
        <View className="mt-20 flex-1 rounded-t-2xl bg-white p-4 dark:bg-gray-900">
          <Pressable onPress={onClose} className="mb-2 self-start px-2 py-2">
            <Text className="text-gray-500">Close</Text>
          </Pressable>

          {isOwner && (
            <Pressable
              onPress={onSettings}
              className="w-full rounded-lg p-3"
            >
              <Text className="text-base text-gray-700 dark:text-gray-200">
                ⚙️ Settings
              </Text>
            </Pressable>
          )}

          {canManage && (
            <Pressable
              onPress={onJoinRequests}
              className="w-full rounded-lg p-3"
            >
              <Text className="text-base text-gray-700 dark:text-gray-200">
                👥 Join Requests
              </Text>
            </Pressable>
          )}

          {canLeave && (
            <Pressable
              onPress={onLeave}
              className="w-full rounded-lg p-3"
            >
              <Text className="text-base text-red-500">
                🚪 Leave Community
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onInfo}
            className="w-full flex-row items-center rounded-lg p-3"
          >
            <Info
              size={20}
              color="#6b7280"
            />

            <Text className="ml-1 text-base text-gray-700 dark:text-gray-200">
              Community Info
            </Text>
          </Pressable>

          <Pressable
            onPress={onApproved}
            className="w-full rounded-lg p-3"
          >
            <Text className="text-base text-gray-700 dark:text-gray-200">
              🟢 Approved Posts
            </Text>
          </Pressable>

          <Pressable
            onPress={onRejected}
            className="w-full rounded-lg p-3"
          >
            <Text className="text-base text-gray-700 dark:text-gray-200">
              🔴 Rejected Posts
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}