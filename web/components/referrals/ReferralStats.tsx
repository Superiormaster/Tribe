"use client";

import {
  Users,
  Clock3,
  CheckCircle2,
  Coins,
} from "lucide-react";

export interface ReferralSummary {
  total_referrals: number;
  pending_referrals: number;
  qualified_referrals: number;
  rewarded_referrals: number;
  rejected_referrals: number;
  total_rewards_earned: string | number;
  reward_currency: string;
}

interface ReferralStatsProps {
  summary: ReferralSummary | null;
  loading?: boolean;
}

export default function ReferralStats({
  summary,
  loading = false,
}: ReferralStatsProps) {
  const stats = [
    {
      label: "Total Invites",
      value: summary?.total_referrals ?? 0,
      icon: Users,
      iconStyle:
      "bg-indigo-500/10 text-indigo-500",
    },
    {
      label: "Pending",
      value: summary?.pending_referrals ?? 0,
      icon: Clock3,
      iconStyle:
      "bg-amber-500/10 text-amber-500",
    },
    {
      label: "Qualified",
      value: summary?.qualified_referrals ?? 0,
      icon: CheckCircle2,
      iconStyle:
      "bg-emerald-500/10 text-emerald-500",
    },
    {
      label: "TRBC Earned",
      value: (() => {
        const amount = Number(summary?.total_rewards_earned ?? 0);
    
        return Number.isFinite(amount)
          ? amount.toLocaleString(undefined, {
              maximumFractionDigits: 4,
            })
          : "0";
      })(),
      icon: Coins,
      iconStyle: "bg-violet-500/10 text-violet-500",
    },
  ];
  
  return (
    <section
      aria-label="Referral statistics"
      className="mt-5"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
    
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-gray-500 dark:text-white/45">
                  {stat.label}
                </span>
    
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}
                >
                  <Icon size={17} />
                </div>
              </div>
    
              {loading ? (
                <div className="mt-4 h-7 w-20 animate-pulse rounded-md bg-gray-200 dark:bg-white/10" />
              ) : (
                <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">
                  {stat.value}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  
  );
}