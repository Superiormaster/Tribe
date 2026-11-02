import React from "react";
import { Image, Pressable, Text, View } from "react-native";

interface SettingsCardProps {
  title: string;
  description?: string;
  buttonText?: string;
  avatar?: string;
  onClick?: () => void;
}

export default function SettingsCard({
  title,
  description,
  buttonText,
  avatar,
  onClick,
}: SettingsCardProps) {
  return (
    <View className="rounded-xl border border-indigo-600 bg-white p-4 dark:bg-gray-900">
      <View className="flex-row gap-3">
        <Image
          source={avatar ? { uri: avatar } : undefined}
          accessibilityLabel=""
          className="h-14 w-14 rounded-full"
          resizeMode="cover"
        />

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-lg font-bold text-gray-700 dark:text-gray-300"
          >
            {title}
          </Text>

          {description && (
            <Text
              numberOfLines={1}
              className="text-gray-500"
            >
              {description}
            </Text>
          )}
        </View>
      </View>

      {buttonText && (
        <Pressable
          onPress={onClick}
          className="mt-4 w-full rounded-xl bg-gray-200 py-3 dark:bg-gray-600"
        >
          <Text className="text-center font-semibold text-gray-700 dark:text-gray-300">
            {buttonText}
          </Text>
        </Pressable>
      )}
    </View>
  );
}