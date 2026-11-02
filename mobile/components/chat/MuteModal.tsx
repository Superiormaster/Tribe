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
  onSelect: (
    duration:
      | "8h"
      | "1w"
      | "forever"
  ) => void;
};

export default function MuteModal({
  open,
  onClose,
  onSelect,
}: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/40"
        onPress={onClose}
      >
        <Pressable
          className="
            w-[90%]
            max-w-sm
            rounded-2xl
            bg-white
            p-3
            dark:bg-[#111b21]
          "
          onPress={(e) => e.stopPropagation()}
        >
          <Text
            className="
              border-b
              border-gray-200
              p-2
              text-lg
              font-semibold
              text-gray-700
              dark:border-gray-700
              dark:text-gray-300
            "
          >
            Mute notifications
          </Text>

          <Pressable
            onPress={() => onSelect("8h")}
            className="w-full p-4"
          >
            <Text className="text-base text-gray-700 dark:text-gray-300">
              8 hours
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onSelect("1w")}
            className="w-full p-4"
          >
            <Text className="text-base text-gray-700 dark:text-gray-300">
              1 week
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onSelect("forever")}
            className="w-full p-4"
          >
            <Text className="text-base text-gray-700 dark:text-gray-300">
              Always
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}