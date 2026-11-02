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
    <View className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <View className="w-full flex-row items-center gap-3 px-4 py-4">
        {showBack && (
          <Pressable
            onPress={onBack}
            disabled={!onBack}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl active:bg-gray-100 dark:active:bg-gray-900"
          >
            <ArrowLeft
              size={20}
              color="#6b7280"
              strokeWidth={2}
            />
          </Pressable>
        )}

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-xl font-bold text-gray-900 dark:text-white"
          >
            {title}
          </Text>

          {subtitle && (
            <Text
              numberOfLines={2}
              className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-400"
            >
              {subtitle}
            </Text>
          )}
        </View>

        {actionLabel && onAction && (
          <Pressable
            onPress={onAction}
            disabled={actionDisabled}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            accessibilityState={{
              disabled: actionDisabled,
            }}
            className={`shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 ${
              actionDisabled
                ? "opacity-60"
                : "active:bg-indigo-700"
            }`}
          >
            <Text className="text-sm font-semibold text-white">
              {actionLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}