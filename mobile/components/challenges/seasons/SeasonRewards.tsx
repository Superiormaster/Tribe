import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock3,
  Coins,
  Crown,
  LockKeyhole,
  Medal,
  Trophy,
} from "lucide-react-native";

import type { LucideIcon } from "lucide-react-native";

import type {
  HeadToHeadSeasonReward,
  HeadToHeadSeasonPlayer,
} from "@/utils/types/challenges";

type SeasonRewardsProps = {
  rewards: HeadToHeadSeasonReward[];
  currentUserId?: number;
  currentUser?: HeadToHeadSeasonPlayer | null;
  seasonCompleted?: boolean;
  rewardEligible?: boolean;
  loading?: boolean;
  myReward?: HeadToHeadSeasonReward | null;
};

export default function SeasonRewards({
  rewards,
  currentUserId,
  currentUser,
  seasonCompleted = false,
  rewardEligible = true,
  loading = false,
  myReward: suppliedMyReward,
}: SeasonRewardsProps) {
  if (loading) {
    return <RewardsSkeleton />;
  }

  const myReward =
    suppliedMyReward ??
    rewards.find((reward) => reward.player_id === currentUserId) ??
    null;

  const hasRewards = rewards.length > 0;

  // A timed-out season is completed but cannot receive TRBC rewards.
  const timedOut = seasonCompleted && !rewardEligible;

  return (
    <View className="gap-4">
      <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="relative overflow-hidden border-b border-gray-200 px-5 py-5 dark:border-gray-800">
          <View
            pointerEvents="none"
            className="absolute -right-12 -top-20 h-44 w-44 rounded-full bg-amber-400/10"
          />

          <View className="relative flex-row items-start justify-between gap-4">
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Award size={16} color="#D97706" />

                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                  Season Rewards
                </Text>
              </View>

              <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
                {timedOut
                  ? "This season ended after its scheduled deadline and is not eligible for TRBC rewards."
                  : "Final TRBC rewards are settled from the completed season standings."}
              </Text>
            </View>

            <View className="h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-300/10 dark:bg-amber-300/10">
              <Coins size={20} color="#D97706" />
            </View>
          </View>
        </View>

        {timedOut ? (
          <SeasonTimeoutNotice />
        ) : !seasonCompleted ? (
          <RewardsPending />
        ) : !hasRewards ? (
          <NoRewards />
        ) : (
          <RewardList rewards={rewards} />
        )}
      </View>

      {seasonCompleted && rewardEligible && myReward && (
        <MyRewardCard reward={myReward} />
      )}

      {!seasonCompleted && currentUser && (
        <CurrentPositionCard player={currentUser} />
      )}
    </View>
  );
}

function SeasonTimeoutNotice() {
  return (
    <View className="px-5 py-7">
      <View className="mx-auto h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-300/15 dark:bg-amber-300/10">
        <AlertTriangle size={20} color="#D97706" />
      </View>

      <Text className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white/75">
        Season ended by timeout
      </Text>

      <Text className="mx-auto mt-2 max-w-md text-center text-xs leading-6 text-gray-500 dark:text-white/40">
        The scheduled season deadline passed before the season could finish
        normally. This season has been finalized, but it is not eligible for
        TRBC rewards.
      </Text>

      <View className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/40">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <Trophy size={16} color="#6366F1" />

            <Text className="text-xs font-medium text-gray-700 dark:text-white/70">
              Season points
            </Text>
          </View>

          <Text className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Retained
          </Text>
        </View>

        <View className="my-3 border-t border-gray-200 dark:border-gray-700" />

        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <Coins size={16} color="#D97706" />

            <Text className="text-xs font-medium text-gray-700 dark:text-white/70">
              TRBC rewards
            </Text>
          </View>

          <Text className="text-xs font-semibold text-red-500 dark:text-red-400">
            Not eligible
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-3 dark:border-amber-300/10 dark:bg-amber-300/5">
        <LockKeyhole size={14} color="#D97706" />

        <Text className="flex-1 text-[11px] leading-5 text-amber-800 dark:text-amber-200/70">
          No TRBC rewards will be issued for this season. Applicable season
          points remain part of the finalized standings.
        </Text>
      </View>
    </View>
  );
}

function RewardList({
  rewards,
}: {
  rewards: HeadToHeadSeasonReward[];
}) {
  const sortedRewards = [...rewards].sort(
    (a, b) => a.rank - b.rank,
  );

  return (
    <View>
      {sortedRewards.map((reward, index) => (
        <View
          key={reward.id}
          className={
            index < sortedRewards.length - 1
              ? "border-b border-gray-200 dark:border-gray-800"
              : ""
          }
        >
          <RewardRow reward={reward} />
        </View>
      ))}
    </View>
  );
}

