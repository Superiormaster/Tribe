import React from "react";
import { View } from "react-native";

export default function CommunityChatSkeleton() {
  return (
    <View className="flex-1 bg-gray-300 dark:bg-[#0b141a]">
      {/* =========================
          CHAT HEADER
      ========================= */}
      <View className="h-16 shrink-0 flex-row items-center gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
        {/* Back button */}
        <View className="h-9 w-9 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

        {/* Community avatar */}
        <View className="h-10 w-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

        {/* Community information */}
        <View className="min-w-0 flex-1 gap-2">
          <View className="h-4 w-32 rounded-md bg-gray-200 dark:bg-gray-800" />
          <View className="h-3 w-20 rounded-md bg-gray-100 dark:bg-gray-900" />
        </View>

        {/* Header actions */}
        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 rounded-full bg-gray-200 dark:bg-gray-800" />
          <View className="h-9 w-9 rounded-full bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      {/* =========================
          MESSAGES
      ========================= */}
      <View className="min-h-0 flex-1 px-3 py-4">
        {/* Date separator */}
        <View className="mb-6 items-center">
          <View className="h-6 w-20 rounded-full bg-gray-100 dark:bg-gray-900" />
        </View>

        <View className="gap-5">
          {/* Incoming message */}
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="max-w-[72%] gap-2">
              <View className="h-3 w-20 rounded-md bg-gray-100 dark:bg-gray-900" />
              <View className="h-12 w-48 rounded-2xl rounded-bl-md bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>

          {/* Incoming message */}
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="h-16 w-64 rounded-2xl rounded-bl-md bg-gray-200 dark:bg-gray-800" />
          </View>

          {/* Own message */}
          <View className="items-end">
            <View className="max-w-[72%]">
              <View className="h-12 w-52 rounded-2xl rounded-br-md bg-indigo-100 dark:bg-indigo-950/60" />
            </View>
          </View>

          {/* Own message */}
          <View className="items-end">
            <View className="h-16 w-64 rounded-2xl rounded-br-md bg-indigo-100 dark:bg-indigo-950/60" />
          </View>

          {/* Incoming message */}
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="max-w-[72%]">
              <View className="h-10 w-40 rounded-2xl rounded-bl-md bg-gray-200 dark:bg-gray-800" />
            </View>
          </View>

          {/* Incoming media placeholder */}
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="h-44 w-56 rounded-2xl rounded-bl-md bg-gray-200 dark:bg-gray-800" />
          </View>

          {/* Own message */}
          <View className="items-end">
            <View className="h-12 w-44 rounded-2xl rounded-br-md bg-indigo-100 dark:bg-indigo-950/60" />
          </View>

          {/* Incoming message */}
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

            <View className="h-12 w-56 rounded-2xl rounded-bl-md bg-gray-200 dark:bg-gray-800" />
          </View>
        </View>
      </View>

      {/* =========================
          COMPOSER
      ========================= */}
      <View className="shrink-0 border-t border-gray-200 bg-white px-3 py-3 dark:border-gray-800 dark:bg-gray-950">
        <View className="flex-row items-center gap-2">
          {/* Attachment */}
          <View className="h-10 w-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

          {/* Input */}
          <View className="h-11 flex-1 rounded-full bg-gray-100 dark:bg-gray-900" />

          {/* Emoji / action */}
          <View className="h-10 w-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />

          {/* Send */}
          <View className="h-10 w-10 shrink-0 rounded-full bg-indigo-200 dark:bg-indigo-950/70" />
        </View>
      </View>
    </View>
  );
}