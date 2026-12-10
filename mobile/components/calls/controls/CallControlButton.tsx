import React from "react";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

interface CallControlButtonProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
  iconSize?: number;
}

export default function CallControlButton({
  icon: Icon,
  label,
  active = false,
  danger = false,
  disabled = false,
  onPress,
  iconSize = 23,
}: CallControlButtonProps) {
  const backgroundClass = danger
    ? "bg-red-600"
    : active
      ? "bg-cyan-500"
      : "bg-gray-700";

  const iconColor = danger || active
    ? "#ffffff"
    : "#e5e7eb";

  return (
    <View className="min-w-[64px] items-center">
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`
          h-14
          w-14
          items-center
          justify-center
          rounded-full
          ${backgroundClass}
          ${disabled ? "opacity-40" : "active:opacity-70"}
        `}
      >
        <Icon
          size={iconSize}
          color={iconColor}
        />
      </Pressable>

      <Text
        numberOfLines={1}
        className="mt-2 text-xs font-medium text-gray-300"
      >
        {label}
      </Text>
    </View>
  );
}