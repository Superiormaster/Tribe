// src/components/sports/JoinTribeCTA.tsx

import React from "react";
import AppLink from "@/components/AppLink";
import {
  ArrowRight,
  Users,
} from "lucide-react-native";
import { Text, View } from "react-native";

interface JoinTribeCTAProps {
  title?: string;
  description?: string;
  href?: string;
  compact?: boolean;
}

export default function JoinTribeCTA({
  title = "Join the Tribe",
  description = "Connect with fans, share your opinions and join the conversation.",
  href = "/",
  compact = false,
}: JoinTribeCTAProps) {
  if (compact) {
    return (
      <AppLink
        href={href}
        className="flex-row items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
      >
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600">
          <Users
            size={20}
            color="#ffffff"
          />
        </View>

        <View className="min-w-0 flex-1">
          <Text className="font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </Text>

          <Text className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Join the conversation
          </Text>
        </View>

        <ArrowRight
          size={20}
          color="#9ca3af"
        />
      </AppLink>
    );
  }

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <View className="relative px-6 py-8">
        {/* Decorative background circles */}
        <View className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-indigo-600/10" />

        <View className="absolute -bottom-16 -left-10 h-32 w-32 rounded-full bg-gray-200/60 dark:bg-gray-800/60" />

        <View className="relative">
          <View className="mb-4 h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <Users
              size={24}
              color="#ffffff"
            />
          </View>

          <Text className="text-xl font-bold text-gray-900 dark:text-white">
            {title}
          </Text>

          <Text className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
            {description}
          </Text>

          <AppLink
            href={href}
            className="mt-6 flex-row items-center justify-center gap-2 self-start rounded-lg bg-indigo-600 px-5 py-2.5"
          >
            <Text className="text-sm font-semibold text-white">
              Join Tribe
            </Text>

            <ArrowRight
              size={16}
              color="#ffffff"
            />
          </AppLink>
        </View>
      </View>
    </View>
  );
}