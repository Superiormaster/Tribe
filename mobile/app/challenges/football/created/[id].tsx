import React from "react";
import {
  ScrollView,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { useLocalSearchParams } from "expo-router";


export default function FootballChallengeCreatedPage() {
  const { id } = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const routeId = Array.isArray(id) ? id[0] : id;

  const challengeId = Number(routeId);

  const validChallengeId =
    Number.isSafeInteger(challengeId) && challengeId > 0;

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-950"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 16,
        paddingVertical: 48,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-xl">
        <View className="items-center rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {/* Success icon */}
          <View className="h-16 w-16 items-center justify-center rounded-full bg-green-50 dark:bg-green-950/30">
            <Text className="text-3xl font-bold text-green-600 dark:text-green-400">
              ✓
            </Text>
          </View>

          <Text className="mt-5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Football Challenge
          </Text>

          <Text className="mt-2 text-center text-2xl font-bold text-gray-900 dark:text-white">
            Challenge Created
          </Text>

          <Text className="mt-3 text-center text-sm leading-6 text-gray-500 dark:text-gray-400">
            Your football challenge is now available for participants.
          </Text>

          {/* Challenge information */}
          <View className="mt-6 w-full items-center rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white">
              {validChallengeId
                ? `Challenge #${challengeId}`
                : "Challenge created"}
            </Text>

            <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Waiting for participants...
            </Text>
          </View>

          {/* View challenge */}
          {validChallengeId ? (
            <AppLink
              href={`/challenges/football/${challengeId}`}
              className="mt-6 w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3.5"
            >
              <Text className="text-center text-sm font-semibold text-white">
                View Challenge
              </Text>
            </AppLink>
          ) : null}

          {/* Create another */}
          <AppLink
            href="/challenges/football"
            className="mt-3 w-full items-center justify-center rounded-xl border border-gray-200 px-5 py-3.5 dark:border-gray-800"
          >
            <Text className="text-center text-sm font-semibold text-gray-700 dark:text-gray-300">
              Create Another
            </Text>
          </AppLink>
        </View>
      </View>
    </ScrollView>
  );
}