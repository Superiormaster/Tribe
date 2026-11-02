import React from "react";
import { Pressable, Text, View } from "react-native";
import { LockKeyhole } from "lucide-react-native";

interface PremiumLockedContentProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  onUnlock?: () => void;
  loading?: boolean;
}

export default function PremiumLockedContent({
  title = "Premium content",
  description = "This content is available to premium members who have purchased access or have an active subscription.",
  buttonLabel = "Unlock content",
  onUnlock,
  loading = false,
}: PremiumLockedContentProps) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <View className="mx-auto w-full max-w-lg items-center">
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950">
          <LockKeyhole
            size={28}
            color="#4f46e5"
            strokeWidth={1.8}
          />
        </View>

        <Text className="text-center text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </Text>

        <Text className="mt-2 text-center text-sm leading-6 text-gray-600 dark:text-gray-400">
          {description}
        </Text>

        {onUnlock && (
          <Pressable
            onPress={onUnlock}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
            className={`mt-5 min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 ${
              loading ? "opacity-60" : "active:bg-indigo-700"
            }`}
          >
            <Text className="text-sm font-semibold text-white">
              {loading ? "Loading..." : buttonLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}