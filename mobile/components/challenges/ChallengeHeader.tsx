import { Text, View } from "react-native";

import type { Challenge } from "@/utils/types/challenges";

import ChallengeTypeIcon from "./ChallengeTypeIcon";
import ChallengeStatusBadge from "./ChallengeStatusBadge";

interface ChallengeHeaderProps {
  challenge: Challenge;
}

export default function ChallengeHeader({
  challenge,
}: ChallengeHeaderProps) {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-start gap-4">
        <ChallengeTypeIcon
          type={challenge.challenge_type}
          size="lg"
        />

        <View className="min-w-0 flex-1">
          {/* Status and difficulty */}
          <View className="flex-row flex-wrap items-center gap-2">
            <ChallengeStatusBadge status={challenge.status} />

            <View className="rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-800">
              <Text className="text-xs font-medium capitalize text-gray-600 dark:text-gray-400">
                {challenge.difficulty}
              </Text>
            </View>
          </View>

          {/* Title */}
          <Text className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            {challenge.title}
          </Text>

          {/* Description */}
          {challenge.description && (
            <Text className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
              {challenge.description}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}