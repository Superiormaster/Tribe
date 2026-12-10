import React from "react";
import { Pressable, Text, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";

interface PremiumHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backLabel?: string;
  onBack?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
}

export default function PremiumHeader({
  title,
  subtitle,
  showBack = false,
  backLabel = "Back",
  onBack,
  actionLabel,
  onAction,
  actionDisabled = false,
}: PremiumHeaderProps) {
  return (
    <View className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="mx-auto flex w-full max-w-6xl flex-row items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
        {showBack ? (
          <Pressable
            onPress={onBack}
            disabled={!onBack}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl active:bg-gray-100 disabled:opacity-50 dark:active:bg-gray-800"
          >
            <ArrowLeft
              size={20}
              color="#6B7280"
              strokeWidth={2}
            />
          </Pressable>
        ) : null}

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl"
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              numberOfLines={2}
              className="mt-1 text-sm text-gray-600 dark:text-gray-400"
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            disabled={actionDisabled}
            accessibilityRole="button"
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500"
          >
            <Text className="text-sm font-semibold text-white">
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}