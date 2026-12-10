import React from "react";
import { Image, Pressable, Text, View } from "react-native";

import AppLink from "@/components/AppLink";
import PremiumPrice from "@/components/premium/PremiumPrice";
import type { CreatorPremium } from "@/lib/premium/types";

interface PremiumCardProps {
  premium: CreatorPremium;
  href?: string;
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
  href,
  hasAccess = false,
  onPress,
}: PremiumCardProps) {
  const destination = href ?? `/main/premium/${premium.id}`;

  const content = (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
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

        <View className="absolute left-3 top-3 rounded-full bg-gray-950/75 px-3 py-1">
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

          <View className="shrink-0">
            <PremiumPrice
              price={premium.price}
              currency={premium.currency}
            />
          </View>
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
            {premium.creator_username ? (
              <Text
                numberOfLines={1}
                className="text-xs text-gray-500 dark:text-gray-400"
              >
                @{premium.creator_username}
              </Text>
            ) : null}
          </View>

          <Text className="shrink-0 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            {hasAccess ? "View" : "Buy"}
          </Text>
        </View>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        className="w-full"
      >
        {content}
      </Pressable>
    );
  }

  return (
    <AppLink href={destination} className="block w-full">
      {content}
    </AppLink>
  );
}