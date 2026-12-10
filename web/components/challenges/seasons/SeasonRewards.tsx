"use client";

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
} from "lucide-react";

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
    rewards.find((reward) => reward.player === currentUserId) ??
    null;

  const hasRewards = rewards.length > 0;

  // A timed-out season is completed but cannot receive TRBC rewards.
  const timedOut = seasonCompleted && !rewardEligible;

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="relative overflow-hidden border-b border-gray-200 px-5 py-5 dark:border-gray-800">
          <div className="pointer-events-none absolute -right-12 -top-20 h-44 w-44 rounded-full bg-amber-400/[0.05] blur-3xl dark:bg-amber-400/[0.07]" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500/80 dark:text-amber-300/80" />

                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Season Rewards
                </h2>
              </div>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/30">
                {timedOut
                  ? "This season ended after its scheduled deadline and is not eligible for TRBC rewards."
                  : "Final TRBC rewards are settled from the completed season standings."}
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-500/70 dark:border-amber-300/10 dark:bg-amber-300/[0.06] dark:text-amber-300/70">
              <Coins className="h-5 w-5" />
            </div>
          </div>
        </div>

        {timedOut ? (
          <SeasonTimeoutNotice />
        ) : !seasonCompleted ? (
          <RewardsPending />
        ) : !hasRewards ? (
          <NoRewards />
        ) : (
          <RewardList rewards={rewards} />
        )}
      </div>

      {seasonCompleted && rewardEligible && myReward && (
        <MyRewardCard reward={myReward} />
      )}

      {!seasonCompleted && currentUser && (
        <CurrentPositionCard player={currentUser} />
      )}
    </section>
  );
}

function SeasonTimeoutNotice() {
  return (
    <div className="px-5 py-7">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-300/15 dark:bg-amber-300/[0.07] dark:text-amber-300">
        <AlertTriangle className="h-5 w-5" />
      </div>

      <h3 className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white/75">
        Season ended by timeout
      </h3>

      <p className="mx-auto mt-2 max-w-md text-center text-xs leading-6 text-gray-500 dark:text-white/40">
        The scheduled season deadline passed before the season could finish
        normally. This season has been finalized, but it is not eligible for
        TRBC rewards.
      </p>

      <div className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/40">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />

            <span className="text-xs font-medium text-gray-700 dark:text-white/70">
              Season points
            </span>
          </div>

          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Retained
          </span>
        </div>

        <div className="my-3 border-t border-gray-200 dark:border-gray-700" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-amber-500 dark:text-amber-300" />

            <span className="text-xs font-medium text-gray-700 dark:text-white/70">
              TRBC rewards
            </span>
          </div>

          <span className="text-xs font-semibold text-red-500 dark:text-red-400">
            Not eligible
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-3 dark:border-amber-300/10 dark:bg-amber-300/[0.04]">
        <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />

        <p className="text-[11px] leading-5 text-amber-800 dark:text-amber-200/70">
          No TRBC rewards will be issued for this season. Applicable season
          points remain part of the finalized standings.
        </p>
      </div>
    </div>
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
    <div className="divide-y divide-gray-200 dark:divide-gray-800">
      {sortedRewards.map((reward) => (
        <RewardRow key={reward.id} reward={reward} />
      ))}
    </div>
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
    <div className="flex items-center gap-3 px-5 py-4">
      <div
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
          rank.className,
        ].join(" ")}
      >
        <RankIcon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-gray-800 dark:text-white/75">
            {rank.label}
          </p>

          <span className="text-[10px] text-gray-400 dark:text-white/25">
            Player {reward.player}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-gray-400 dark:text-white/30">
          {processed ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-emerald-500/70 dark:text-emerald-400/70" />
              Reward settled
            </>
          ) : (
            <>
              <Clock3 className="h-3 w-3 text-amber-500/70 dark:text-amber-300/70" />
              Processing
            </>
          )}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-gray-900 dark:text-white">
          {reward.amount}
        </p>

        <p className="text-[9px] font-medium uppercase tracking-wider text-amber-500/60 dark:text-amber-300/50">
          TRBC
        </p>
      </div>
    </div>
  );
}

