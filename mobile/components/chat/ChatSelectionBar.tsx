import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  X,
  Reply,
  Forward,
  Trash2,
  Pin,
  PinOff,
} from "lucide-react-native";

type Props = {
  selectedCount: number;
  hasMultiple: boolean;

  canReply: boolean;
  canForward: boolean;

  // Pin permissions/state
  canPin?: boolean;
  isPinned?: boolean;

  onPin?: () => void;
  onUnpin?: () => void;

  onClose: () => void;
  onReply: () => void;
  onForward: () => void;
  onDelete: () => void;
};

export default function ChatSelectionBar({
  selectedCount,
  hasMultiple,

  canPin,
  isPinned,

  canReply,
  canForward,

  onPin,
  onUnpin,

  onClose,
  onReply,
  onForward,
  onDelete,
}: Props) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <View className="absolute top-0 left-0 right-0 z-50 h-14 flex-row items-center justify-between bg-gray-200 px-4 shadow-md dark:bg-[#202c33]">
      {/* LEFT */}
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={onClose}
          className="rounded-full p-1 active:bg-gray-300 dark:active:bg-gray-700"
          hitSlop={8}
        >
          <X size={22} color="#6b7280" />
        </Pressable>

        <Text className="font-semibold text-gray-700 dark:text-white">
          {selectedCount}
        </Text>
      </View>

      {/* RIGHT */}
      <View className="flex-row items-center gap-5">
        {/* Reply only for one message */}
        {canReply && !hasMultiple && (
          <Pressable
            onPress={onReply}
            className="active:opacity-60"
            hitSlop={8}
          >
            <Reply
              size={20}
              color="#6b7280"
            />
          </Pressable>
        )}

        {/* Forward */}
        {canForward && (
          <Pressable
            onPress={onForward}
            className="active:opacity-60"
            hitSlop={8}
          >
            <Forward
              size={20}
              color="#6b7280"
            />
          </Pressable>
        )}

        {/* PIN / UNPIN */}
        {canPin && !hasMultiple && (
          isPinned ? (
            <Pressable
              onPress={onUnpin}
              className="active:opacity-60"
              hitSlop={8}
            >
              <PinOff
                size={20}
                color="#eab308"
              />
            </Pressable>
          ) : (
            <Pressable
              onPress={onPin}
              className="active:opacity-60"
              hitSlop={8}
            >
              <Pin
                size={20}
                color="#eab308"
              />
            </Pressable>
          )
        )}

        {/* Delete */}
        <Pressable
          onPress={onDelete}
          className="active:opacity-60"
          hitSlop={8}
        >
          <Trash2
            size={20}
            color="#ef4444"
          />
        </Pressable>
      </View>
    </View>
  );
}