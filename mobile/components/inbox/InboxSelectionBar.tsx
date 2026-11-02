import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  X,
  Pin,
  PinOff,
  Archive,
  Trash2,
} from "lucide-react-native";

type Props = {
  selectedCount: number;
  hasMultiple: boolean;
  allPinned: boolean;
  canPinMore: boolean;

  onClose: () => void;
  onArchive: () => void;
  onPin: () => void;
  onUnpin: () => void;
  onDeleteChat: () => void;
};

export default function InboxSelectionBar({
  selectedCount,
  hasMultiple,
  allPinned,
  canPinMore,

  onClose,
  onArchive,
  onPin,
  onUnpin,
  onDeleteChat,
}: Props) {
  if (selectedCount === 0) return null;

  return (
    <View className="absolute left-0 right-0 top-0 z-[99999] h-14 flex-row items-center justify-between bg-gray-200 px-4 dark:bg-[#202c33]">
      {/* LEFT */}
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={onClose}
          className="h-10 w-10 items-center justify-center"
          hitSlop={8}
        >
          <X
            size={22}
            color="#374151"
          />
        </Pressable>

        <Text className="font-semibold text-gray-700 dark:text-white">
          {selectedCount}
        </Text>
      </View>

      {/* RIGHT */}
      <View className="flex-row items-center gap-5">
        {!hasMultiple && (
          <Pressable onPress={onArchive}>
            <Archive
              size={20}
              color="#6b7280"
            />
          </Pressable>
        )}

        {allPinned ? (
          <Pressable
            onPress={onUnpin}
            className="h-10 w-10 items-center justify-center"
            hitSlop={8}
          >
            <PinOff
              size={20}
              color="#6b7280"
            />
          </Pressable>
        ) : (
          !hasMultiple &&
          canPinMore && (
            <Pressable
              onPress={onPin}
              className="h-10 w-10 items-center justify-center"
              hitSlop={8}
            >
              <Pin
                size={20}
                color="#6b7280"
              />
            </Pressable>
          )
        )}

        <Pressable
          onPress={onDeleteChat}
          className="h-10 w-10 items-center justify-center"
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