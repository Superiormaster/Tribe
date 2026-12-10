import { Text, View } from "react-native";

import type { Challenge } from "@/utils/types/challenges";

import ChallengeCard from "./ChallengeCard";

interface ChallengeListProps {
  challenges: Challenge[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

function LoadingCard() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-gray-800" />

        <View className="flex-1">
          <View className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-800" />
          <View className="mt-2 h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
        </View>
      </View>

      <View className="mt-5 h-10 rounded bg-gray-200 dark:bg-gray-800" />

      <View className="mt-5 flex-row gap-3">
        <View className="h-16 flex-1 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <View className="h-16 flex-1 rounded-xl bg-gray-200 dark:bg-gray-800" />
      </View>
    </View>
  );
}

export default function ChallengeList({
  challenges,
  loading = false,
  error = null,
  emptyMessage = "No challenges are available right now.",
}: ChallengeListProps) {
  if (loading) {
    return (
      <View className="gap-4">
        <LoadingCard />
        <LoadingCard />
        <LoadingCard />
        <LoadingCard />
      </View>
    );
  }

  if (error) {
    return (
      <View className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">
        <Text className="text-center text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </Text>
      </View>
    );
  }

  if (challenges.length === 0) {
    return (
      <View className="rounded-2xl border border-gray-200 bg-white p-10 dark:border-gray-800 dark:bg-gray-900">
        <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
          {emptyMessage}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-4">
      {challenges.map((challenge) => (
        <ChallengeCard
          key={challenge.id}
          challenge={challenge}
        />
      ))}
    </View>
  );
}