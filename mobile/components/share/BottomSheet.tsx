import React from "react";
import {
  Modal,
  Pressable,
  View,
} from "react-native";

type Props = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

export default function BottomSheet({
  open,
  onClose,
  children,
}: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        {/* Backdrop */}
        <Pressable
          onPress={onClose}
          className="absolute inset-0 bg-black/40"
        />

        {/* Sheet */}
        <View className="z-[1005] rounded-t-3xl bg-white dark:bg-gray-900">
          {/* Handle */}
          <View className="items-center py-3">
            <View className="h-1.5 w-12 rounded-full bg-gray-300 dark:bg-gray-600" />
          </View>

          {children}
        </View>
      </View>
    </Modal>
  );
}