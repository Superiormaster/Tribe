import React from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronLeft } from "lucide-react-native";

interface PremiumPlanHeaderProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  className?: string;
}

export default function PremiumPlanHeader({
  title = "Tribe Premium",
  subtitle,
  showBackButton = false,
  onBack,
  actionLabel,
  onAction,
  actionDisabled = false,
  className = "",
}: PremiumPlanHeaderProps) {
  return (
    <View
      className={`w-full border-b border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      <View className="flex-row items-center gap-3">
        {showBackButton ? (
          <Pressable
            onPress={onBack}
            disabled={!onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-full active:bg-gray-100 disabled:opacity-40 dark:active:bg-gray-800"
          >
            <ChevronLeft
              size={22}
              color="#374151"
              strokeWidth={2}
            />
          </Pressable>
        ) : null}

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-xl font-bold text-gray-900 dark:text-white"
          >
            {title}
          </Text>

          {subtitle ? (
            <Text className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-400">
              {subtitle}
            </Text>
          ) : null}
        </View>

        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            disabled={actionDisabled}
            accessibilityRole="button"
            className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 active:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:active:bg-indigo-600"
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