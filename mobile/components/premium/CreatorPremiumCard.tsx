import React from "react";

import {
Image,
Pressable,
Text,
View,
} from "react-native";

import type {
CreatorPremium,
} from "@/lib/premium/types";

interface CreatorPremiumCardProps {
premium: CreatorPremium;
onManage?: (premium: CreatorPremium) => void;
onEdit?: (premium: CreatorPremium) => void;
onPublish?: (premium: CreatorPremium) => void;
publishing?: boolean;
}

export default function CreatorPremiumCard({
premium,
onManage,
onEdit,
onPublish,
publishing = false,
}: CreatorPremiumCardProps) {
const isPublished =
premium.status === "published";

const isArchived =
premium.status === "archived";

const formattedPrice = Number(
premium.price || 0
).toLocaleString();

return (
<View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
{premium.cover_image ? (
<Image
source={{
uri: premium.cover_image,
}}
accessibilityLabel={premium.title}
className="aspect-[16/8] w-full bg-gray-100 dark:bg-gray-800"
resizeMode="cover"
/>
) : (
<View className="aspect-[16/8] items-center justify-center bg-gray-100 dark:bg-gray-800">
<Text className="text-sm text-gray-400 dark:text-gray-500">
No cover image
</Text>
</View>
)}

  <View className="p-5">
    <View className="flex-row items-start justify-between gap-3">
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-gray-900 dark:text-white"
        >
          {premium.title}
        </Text>

        <Text className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
          {premium.premium_type}
        </Text>
      </View>

      <View
        className={`rounded-full px-2.5 py-1 ${
          isPublished
            ? "bg-green-100 dark:bg-green-950/40"
            : isArchived
              ? "bg-gray-100 dark:bg-gray-800"
              : "bg-amber-100 dark:bg-amber-950/40"
        }`}
      >
        <Text
          className={`text-xs font-medium ${
            isPublished
              ? "text-green-700 dark:text-green-400"
              : isArchived
                ? "text-gray-600 dark:text-gray-400"
                : "text-amber-700 dark:text-amber-400"
          }`}
        >
          {premium.status}
        </Text>
      </View>
    </View>

    {premium.description ? (
      <Text
        numberOfLines={2}
        className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400"
      >
        {premium.description}
      </Text>
    ) : null}

    <View className="mt-4 flex-row items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
      <View>
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          Price
        </Text>

        <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
          {premium.currency} {formattedPrice}
        </Text>
      </View>

      <View className="items-end">
        <Text className="text-xs text-gray-500 dark:text-gray-400">
          Created
        </Text>

        <Text className="mt-1 text-xs text-gray-700 dark:text-gray-300">
          {premium.created_at
            ? new Date(
                premium.created_at
              ).toLocaleDateString()
            : "—"}
        </Text>
      </View>
    </View>

    <View className="mt-5 flex-row gap-2">
      {onManage ? (
        <Pressable
          onPress={() => onManage(premium)}
          className="flex-1 items-center rounded-xl border border-gray-300 px-4 py-2.5 dark:border-gray-700"
        >
          <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Manage
          </Text>
        </Pressable>
      ) : null}

      {onEdit ? (
        <Pressable
          onPress={() => onEdit(premium)}
          className="flex-1 items-center rounded-xl bg-indigo-600 px-4 py-2.5 active:bg-indigo-700"
        >
          <Text className="text-sm font-semibold text-white">
            Edit
          </Text>
        </Pressable>
      ) : null}
    </View>

    {!isPublished &&
    !isArchived &&
    onPublish ? (
      <Pressable
        onPress={() => onPublish(premium)}
        disabled={publishing}
        className="mt-2 items-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 dark:border-indigo-900/50 dark:bg-indigo-950/30"
      >
        <Text className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">
          {publishing
            ? "Publishing..."
            : "Publish premium"}
        </Text>
      </Pressable>
    ) : null}
  </View>
</View>

);
}