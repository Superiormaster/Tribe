import React from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";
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
      className={`
        w-full
        border-b border-gray-200
        bg-white
        px-4 py-4
        dark:border-gray-800
        dark:bg-gray-950
        ${className}
      `}
    >
      <View className="flex-row items-center gap-3">
        {showBackButton ? (
          <Pressable
            onPress={onBack}
            disabled={!onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className={`
              h-10 w-10 shrink-0 items-center justify-center
              rounded-full
              ${onBack ? "active:bg-gray-100 dark:active:bg-gray-800" : "opacity-40"}
            `}
          >
            <ChevronLeft
              size={22}
              color="#6b7280"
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
            accessibilityState={{
              disabled: actionDisabled,
            }}
            className={`
              shrink-0 rounded-lg bg-indigo-600
              px-4 py-2 dark:bg-indigo-500
              ${actionDisabled ? "opacity-50" : "active:opacity-80"}
            `}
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