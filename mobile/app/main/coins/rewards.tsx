import React, { useCallback, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import TribeCoinHistory from "@/components/coins/TribeCoinHistory";
import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

function formatCoins(value: string | number) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function TribeCoinRewardsScreen() {
  const router = useRouter();

  const {
    balance,
    rewards,
    loading,
    refresh,
  } = useTribeCoins();

  const [refreshing, setRefreshing] = useState(false);

  const totalRewarded = useMemo(() => {
    return rewards.reduce((total, reward) => {
      return total + Number(reward.amount || 0);
    }, 0);
  }, [rewards]);

  const rewardCount = rewards.length;
  const latestReward = rewards[0];

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);

    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return (
    <View className="flex-1 bg-[#090909]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#818CF8"
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        <View className="w-full">
          {/* Header */}
          <View className="mb-6">
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.7}
              className="mb-4"
            >
              <Text className="text-xs font-medium text-white/45">
                ← Back
              </Text>
            </TouchableOpacity>

            <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-400">
              Tribe Economy
            </Text>

            <Text className="mt-1 text-xl font-semibold text-white">
              TRBC Rewards
            </Text>

            <Text className="mt-2 text-xs leading-5 text-white/35">
              See the TRBC you have earned through eligible activity across
              Tribe.
            </Text>
          </View>

          {/* Summary */}
          <View className="gap-3">
            <View className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-5">
              <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-white/35">
                Current earned balance
              </Text>

              <Text className="mt-3 text-2xl font-semibold text-white">
                {loading
                  ? "—"
                  : `${formatCoins(balance?.reward_balance ?? "0")} TRBC`}
              </Text>

              <Text className="mt-1 text-[11px] text-white/25">
                Earned TRBC currently held
              </Text>
            </View>

            <View className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-5">
              <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-white/35">
                Reward activity
              </Text>

              <Text className="mt-3 text-2xl font-semibold text-white">
                {loading ? "—" : rewardCount}
              </Text>

              <Text className="mt-1 text-[11px] text-white/25">
                Recorded reward transactions
              </Text>
            </View>

            <View className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-5">
              <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-white/35">
                Loaded rewards
              </Text>

              <Text className="mt-3 text-2xl font-semibold text-indigo-300">
                {loading ? "—" : `${formatCoins(totalRewarded)} TRBC`}
              </Text>

              <Text className="mt-1 text-[11px] text-white/25">
                From the reward history currently loaded
              </Text>
            </View>
          </View>

          {/* Latest reward */}
          {latestReward && !loading && (
            <View className="mt-5 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.06] p-5">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-indigo-300">
                    Latest reward
                  </Text>

                  <Text className="mt-1 text-sm font-semibold text-white">
                    {latestReward.description ||
                      latestReward.source_display ||
                      "Tribe reward"}
                  </Text>

                  <Text className="mt-1 text-[11px] text-white/30">
                    {formatDate(latestReward.created_at)}
                  </Text>
                </View>

                <Text className="text-xl font-semibold text-indigo-300">
                  +{formatCoins(latestReward.amount)} TRBC
                </Text>
              </View>
            </View>
          )}

          {/* Reward history */}
          <View className="mt-5">
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-sm font-semibold text-white">
                  Reward history
                </Text>

                <Text className="mt-1 text-[11px] text-white/30">
                  Your recorded TRBC reward transactions.
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleRefresh}
                disabled={loading || refreshing}
                activeOpacity={0.7}
                className="rounded-xl border border-white/[0.07] px-3 py-2"
              >
                <Text className="text-[11px] font-medium text-white/55">
                  {loading || refreshing ? "Refreshing..." : "Refresh"}
                </Text>
              </TouchableOpacity>
            </View>

            <TribeCoinHistory
              transactions={rewards}
              loading={loading}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onBack={() => router.back()}
            />
          </View>

          {/* Information */}
          <View className="mt-5 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5">
            <Text className="text-sm font-semibold text-white">
              About TRBC rewards
            </Text>

            <Text className="mt-2 text-xs leading-5 text-white/35">
              TRBC rewards are distributed through Tribe's reward system based
              on eligible contribution and activity. There is no guaranteed
              number of coins for a particular action.
            </Text>

            <Text className="mt-3 text-xs leading-5 text-white/35">
              Reward Coins and Purchased Coins are separate. Purchased Coins
              are intended for spending and are not withdrawable.
            </Text>

            <Text className="mt-3 text-[10px] leading-5 text-white/20">
              Reward eligibility, distribution, withdrawal requirements and
              fraud controls may apply.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}