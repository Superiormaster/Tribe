"use client";

import {
  Coins,
  Clock3,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
} from "lucide-react";

export type ReferralRewardStatus =
  | "pending"
  | "credited"
  | "reversed";

export interface ReferralRewardRecord {
  id: number;
  referred_username: string;
  amount: string | number;
  balance_type: string;
  reward_currency: string;
  status: ReferralRewardStatus;
  transaction_reference: string;
  credited_at: string | null;
  reversed_at: string | null;
  created_at: string;
}

interface ReferralRewardsHistoryProps {
  rewards: ReferralRewardRecord[];
  loading?: boolean;
  error?: string | null;
  activeFilter: "all" | ReferralRewardStatus;
  onFilterChange: (
    filter: "all" | ReferralRewardStatus
  ) => void;
  onRetry?: () => void;
}

const filters: {
  label: string;
  value: "all" | ReferralRewardStatus;
}[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Credited", value: "credited" },
  { label: "Reversed", value: "reversed" },
];

function formatDate(value: string | null) {
  if (!value) return "Not available";
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }
  
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(
  status: ReferralRewardStatus
) {
  switch (status) {
  case "credited":
    return {
      icon: CheckCircle2,
      className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    };
  
  case "reversed":
    return {
      icon: RotateCcw,
      className:
        "bg-red-500/10 text-red-600 dark:text-red-400",
    };
  
  default:
    return {
      icon: Clock3,
      className:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    };
  }
}

export default function ReferralRewardsHistory({
  rewards,
  loading = false,
  error = null,
  activeFilter,
  onFilterChange,
  onRetry,
}: ReferralRewardsHistoryProps) {
  return (
    <section
      id="referral-reward-history"
      className="mt-8 scroll-mt-6 pb-8"
    >
      <div className="mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-500">
          TRBC activity
        </p>
    
        <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
          Reward History
        </h2>
    
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          Follow the status of your referral rewards.
        </p>
      </div>
    
      <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/[0.07] dark:bg-[#111111] sm:p-4">
        <div className="flex gap-2 overflow-x-auto pb-3">
          {filters.map((filter) => {
            const selected =
              activeFilter === filter.value;
    
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() =>
                  onFilterChange(filter.value)
                }
                aria-pressed={selected}
                className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium transition ${
                  selected
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/[0.06] dark:text-white/60 dark:hover:bg-white/10"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
    
        {loading ? (
          <div className="space-y-3 py-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]"
              >
                <div className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/10" />
    
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-32 rounded bg-gray-200 dark:bg-white/10" />
                  <div className="h-2 w-24 rounded bg-gray-200 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-red-500">
              {error}
            </p>
    
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
              >
                <RefreshCw size={14} />
                Try again
              </button>
            )}
          </div>
        ) : rewards.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
              <Coins size={22} />
            </div>
    
            <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
              No reward transactions yet
            </h3>
    
            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-gray-500 dark:text-white/40">
              Your referral reward transactions will appear here when records are created.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
            {rewards.map((reward) => {
              const statusStyle = getStatusStyle(
                reward.status
              );
              const StatusIcon = statusStyle.icon;
    
              const amount = Number(reward.amount);
    
              return (
                <div
                  key={reward.id}
                  className="flex items-center gap-3 py-4 first:pt-2 last:pb-2"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                    <Coins size={18} />
                  </div>
    
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      Referral reward
                    </p>
    
                    <p className="mt-1 truncate text-[11px] text-gray-500 dark:text-white/40">
                      @{reward.referred_username}
                    </p>
    
                    <p className="mt-1 text-[10px] text-gray-400 dark:text-white/25">
                      {formatDate(
                        reward.credited_at ??
                          reward.created_at
                      )}
                    </p>
                  </div>
    
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {Number.isFinite(amount)
                        ? amount.toLocaleString(
                            undefined,
                            {
                              maximumFractionDigits: 4,
                            }
                          )
                        : "—"}{" "}
                      <span className="text-[10px] font-medium text-indigo-500">
                        {reward.reward_currency}
                      </span>
                    </p>
    
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium capitalize ${statusStyle.className}`}
                    >
                      <StatusIcon size={11} />
                      {reward.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}