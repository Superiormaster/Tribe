import React from "react";
import {
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import PremiumPrice from "@/components/premium/PremiumPrice";
import type { CreatorPremium } from "@/lib/premium/types";

interface PremiumCardProps {
  premium: CreatorPremium;
  hasAccess?: boolean;
  onPress?: () => void;
}

const premiumTypeLabels: Record<string, string> = {
  single: "Single",
  collection: "Collection",
  course: "Course",
  program: "Program",
};

function getTypeLabel(type: string) {
  return premiumTypeLabels[type] ?? type;
}

export default function PremiumCard({
  premium,
  hasAccess = false,
  onPress,
}: PremiumCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={premium.title}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="relative aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
        {premium.cover_image ? (
          <Image
            source={{ uri: premium.cover_image }}
            accessibilityLabel={premium.title}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-800">
            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Premium content
            </Text>
          </View>
        )}

        <View className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1">
          <Text className="text-xs font-semibold text-white">
            {getTypeLabel(premium.premium_type)}
          </Text>
        </View>

        {hasAccess && (
          <View className="absolute right-3 top-3 rounded-full bg-green-600 px-3 py-1">
            <Text className="text-xs font-semibold text-white">
              You have access
            </Text>
          </View>
        )}
      </View>

      <View className="p-5">
        <View className="flex-row items-start justify-between gap-3">
          <Text
            numberOfLines={2}
            className="flex-1 text-lg font-bold text-gray-900 dark:text-white"
          >
            {premium.title}
          </Text>

          <PremiumPrice
            price={premium.price}
            currency={premium.currency}
          />
        </View>

        {premium.description ? (
          <Text
            numberOfLines={3}
            className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400"
          >
            {premium.description}
          </Text>
        ) : null}

        <View className="mt-4 flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-medium text-gray-900 dark:text-white"
            >
              {premium.creator.display_name ||
                premium.creator.username ||
                "Creator"}
            </Text>

            {premium.creator.username &&
            premium.creator.display_name ? (
              <Text
                numberOfLines={1}
                className="mt-0.5 text-xs text-gray-500 dark:text-gray-400"
              >
                @{premium.creator.username}
              </Text>
            ) : null}
          </View>

          <Text className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            {hasAccess ? "Open" : "View"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}