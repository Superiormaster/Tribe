import {
  Users,
  Clock3,
  CheckCircle2,
  Coins,
} from "lucide-react-native";

import { Text, View } from "react-native";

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
  const amount = Number(
    summary?.total_rewards_earned ?? 0
  );

  const stats = [
    {
      label: "Total Invites",
      value: summary?.total_referrals ?? 0,
      icon: Users,
      iconColor: "#6366F1",
      iconStyle: "bg-indigo-500/10",
    },
    {
      label: "Pending",
      value: summary?.pending_referrals ?? 0,
      icon: Clock3,
      iconColor: "#F59E0B",
      iconStyle: "bg-amber-500/10",
    },
    {
      label: "Qualified",
      value: summary?.qualified_referrals ?? 0,
      icon: CheckCircle2,
      iconColor: "#10B981",
      iconStyle: "bg-emerald-500/10",
    },
    {
      label: "TRBC Earned",
      value: Number.isFinite(amount)
        ? amount.toLocaleString(undefined, {
            maximumFractionDigits: 4,
          })
        : "0",
      icon: Coins,
      iconColor: "#8B5CF6",
      iconStyle: "bg-violet-500/10",
    },
  ];

  return (
    <View
      accessibilityLabel="Referral statistics"
      className="mt-5"
    >
      <View className="flex-row flex-wrap gap-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <View
              key={stat.label}
              className="w-[48%] flex-grow rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]"
            >
              {/* Label and Icon */}
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-xs text-gray-500 dark:text-white/45">
                  {stat.label}
                </Text>

                <View
                  className={`h-9 w-9 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}
                >
                  <Icon
                    size={17}
                    color={stat.iconColor}
                  />
                </View>
              </View>

              {/* Value or Loading Skeleton */}
              {loading ? (
                <View className="mt-4 h-7 w-20 rounded-md bg-gray-200 dark:bg-white/10" />
              ) : (
                <Text className="mt-3 text-xl font-semibold text-gray-900 dark:text-white">
                  {stat.value}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}