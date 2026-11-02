import {
  CheckCircle2,
  CircleDollarSign,
  Target,
  Trophy,
} from "lucide-react-native";

import { Text, Pressable, View } from "react-native";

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

  return `${formatCurrency(
    remaining,
    currency
  )} left to reach your goal`;
}

function formatDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function GoalProgress({
  goal,
  loading = false,
  onCreateGoal,
  className = "",
}: GoalProgressProps) {
  /*
   * Loading
   */
  if (loading) {
    return (
      <View
        className={[
          "w-full rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212] p-5",
          className,
        ].join(" ")}
      >
        <View>
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />

            <View>
              <View className="h-3 w-28 rounded bg-white/[0.07]" />
              <View className="mt-2 h-2.5 w-20 rounded bg-white/[0.05]" />
            </View>
          </View>

          <View className="mt-6 h-3 w-full rounded-full bg-white/[0.06]" />

          <View className="mt-4 flex-row items-center justify-between">
            <View className="h-3 w-20 rounded bg-white/[0.06]" />
            <View className="h-3 w-24 rounded bg-white/[0.06]" />
          </View>
        </View>
      </View>
    );
  }

  /*
   * No goal
   */
  if (!goal) {
    return (
      <View
        className={[
          "w-full rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212] p-5",
          className,
        ].join(" ")}
      >
        <View className="items-center">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
            <Target
              size={24}
              color="#FFD84D"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-white">
            Set an earning goal
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
            Set a target for your Tribe earnings and
            track your progress throughout the period.
          </Text>

          {onCreateGoal && (
            <Pressable
              onPress={onCreateGoal}
              className="mt-5 h-10 flex-row items-center gap-2 rounded-xl bg-[#FFD84D] px-4 active:bg-[#FFE066]"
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
      Math.max(
        0,
        goal.percentage ?? percentage
      )
    )
  );

  return (
    <View
      className={[
        "relative w-full overflow-hidden",
        "rounded-2xl border border-white/[0.08]",
        "bg-[#121212] p-5",
        className,
      ].join(" ")}
    >
      {/* Tribe accent */}
      <View className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FFD84D]/[0.05]" />

      <View>
        {/* Header */}
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              {completed ? (
                <Trophy
                  size={20}
                  color="#FFD84D"
                />
              ) : (
                <Target
                  size={20}
                  color="#FFD84D"
                />
              )}
            </View>

            <View className="min-w-0 flex-1">
              <Text className="text-xs font-medium uppercase tracking-wide text-white/35">
                {PERIOD_LABELS[goal.period]}
              </Text>

              <Text className="mt-1 text-base font-semibold text-white">
                {goal.title}
              </Text>
            </View>
          </View>

          {completed && (
            <View className="flex-row items-center gap-1.5 rounded-lg bg-emerald-400/10 px-2.5 py-1.5">
              <CheckCircle2
                size={14}
                color="#34D399"
              />

              <Text className="text-xs font-semibold text-emerald-400">
                Reached
              </Text>
            </View>
          )}
        </View>

        {/* Amounts */}
        <View className="mt-6 flex-row items-end justify-between gap-4">
          <View className="flex-1">
            <Text className="text-xs text-white/35">
              Current earnings
            </Text>

            <Text className="mt-1 text-2xl font-bold tracking-tight text-white">
              {formatCurrency(
                goal.current,
                goal.currency
              )}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs text-white/35">
              Target
            </Text>

            <Text className="mt-1 text-sm font-semibold text-white/70">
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
            className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]"
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: 100,
              now: displayPercentage,
            }}
            accessibilityLabel={`${goal.title} progress`}
          >
            <View
              className="h-full rounded-full bg-[#FFD84D]"
              style={{
                width: `${displayPercentage}%`,
              }}
            />
          </View>

          <View className="mt-2 flex-row items-center justify-between gap-3">
            <Text className="text-xs font-medium text-[#FFD84D]">
              {displayPercentage}% complete
            </Text>

            <Text className="flex-1 text-right text-xs text-white/30">
              {formatRemaining(
                goal.current,
                goal.target,
                goal.currency
              )}
            </Text>
          </View>
        </View>

        {/* Period */}
        <View className="mt-5 flex-row flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
          <View className="flex-row items-center gap-2">
            <CircleDollarSign
              size={14}
              color="rgba(255,216,77,0.7)"
            />

            <Text className="text-xs text-white/35">
              {formatDate(goal.startDate)}
              {" — "}
              {formatDate(goal.endDate)}
            </Text>
          </View>

          {completed && (
            <Text className="text-xs font-medium text-emerald-400">
              Keep going 🚀
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}