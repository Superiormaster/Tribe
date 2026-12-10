import {
  ShieldCheck,
  TrendingUp,
  Trophy,
  Swords,
  Brain,
  Target,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

export interface ChallengeRating {
  game_type: string | null;
  total_points: number | string;
  completed_challenges: number;
  wins: number;
}

interface UserRatingCardProps {
  reputationPoints: number | string;
  reputationLevel: string;
  reputationLevelName: string;
  nextLevelName: string | null;
  pointsToNextLevel: number;
  challengeRatings: ChallengeRating[];
  loading?: boolean;
}

function safeNumber(value: number | string | null | undefined) {
  const number = Number(value ?? 0);

  return Number.isFinite(number) ? number : 0;
}

function getReputationTier(points: number) {
  if (points >= 5000) {
    return {
      label: "Highly Trusted",
      next: null,
      progress: 100,
    };
  }

  if (points >= 1500) {
    return {
      label: "Trusted",
      next: 5000,
      progress: ((points - 1500) / (5000 - 1500)) * 100,
    };
  }

  if (points >= 500) {
    return {
      label: "Established",
      next: 1500,
      progress: ((points - 500) / (1500 - 500)) * 100,
    };
  }

  if (points >= 100) {
    return {
      label: "Building Reputation",
      next: 500,
      progress: ((points - 100) / (500 - 100)) * 100,
    };
  }

  return {
    label: "Getting Started",
    next: 100,
    progress: (points / 100) * 100,
  };
}

const challengeTypes = [
  {
    key: "football",
    label: "Football",
    icon: Target,
  },
  {
    key: "quiz",
    label: "Quiz",
    icon: Brain,
  },
  {
    key: "head_to_head",
    label: "Head-to-Head",
    icon: Swords,
  },
];

export default function UserRatingCard({
  reputationPoints,
  reputationLevel,
  reputationLevelName,
  nextLevelName,
  pointsToNextLevel,
  challengeRatings,
  loading = false,
}: UserRatingCardProps) {
  const reputation = safeNumber(reputationPoints);
  const tier = getReputationTier(reputation);

  const safeChallengeRatings = Array.isArray(challengeRatings)
    ? challengeRatings
    : [];

  const ratingsByType = new Map(
    safeChallengeRatings.map((rating) => [
      rating.game_type,
      rating,
    ])
  );

  const progress = Math.min(
    100,
    Math.max(0, tier.progress)
  );

  if (loading) {
    return (
      <View className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <View className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="mt-5 h-10 w-32 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="mt-5 flex-row gap-3">
          {[1, 2, 3].map((item) => (
            <View
              key={item}
              className="h-24 flex-1 rounded-xl bg-gray-100 dark:bg-gray-800"
            />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Reputation */}
      <View className="p-5">
        <View className="flex-row items-start justify-between gap-4">
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2">
              <ShieldCheck
                size={20}
                color="#4F46E5"
              />

              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Tribe Reputation
              </Text>
            </View>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Your standing across the Tribe community.
            </Text>
          </View>

          <View className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 dark:bg-indigo-500/10">
            <Text className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {reputationLevelName}
            </Text>
          </View>
        </View>

        {/* Reputation points */}
        <View className="mt-6 flex-row flex-wrap items-end justify-between gap-4">
          <View>
            <View className="flex-row items-baseline">
              <Text className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                {reputation.toLocaleString()}
              </Text>

              <Text className="ml-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                RP
              </Text>
            </View>

            <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              General reputation points
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TrendingUp
              size={17}
              color="#059669"
            />

            <Text className="flex-1 text-sm text-emerald-600 dark:text-emerald-400">
              Earn reputation through positive activity
            </Text>
          </View>
        </View>

        {/* Reputation progress */}
        <View className="mt-5">
          <View className="mb-2 flex-row items-center justify-between gap-3">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {reputationLevelName}
            </Text>

            {nextLevelName ? (
              <Text className="flex-1 text-right text-xs text-gray-500 dark:text-gray-400">
                {Number(pointsToNextLevel ?? 0).toLocaleString()} RP to{" "}
                {nextLevelName}
              </Text>
            ) : (
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                Highest reputation level
              </Text>
            )}
          </View>

          <View
            className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <View
              className="h-full rounded-full bg-indigo-600"
              style={{
                width: `${progress}%`,
              }}
            />
          </View>
        </View>
      </View>

      {/* Challenge ratings */}
      <View className="border-t border-gray-100 p-5 dark:border-gray-800">
        <View className="mb-4 flex-row items-center gap-2">
          <Trophy
            size={18}
            color="#F59E0B"
          />

          <Text className="font-semibold text-gray-900 dark:text-white">
            Challenge Ratings
          </Text>
        </View>

        <View className="gap-3">
          {challengeTypes.map((type) => {
            const Icon = type.icon;
            const rating = ratingsByType.get(type.key);

            const points = safeNumber(
              rating?.total_points
            );

            const completed = safeNumber(
              rating?.completed_challenges
            );

            const wins = safeNumber(
              rating?.wins
            );

            return (
              <View
                key={type.key}
                className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/40"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {type.label}
                  </Text>

                  <Icon
                    size={18}
                    color="#4F46E5"
                  />
                </View>

                <Text className="mt-3 text-xl font-bold text-gray-900 dark:text-white">
                  {points.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Challenge points
                </Text>

                <View className="mt-3 flex-row items-center justify-between gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    {completed.toLocaleString()} completed
                  </Text>

                  <Text className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {wins.toLocaleString()} wins
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <Text className="mt-4 text-xs leading-5 text-gray-500 dark:text-gray-400">
          General reputation and challenge points are separate.
          Reputation may contribute to monetization eligibility
          under Tribe&apos;s existing rules. Challenge points reflect
          your performance in each challenge type.
        </Text>
      </View>
    </View>
  );
}