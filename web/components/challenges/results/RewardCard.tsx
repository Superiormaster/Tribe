"use client";

import type { ChallengeReward } from "@/utils/types/challenges";

interface RewardCardProps {
  reward: ChallengeReward;
}

function formatTrbc(value: string) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return value;
  }

  return amount.toLocaleString("en-NG", {
    maximumFractionDigits: 2,
  });
}

const rewardLabels: Record<ChallengeReward["reward_type"], string> = {
  prize: "Challenge prize",
  bonus: "Bonus reward",
  refund: "Entry refund",
};

export default function RewardCard({
  reward,
}: RewardCardProps) {
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Reward
          </p>

          <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
            {rewardLabels[reward.reward_type]}
          </h2>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-lg dark:bg-emerald-900/40">
          🪙
        </div>
      </div>

      <div className="mt-5">
        <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
          +{formatTrbc(reward.amount)} TRBC
        </p>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Added to your reward balance.
        </p>
      </div>

      <div className="mt-5 border-t border-emerald-200 pt-4 dark:border-emerald-900/50">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-500 dark:text-gray-400">
            Reference
          </span>

          <span className="max-w-[60%] truncate font-medium text-gray-700 dark:text-gray-300">
            {reward.reference}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="text-gray-500 dark:text-gray-400">
            Processed
          </span>

          <span className="text-gray-700 dark:text-gray-300">
            {new Date(reward.processed_at).toLocaleDateString("en-NG", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>
    </div>
  );
}