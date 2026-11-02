import React from "react";
import { Text, View } from "react-native";

type Props = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

export default function SettingsSection({
  title,
  description,
  children,
}: Props) {
  return (
    <View>
      <Text className="text-lg font-semibold text-gray-700 dark:text-gray-400">
        {title}
      </Text>

      {description && (
        <Text className="mb-3 text-sm text-gray-600 dark:text-gray-500">
          {description}
        </Text>
      )}

      <View className="gap-2">
        {children}
      </View>
    </View>
  );
}