import { Text, View } from "react-native";

import AppLink from "@/components/AppLink";
import type { Challenge } from "@/utils/types/challenges";

import ChallengeTypeIcon from "./ChallengeTypeIcon";
import ChallengeStatusBadge from "./ChallengeStatusBadge";
import ChallengePrizePool from "./ChallengePrizePool";
import ChallengeParticipants from "./ChallengeParticipants";
import ChallengeCountdown from "./ChallengeCountdown";

interface ChallengeCardProps {
  challenge: Challenge;
  className?: string;
}

export default function ChallengeCard({
  challenge,
  className = "",
}: ChallengeCardProps) {
  const challengeType = challenge.challenge_type ?? "";

  const href =
    challengeType === "football"
      ? `/challenges/football/${challenge.id}`
      : challengeType === "head_to_head"
        ? `/challenges/head-to-head/${challenge.id}`
        : `/challenges/trivia/${challenge.id}`;

  return (
    <View
      className={[
        "overflow-hidden rounded-2xl border",
        "border-gray-200 bg-white",
        "dark:border-gray-800 dark:bg-gray-900",
        className,
      ].join(" ")}
    >
      <AppLink href={href}>
        <View className="p-5">
          {/* Header */}
          <View className="flex-row items-start justify-between gap-4">
            <View className="min-w-0 flex-1 flex-row items-center gap-3">
              <ChallengeTypeIcon type={challengeType} />

              <View className="min-w-0 flex-1">
                <Text className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {challengeType.replace(/_/g, " ")}
                </Text>

                <Text
                  numberOfLines={1}
                  className="mt-1 text-lg font-bold text-gray-900 dark:text-white"
                >
                  {challenge.title}
                </Text>
              </View>
            </View>

            <ChallengeStatusBadge status={challenge.status} />
          </View>

          {/* Description */}
          {challenge.description && (
            <Text
              numberOfLines={2}
              className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400"
            >
              {challenge.description}
            </Text>
          )}

          {/* Prize pool and participants */}
          <View className="mt-5 flex-row gap-3">
            <View className="min-w-0 flex-1">
              <ChallengePrizePool
                amount={challenge.prize_pool}
                entryFee={challenge.entry_fee}
              />
            </View>

            <View className="min-w-0 flex-1">
              <ChallengeParticipants
                current={challenge.participant_count}
                maximum={challenge.max_participants}
              />
            </View>
          </View>

          {/* Footer */}
          <View className="mt-5 flex-row items-center justify-between gap-4 border-t border-gray-100 pt-4 dark:border-gray-800">
            <View className="flex-1">
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Difficulty
              </Text>

              <Text className="mt-1 text-sm font-semibold capitalize text-gray-800 dark:text-gray-200">
                {challenge.difficulty}
              </Text>
            </View>

            <View className="flex-shrink">
              <ChallengeCountdown
                startsAt={challenge.starts_at}
                endsAt={challenge.ends_at}
                status={challenge.status}
              />
            </View>
          </View>
        </View>
      </AppLink>
    </View>
  );
}