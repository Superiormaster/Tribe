import {
  Coins,
  Gift,
  Heart,
  Sparkles,
  Users,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  AudienceReward,
  AudienceRewardType,
  MonetizationCurrency,
} from "@/utils/monetization/types/monetization";

interface AudienceRewardsProps {
  rewards: AudienceReward[];
  loading?: boolean;
  currency?: MonetizationCurrency;
  onViewAll?: () => void;
  className?: string;
}

const REWARD_CONFIG: Record<
  AudienceRewardType,
  {
    icon: typeof Gift;
    label: string;
  }
> = {
  tip: {
    icon: Coins,
    label: "Tips",
  },

  gift: {
    icon: Gift,
    label: "Gifts",
  },

  paid_like: {
    icon: Heart,
    label: "Paid Likes",
  },

  subscription: {
    icon: Users,
    label: "Subscriptions",
  },

  coin: {
    icon: Coins,
    label: "Coins",
  },
};

function RewardSkeleton() {
  return (
    <View className="flex-row items-center gap-3 rounded-xl bg-gray-50 dark:bg-white/[0.025] p-3">
      <View className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-24 rounded bg-gray-200 dark:bg-white/[0.07]" />
        <View className="mt-2 h-2.5 w-16 rounded bg-gray-100 dark:bg-white/[0.05]" />
      </View>

      <View className="h-3 w-16 rounded bg-gray-200 dark:bg-white/[0.06]" />
    </View>
  );
}

export default function AudienceRewards({
  rewards,
  loading = false,
  currency = "NGN",
  onViewAll,
  className = "",
}: AudienceRewardsProps) {
  const totalRewards = rewards.reduce(
    (total, reward) =>
      total + Number(reward.amount ?? 0),
    0
  );

  return (
    <View
      className={[
        "w-full overflow-hidden rounded-2xl",
        "border border-gray-200 dark:border-white/[0.08]",
        "bg-white dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-4 border-b border-gray-200 dark:border-white/[0.07] px-4 py-4">
        <View className="flex-row flex-1 items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
            <Users
              size={20}
              color="#CA8A04"
            />
          </View>

          <View className="flex-1">
            <Text className="text-base font-semibold text-gray-700 dark:text-white">
              Audience rewards
            </Text>

            <Text className="mt-1 text-xs text-gray-600 dark:text-white/40">
              Rewards generated from your community
            </Text>
          </View>
        </View>

        {!loading && rewards.length > 0 && (
          <View className="items-end">
            <Text className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-white/30">
              Total rewards
            </Text>

            <Text className="mt-1 text-sm font-semibold text-yellow-600 dark:text-[#FFD84D]">
              {formatCurrency(totalRewards, currency)}
            </Text>
          </View>
        )}
      </View>

      {/* Loading */}
      {loading && (
        <View className="gap-2 p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <RewardSkeleton key={index} />
          ))}
        </View>
      )}

      {/* Empty */}
      {!loading && rewards.length === 0 && (
        <View className="items-center justify-center px-5 py-10">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-yellow-50 dark:bg-[#FFD84D]/10">
            <Coins
              size={20}
              color="#CA8A04"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-gray-700 dark:text-white">
            No audience rewards yet
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-600 dark:text-white/40">
            Keep creating engaging content and building
            your Tribe audience. Your rewards will appear
            here.
          </Text>
        </View>
      )}

      {/* Rewards */}
      {!loading && rewards.length > 0 && (
        <View>
          {rewards.map((reward, index) => {
            const config =
              REWARD_CONFIG[reward.type] ??
              REWARD_CONFIG.coin;

            if (!REWARD_CONFIG[reward.type]) {
              console.warn(
                "Unknown audience reward type:",
                reward.type,
                reward
              );
            }

            const Icon = config.icon;

            return (
              <View
                key={reward.id}
                className={[
                  "flex-row items-center gap-3 px-4 py-3.5",
                  index !== rewards.length - 1
                    ? "border-b border-gray-200 dark:border-white/[0.05]"
                    : "",
                ].join(" ")}
              >
                {/* Icon */}
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
                  <Icon
                    size={16}
                    color="#CA8A04"
                  />
                </View>

                {/* Details */}
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text
                      numberOfLines={1}
                      className="flex-shrink text-sm font-medium text-gray-800 dark:text-white"
                    >
                      {reward.label || config.label}
                    </Text>

                    <View className="rounded-md bg-gray-100 dark:bg-white/[0.05] px-1.5 py-0.5">
                      <Text className="text-[10px] font-medium text-gray-500 dark:text-white/40">
                        {reward.count}
                      </Text>
                    </View>
                  </View>

                  {reward.description && (
                    <Text
                      numberOfLines={1}
                      className="mt-1 text-xs text-gray-500 dark:text-white/35"
                    >
                      {reward.description}
                    </Text>
                  )}
                </View>

                {/* Amount */}
                <View className="shrink-0 items-end">
                  <Text className="text-sm font-semibold text-yellow-600 dark:text-[#FFD84D]">
                    +
                    {formatCurrency(
                      reward.amount,
                      reward.currency ?? currency
                    )}
                  </Text>

                  {reward.createdAt && (
                    <Text className="mt-0.5 text-[10px] text-gray-400 dark:text-white/25">
                      {new Intl.DateTimeFormat("en-NG", {
                        day: "numeric",
                        month: "short",
                      }).format(new Date(reward.createdAt))}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Footer */}
      {!loading &&
        rewards.length > 0 &&
        onViewAll && (
          <View className="border-t border-gray-200 dark:border-white/[0.06] p-3">
            <Pressable
              onPress={onViewAll}
              className="w-full flex-row items-center justify-center gap-2 rounded-xl py-2.5 active:bg-yellow-50 dark:active:bg-[#FFD84D]/[0.06]"
            >
              <Text className="text-xs font-semibold text-yellow-600 dark:text-[#FFD84D]">
                View all rewards
              </Text>

              <Sparkles
                size={14}
                color="#CA8A04"
              />
            </Pressable>
          </View>
        )}
    </View>
  );
}