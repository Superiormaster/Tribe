import React from "react";
import { Modal, Pressable, Text, View } from "react-native";

type Props = {
  open: boolean;
  onClose: () => void;
  muted: boolean;
  isOwner: boolean;
  canManage: boolean;
  onInfo: () => void;
  onSearch: () => void;
  onMute: () => void;
  onReport: () => void;
  onLeave: () => void;
  onManage: () => void;
};

export default function CommunityOptionsModal({
  open,
  onClose,
  muted,
  isOwner,
  canManage,
  onInfo,
  onSearch,
  onMute,
  onReport,
  onLeave,
  onManage,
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
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          className="absolute inset-0 bg-black/10"
        />

        {/* Menu */}
        <View className="absolute right-2 top-40 mt-2 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-[#111b21]">
          {/* Community Info */}
          <Pressable
            onPress={onInfo}
            className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              Community Info
            </Text>
          </Pressable>

          {/* Search Messages */}
          {/*
          <Pressable
            onPress={onSearch}
            className="w-full px-4 py-3"
          >
            <Text className="text-gray-700 dark:text-gray-300">
              Search Messages
            </Text>
          </Pressable>
          */}

          {/* Mute */}
          {/*{!isOwner && (
            <Pressable
              onPress={onMute}
              className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
            >
              <Text className="text-gray-700 dark:text-gray-300">
                {muted
                  ? "Unmute Notifications"
                  : "Mute Notifications"}
              </Text>
            </Pressable>
          )}*/}

          {/* Manage Community */}
          {canManage && (
            <Pressable
              onPress={onManage}
              className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
            >
              <Text className="text-gray-700 dark:text-gray-300">
                Manage Community
              </Text>
            </Pressable>
          )}

          {/* Divider */}
          <View className="h-px bg-gray-200 dark:bg-gray-700" />

          {/* Report */}
          {!canManage && (
            <Pressable
              onPress={onReport}
              className="w-full px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800"
            >
              <Text className="text-gray-700 dark:text-gray-300">
                Report Community
              </Text>
            </Pressable>
          )}

          {/* Leave — OWNER MUST NOT SEE THIS */}
          {!isOwner && (
            <>
              <View className="h-px bg-gray-200 dark:bg-gray-700" />

              <Pressable
                onPress={onLeave}
                className="w-full px-4 py-3 active:bg-red-50 dark:active:bg-red-950/30"
              >
                <Text className="text-red-600 dark:text-red-400">
                  Leave Community
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}