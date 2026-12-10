import React from "react";
import { Image, Text, View } from "react-native";

import AppLink from "@/components/AppLink";
import type { PremiumCreator } from "@/lib/premium/types";

interface PremiumCreatorCardProps {
  creator: PremiumCreator;
  premiumCount?: number;
  href?: string;
}

export default function PremiumCreatorCard({
  creator,
  premiumCount,
  href,
}: PremiumCreatorCardProps) {
  const creatorName =
    creator.display_name ||
    creator.username ||
    "Creator";

  const username = creator.username
    ? `@${creator.username}`
    : null;

  const content = (
    <View className="flex-row items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      {creator.avatar ? (
        <Image
          source={{ uri: creator.avatar }}
          accessibilityLabel={creatorName}
          className="h-12 w-12 shrink-0 rounded-full"
          resizeMode="cover"
        />
      ) : (
        <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/50">
          <Text className="text-base font-semibold text-indigo-700 dark:text-indigo-400">
            {creatorName.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-sm font-semibold text-gray-900 dark:text-white"
        >
          {creatorName}
        </Text>

        {username ? (
          <Text
            numberOfLines={1}
            className="mt-0.5 text-xs text-gray-500 dark:text-gray-400"
          >
            {username}
          </Text>
        ) : null}

        {typeof premiumCount === "number" ? (
          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {premiumCount}{" "}
            {premiumCount === 1 ? "premium" : "premiums"}
          </Text>
        ) : null}
      </View>

      {href ? (
        <Text className="shrink-0 text-lg text-gray-400 dark:text-gray-500">
          →
        </Text>
      ) : null}
    </View>
  );

  if (!href) {
    return content;
  }

  return (
    <AppLink href={href} className="block w-full">
      {content}
    </AppLink>
  );
}