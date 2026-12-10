import {
  CheckCircle2,
  CircleDollarSign,
  Target,
  Trophy,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  CreatorGoal,
  GoalPeriod,
} from "@/utils/monetization/types/monetization";

interface GoalProgressProps {
  goal: CreatorGoal | null;
  loading?: boolean;
  onCreateGoal?: () => void;
  className?: string;
}

const PERIOD_LABELS: Record<GoalPeriod, string> = {
  monthly: "Monthly goal",
  quarterly: "Quarterly goal",
  yearly: "Yearly goal",
};

function calculatePercentage(
  current: number,
  target: number
) {
  if (target <= 0) return 0;

  return Math.min(
    100,
    Math.max(0, (current / target) * 100)
  );
}

function formatRemaining(
  current: number,
  target: number,
  currency: CreatorGoal["currency"]
) {
  const remaining = Math.max(0, target - current);

  if (remaining <= 0) {
    return "Goal reached";
  }

  return `${formatCurrency(remaining, currency)} left to reach your goal`;
}

function formatDate(date: string | null | undefined) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function GoalSkeleton() {
  return (
    <View className="w-full rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#121212]">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 rounded-xl bg-gray-100 dark:bg-white/[0.06]" />

        <View>
          <View className="h-3 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />
          <View className="mt-2 h-2.5 w-20 rounded bg-gray-100 dark:bg-white/[0.05]" />
        </View>
      </View>

      <View className="mt-6 h-3 w-full rounded-full bg-gray-100 dark:bg-white/[0.06]" />

      <View className="mt-4 flex-row items-center justify-between">
        <View className="h-3 w-20 rounded bg-gray-100 dark:bg-white/[0.06]" />
        <View className="h-3 w-24 rounded bg-gray-100 dark:bg-white/[0.06]" />
      </View>
    </View>
  );
}

export default function GoalProgress({
  goal,
  loading = false,
  onCreateGoal,
  className = "",
}: GoalProgressProps) {
  if (loading) {
    return (
      <View className={className}>
        <GoalSkeleton />
      </View>
    );
  }

  {/* No goal */}
  if (!goal) {
    return (
      <View
        className={[
          "w-full rounded-2xl",
          "border border-gray-200 dark:border-white/[0.08]",
          "bg-white p-5 dark:bg-[#121212]",
          className,
        ].join(" ")}
      >
        <View className="items-center">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-yellow-50 dark:bg-[#FFD84D]/10">
            <Target
              size={24}
              color="#CA8A04"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white">
            Set an earning goal
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/40">
            Set a target for your Tribe earnings and
            track your progress throughout the period.
          </Text>

          {onCreateGoal && (
            <Pressable
              onPress={onCreateGoal}
              className="mt-5 h-10 flex-row items-center justify-center gap-2 rounded-xl bg-yellow-500 px-4 active:bg-yellow-400 dark:bg-[#FFD84D] dark:active:bg-[#FFE066]"
            >
              <Target
                size={16}
                color="#000000"
              />

              <Text className="text-xs font-semibold text-black">
                Create goal
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  const percentage = calculatePercentage(
    goal.current,
    goal.target
  );

  const completed =
    goal.completed || percentage >= 100;

  const displayPercentage = Math.round(
    Math.min(
      100,
      Math.max(0, goal.percentage ?? percentage)
    )
  );

  return (
    <View
      className={[
        "relative w-full overflow-hidden",
        "rounded-2xl border border-gray-200 dark:border-white/[0.08]",
        "bg-white p-5 dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Tribe accent */}
      <View
        pointerEvents="none"
        className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-yellow-400/[0.06] dark:bg-[#FFD84D]/[0.05]"
      />

      <View>
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              {completed ? (
                <Trophy
                  size={20}
                  color="#CA8A04"
                />
              ) : (
                <Target
                  size={20}
                  color="#CA8A04"
                />
              )}
            </View>

            <View className="flex-1">
              <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-white/35">
                {PERIOD_LABELS[goal.period]}
              </Text>

              <Text
                numberOfLines={2}
                className="mt-1 text-base font-semibold text-gray-800 dark:text-white"
              >
                {goal.title}
              </Text>
            </View>
          </View>

          {completed && (
            <View className="flex-row items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 dark:bg-emerald-400/10">
              <CheckCircle2
                size={14}
                color="#059669"
              />

              <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Reached
              </Text>
            </View>
          )}
        </View>

        {/* Amounts */}
        <View className="mt-6 flex-row items-end justify-between gap-4">
          <View className="flex-1">
            <Text className="text-xs text-gray-500 dark:text-white/35">
              Current earnings
            </Text>

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              {formatCurrency(
                goal.current,
                goal.currency
              )}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs text-gray-500 dark:text-white/35">
              Target
            </Text>

            <Text
              numberOfLines={1}
              className="mt-1 text-sm font-semibold text-gray-700 dark:text-white/70"
            >
              {formatCurrency(
                goal.target,
                goal.currency
              )}
            </Text>
          </View>
        </View>

        {/* Progress */}
        <View className="mt-5">
          <View
            className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/[0.07]"
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: 100,
              now: displayPercentage,
            }}
            accessibilityLabel={`${goal.title} progress`}
          >
            <View
              className="h-full rounded-full bg-yellow-500 dark:bg-[#FFD84D]"
              style={{
                width: `${displayPercentage}%`,
              }}
            />
          </View>

          <View className="mt-2 flex-row items-center justify-between gap-3">
            <Text className="text-xs font-medium text-yellow-600 dark:text-[#FFD84D]">
              {displayPercentage}% complete
            </Text>

            <Text
              numberOfLines={2}
              className="flex-1 text-right text-xs text-gray-400 dark:text-white/30"
            >
              {formatRemaining(
                goal.current,
                goal.target,
                goal.currency
              )}
            </Text>
          </View>
        </View>

        {/* Period */}
        <View className="mt-5 flex-row flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4 dark:border-white/[0.06]">
          <View className="flex-row items-center gap-2">
            <CircleDollarSign
              size={14}
              color="#CA8A04"
            />

            <Text className="text-xs text-gray-500 dark:text-white/35">
              {formatDate(goal.startDate)}
              {" — "}
              {formatDate(goal.endDate)}
            </Text>
          </View>

          {completed && (
            <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Keep going 🚀
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}