function MyRewardCard({
  reward,
}: {
  reward: HeadToHeadSeasonReward;
}) {
  const processed = Boolean(reward.processed_at);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-indigo-50 dark:border-indigo-400/15 dark:bg-indigo-500/[0.06]">
      <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full bg-indigo-400/[0.06] blur-3xl dark:bg-indigo-400/[0.10]" />

      <div className="relative p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-100 text-indigo-600 dark:border-indigo-300/15 dark:bg-indigo-400/10 dark:text-indigo-300">
            <Trophy className="h-5 w-5" />
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600/60 dark:text-indigo-300/60">
              Your reward
            </p>

            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {reward.amount}{" "}
              <span className="text-sm text-indigo-600/70 dark:text-indigo-300/70">
                TRBC
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-indigo-200 pt-4 dark:border-white/[0.07]">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
              Final rank
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white/75">
              #{reward.rank}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-white/25">
              Status
            </p>

            <div className="mt-1 flex items-center gap-1.5 text-xs">
              {processed ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-300">
                    Settled
                  </span>
                </>
              ) : (
                <>
                  <Clock3 className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                  <span className="text-amber-600 dark:text-amber-300">
                    Processing
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CurrentPositionCard({
  player,
}: {
  player: HeadToHeadSeasonPlayer;
}) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/35">
          <Trophy className="h-4 w-4" />
        </div>

        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-white/40">
            Current position
          </p>

          <p className="mt-0.5 text-sm font-semibold text-gray-800 dark:text-white/75">
            {player.rank ? `#${player.rank}` : "Unranked"}
            <span className="mx-2 text-gray-300 dark:text-white/15">
              ·
            </span>
            {player.points} points
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-gray-500 dark:text-white/30">
        Finish the season strongly. Final rewards are determined after
        season settlement.
      </p>
    </div>
  );
}

function RewardsPending() {
  return (
    <div className="px-5 py-7 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/25">
        <LockKeyhole className="h-5 w-5" />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/65">
        Rewards are locked
      </h3>

      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-gray-500 dark:text-white/30">
        The season must finish before final rankings and TRBC rewards are
        settled.
      </p>
    </div>
  );
}

function NoRewards() {
  return (
    <div className="px-5 py-7 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/25">
        <Award className="h-5 w-5" />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-gray-700 dark:text-white/65">
        No rewards available
      </h3>

      <p className="mt-1 text-xs text-gray-500 dark:text-white/30">
        No final reward records have been created for this season.
      </p>
    </div>
  );
}

function RewardsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 px-5 py-5 dark:border-gray-800">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
          <div className="mt-2 h-3 w-56 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        </div>

        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800"
          >
            <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />

            <div className="flex-1">
              <div className="h-3.5 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
              <div className="mt-2 h-2.5 w-20 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
            </div>

            <div className="h-4 w-16 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

function getRankConfig(rank: number) {
  if (rank === 1) {
    return {
      label: "1st Place",
      icon: Crown,
      className:
        "border-amber-200 bg-amber-50 text-amber-500 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-300",
    };
  }

  if (rank === 2) {
    return {
      label: "2nd Place",
      icon: Medal,
      className:
        "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-300/15 dark:bg-slate-300/10 dark:text-slate-300",
    };
  }

  if (rank === 3) {
    return {
      label: "3rd Place",
      icon: Medal,
      className:
        "border-orange-200 bg-orange-50 text-orange-500 dark:border-orange-300/15 dark:bg-orange-300/10 dark:text-orange-300",
    };
  }

  return {
    label: `${rank}th Place`,
    icon: Award,
    className:
      "border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-white/30",
  };
}