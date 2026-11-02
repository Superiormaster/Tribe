import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  Coins,
  Gift,
  Heart,
  Sparkles,
  Users,
} from "lucide-react-native";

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
    icon: React.ComponentType<any>;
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
    <View className="flex-row items-center gap-3 rounded-xl bg-white/[0.025] p-3">
      <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-24 rounded bg-white/[0.07]" />
        <View className="mt-2 h-2.5 w-16 rounded bg-white/[0.05]" />
      </View>

      <View className="h-3 w-16 rounded bg-white/[0.06]" />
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
      className={`w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121212] ${className}`}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFD84D]/10">
            <Users size={20} color="#FFD84D" />
          </View>

          <View className="flex-1">
            <Text className="text-base font-semibold text-white">
              Audience rewards
            </Text>

            <Text className="mt-1 text-xs text-white/40">
              Rewards generated from your community
            </Text>
          </View>
        </View>

        {!loading && rewards.length > 0 && (
          <View className="items-end">
            <Text className="text-[10px] uppercase tracking-wide text-white/30">
              Total rewards
            </Text>

            <Text className="mt-1 text-sm font-semibold text-[#FFD84D]">
              {formatCurrency(
                totalRewards,
                currency
              )}
            </Text>
          </View>
        )}
      </View>

      {/* Loading */}
      {loading && (
        <View className="gap-2 p-4">
          {Array.from({ length: 4 }).map(
            (_, index) => (
              <RewardSkeleton key={index} />
            )
          )}
        </View>
      )}

      {/* Empty */}
      {!loading && rewards.length === 0 && (
        <View className="items-center justify-center px-5 py-10">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
            <Coins size={20} color="#FFD84D" />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-white">
            No audience rewards yet
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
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
                className={`flex-row items-center gap-3 px-4 py-3.5 ${
                  index > 0
                    ? "border-t border-white/[0.05]"
                    : ""
                }`}
              >
                {/* Icon */}
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
                  <Icon
                    size={16}
                    color="#FFD84D"
                  />
                </View>

                {/* Details */}
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text
                      numberOfLines={1}
                      className="flex-shrink text-sm font-medium text-white"
                    >
                      {reward.label || config.label}
                    </Text>

                    <View className="rounded-md bg-white/[0.05] px-1.5 py-0.5">
                      <Text className="text-[10px] font-medium text-white/40">
                        {reward.count}
                      </Text>
                    </View>
                  </View>

                  {reward.description && (
                    <Text
                      numberOfLines={1}
                      className="mt-1 text-xs text-white/35"
                    >
                      {reward.description}
                    </Text>
                  )}
                </View>

                {/* Amount */}
                <View className="items-end">
                  <Text className="text-sm font-semibold text-[#FFD84D]">
                    +
                    {formatCurrency(
                      reward.amount,
                      reward.currency ?? currency
                    )}
                  </Text>

                  {reward.createdAt && (
                    <Text className="mt-0.5 text-[10px] text-white/25">
                      {new Intl.DateTimeFormat(
                        "en-NG",
                        {
                          day: "numeric",
                          month: "short",
                        }
                      ).format(
                        new Date(reward.createdAt)
                      )}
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
          <View className="border-t border-white/[0.06] p-3">
            <Pressable
              onPress={onViewAll}
              className="w-full flex-row items-center justify-center gap-2 rounded-xl py-2.5 active:bg-[#FFD84D]/[0.06]"
            >
              <Text className="text-xs font-semibold text-[#FFD84D]">
                View all rewards
              </Text>

              <Sparkles
                size={14}
                color="#FFD84D"
              />
            </Pressable>
          </View>
        )}
    </View>
  );
}