function RewardRow({
  reward,
}: {
  reward: HeadToHeadSeasonReward;
}) {
  const rank = getRankConfig(reward.rank);

  const processed = Boolean(reward.processed_at);
  const RankIcon = rank.icon;

  return (
    <View className="flex-row items-center gap-3 px-5 py-4">
      <View
        className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
        style={{
          backgroundColor: rank.backgroundColor,
          borderColor: rank.borderColor,
        }}
      >
        <RankIcon size={16} color={rank.color} />
      </View>

      <View className="min-w-0 flex-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="text-sm font-semibold text-gray-800 dark:text-white/75">
            {rank.label}
          </Text>

          <Text className="text-[10px] text-gray-400 dark:text-white/25">
            @{reward.username}
          </Text>
        </View>

        <View className="mt-1 flex-row items-center gap-1.5">
          {processed ? (
            <>
              <CheckCircle2 size={12} color="#10B981" />
              <Text className="text-[10px] text-gray-400 dark:text-white/30">
                Reward settled
              </Text>
            </>
          ) : (
            <>
              <Clock3 size={12} color="#D97706" />
              <Text className="text-[10px] text-gray-400 dark:text-white/30">
                Processing
              </Text>
            </>
          )}
        </View>
      </View>

      <View className="shrink-0 items-end">
        <Text className="text-sm font-bold text-gray-900 dark:text-white">
          {reward.amount}
        </Text>

        <Text className="text-[9px] font-medium uppercase tracking-wider text-amber-500/60 dark:text-amber-300/50">
          TRBC
        </Text>
      </View>
    </View>
  );
}

function MyRewardCard({
  reward,
}: {
  reward: HeadToHeadSeasonReward;
}) {
  const processed = Boolean(reward.processed_at);

  return (
    <View className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/15 dark:bg-indigo-500/10">
      <View
        pointerEvents="none"
        className="absolute -right-10 -top-20 h-48 w-48 rounded-full bg-indigo-400/10"
      />

      <View className="relative p-5">
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-100 dark:border-indigo-300/15 dark:bg-indigo-400/10">
            <Trophy size={20} color="#6366F1" />
          </View>

          <View>
            <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600/60 dark:text-indigo-300/60">
              Your reward
            </Text>

            <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {reward.amount}{" "}
              <Text className="text-sm text-indigo-600/70 dark:text-indigo-300/70">
                TRBC
              </Text>
            </Text>
          </View>
        </View>

        <View className="mt-5 flex-row items-center justify-between border-t border-indigo-200 pt-4 dark:border-white/10">
          <View>
            <Text className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
              Final rank
            </Text>

            <Text className="mt-1 text-sm font-semibold text-gray-800 dark:text-white/75">
              #{reward.rank}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
              Status
            </Text>

            <View className="mt-1 flex-row items-center gap-1.5">
              {processed ? (
                <>
                  <CheckCircle2 size={14} color="#10B981" />
                  <Text className="text-xs text-emerald-600 dark:text-emerald-300">
                    Settled
                  </Text>
                </>
              ) : (
                <>
                  <Clock3 size={14} color="#D97706" />
                  <Text className="text-xs text-amber-600 dark:text-amber-300">
                    Processing
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function CurrentPositionCard({
  player,
}: {
  player: HeadToHeadSeasonPlayer;
}) {
  return (
    <View className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          <Trophy size={16} color="#9CA3AF" />
        </View>

        <View className="flex-1">
          <Text className="text-xs font-medium text-gray-500 dark:text-white/40">
            Current position
          </Text>

          <Text className="mt-0.5 text-sm font-semibold text-gray-800 dark:text-white/75">
            {player.rank ? `#${player.rank}` : "Unranked"}
            <Text className="text-gray-300 dark:text-white/15">
              {"  ·  "}
            </Text>
            {player.points} points
          </Text>
        </View>
      </View>

      <Text className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/30">
        Finish the season strongly. Final rewards are determined after
        season settlement.
      </Text>
    </View>
  );
}

function RewardsPending() {
  return (
    <View className="items-center px-5 py-7">
      <View className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <LockKeyhole size={20} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/65">
        Rewards are locked
      </Text>

      <Text className="mt-1 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/30">
        The season must finish before final rankings and TRBC rewards are
        settled.
      </Text>
    </View>
  );
}

function NoRewards() {
  return (
    <View className="items-center px-5 py-7">
      <View className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
        <Award size={20} color="#9CA3AF" />
      </View>

      <Text className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/65">
        No rewards available
      </Text>

      <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/30">
        No final reward records have been created for this season.
      </Text>
    </View>
  );
}

function RewardsSkeleton() {
  return (
    <View className="gap-4">
      <View className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <View className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">
          <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
          <View className="mt-2 h-3 w-56 rounded bg-gray-200 dark:bg-gray-800" />
        </View>

        {Array.from({ length: 3 }).map((_, index) => (
          <View
            key={index}
            className="flex-row items-center gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800"
          >
            <View className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-gray-800" />

            <View className="flex-1">
              <View className="h-3.5 w-24 rounded bg-gray-200 dark:bg-gray-800" />
              <View className="mt-2 h-2.5 w-20 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            <View className="h-4 w-16 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        ))}
      </View>
    </View>
  );
}

function getRankConfig(rank: number): {
  label: string;
  icon: LucideIcon;
  backgroundColor: string;
  borderColor: string;
  color: string;
} {
  if (rank === 1) {
    return {
      label: "1st Place",
      icon: Crown,
      backgroundColor: "#FFFBEB",
      borderColor: "#FDE68A",
      color: "#D97706",
    };
  }

  if (rank === 2) {
    return {
      label: "2nd Place",
      icon: Medal,
      backgroundColor: "#F8FAFC",
      borderColor: "#CBD5E1",
      color: "#64748B",
    };
  }

  if (rank === 3) {
    return {
      label: "3rd Place",
      icon: Medal,
      backgroundColor: "#FFF7ED",
      borderColor: "#FED7AA",
      color: "#EA580C",
    };
  }

  return {
    label: `${rank}th Place`,
    icon: Award,
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    color: "#9CA3AF",
  };
}