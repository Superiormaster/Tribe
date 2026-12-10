import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  ArrowLeft,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { useTribeCoins } from "@/hooks/coins/useTribeCoins";
import TribeCoinHistory from "@/components/coins/TribeCoinHistory";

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

export default function TribeCoinRewardsPage() {
  const { back } = useNavigation();

  const {
    balance,
    rewards,
    loading,
    refresh,
    transactionsPage,
    transactionsCount,
    transactionsPageSize,
    transactionsTotalPages,
    transactionsHasNext,
    transactionsHasPrevious,
    setTransactionsPage,
  } = useTribeCoins();

  const totalRewarded = useMemo(() => {
    return rewards.reduce((total, reward) => {
      return total + Number(reward.amount || 0);
    }, 0);
  }, [rewards]);

  const rewardCount = rewards.length;
  const latestReward = rewards[0];

  return (
    <ScrollView
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto pb-10 w-full max-w-5xl">
        {/* Header */}
        <View className="mb-6">
          <Pressable
            onPress={back}
            className="mb-4 gap-2 flex-row self-start"
            hitSlop={8}
          >
            <ArrowLeft
              size={17}
              color="#9ca3af"
            />
            <Text className="text-xs font-medium text-gray-700 dark:text-white/45">
              Back
            </Text>
          </Pressable>

          <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-400">
            Tribe Economy
          </Text>

          <Text className="mt-1 text-xl font-semibold text-gray-700 dark:text-white">
            TRBC Rewards
          </Text>

          <Text className="mt-2 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
            See the TRBC you have earned through eligible activity across Tribe.
          </Text>
        </View>

        {/* Summary */}
        <View className="gap-3">
          <SummaryCard
            title="Current earned balance"
            value={
              loading
                ? "—"
                : `${formatCoins(balance?.reward_balance ?? "0")} TRBC`
            }
            description="Earned TRBC currently held"
          />

          <SummaryCard
            title="Reward activity"
            value={loading ? "—" : String(rewardCount)}
            description="Recorded reward transactions"
          />

          <SummaryCard
            title="Loaded rewards"
            value={
              loading
                ? "—"
                : `${formatCoins(totalRewarded)} TRBC`
            }
            description="From the reward history currently loaded"
            highlighted
          />
        </View>

        {/* Latest reward */}
        {latestReward && !loading && (
          <View className="mt-5 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.06] p-5">
            <View className="gap-3">
              <View>
                <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-indigo-500 dark:text-indigo-300">
                  Latest reward
                </Text>

                <Text className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {latestReward.description ||
                    latestReward.source_display ||
                    "Tribe reward"}
                </Text>

                <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/30">
                  {formatDate(latestReward.created_at)}
                </Text>
              </View>

              <Text className="text-xl font-semibold text-indigo-500 dark:text-indigo-300">
                +{formatCoins(latestReward.amount)} TRBC
              </Text>
            </View>
          </View>
        )}

        {/* Reward history */}
        <View className="mt-5">
          <View className="mb-3 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                Reward history
              </Text>

              <Text className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
                Your recorded TRBC reward transactions.
              </Text>
            </View>

            <Pressable
              onPress={refresh}
              disabled={loading}
              className={`rounded-xl border border-gray-300 px-3 py-2 dark:border-white/[0.07] ${
                loading ? "opacity-40" : "active:bg-white/[0.04]"
              }`}
            >
              <Text className="text-[11px] font-medium text-gray-700 dark:text-white/55">
                {loading ? "Refreshing..." : "Refresh"}
              </Text>
            </Pressable>
          </View>

          <TribeCoinHistory
            transactions={rewards}
            loading={loading}
            onRefresh={refresh}
            onBack={back}
            currentPage={transactionsPage}
            totalPages={transactionsTotalPages}
            totalTransactions={rewards.length}
            pageSize={transactionsPageSize}
            hasNextPage={false}
            hasPreviousPage={false}
            onPageChange={() => {}}
          />
        </View>

        {/* Information */}
        <View className="mt-5 rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.02]">
          <Text className="text-sm font-semibold text-gray-700 dark:text-white">
            About TRBC rewards
          </Text>

          <Text className="mt-2 text-xs leading-5 text-gray-600 dark:text-white/35">
            TRBC rewards are distributed through Tribe's reward system based
            on eligible contribution and activity. There is no guaranteed
            number of coins for a particular action.
          </Text>

          <Text className="mt-3 text-xs leading-5 text-gray-600 dark:text-white/35">
            Reward Coins and Purchased Coins are separate. Purchased Coins
            are intended for spending and are not withdrawable.
          </Text>

          <Text className="mt-3 text-[10px] leading-5 text-gray-500 dark:text-white/20">
            Reward eligibility, distribution, withdrawal requirements and
            fraud controls may apply.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================
   SUMMARY CARD
============================================================ */

function SummaryCard({
  title,
  value,
  description,
  highlighted = false,
}: {
  title: string;
  value: string;
  description: string;
  highlighted?: boolean;
}) {
  return (
    <View className="rounded-2xl border border-gray-300 bg-white p-5 dark:border-white/[0.06] dark:bg-white/[0.025]">
      <Text className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-700 dark:text-white/35">
        {title}
      </Text>

      <Text
        className={`mt-3 text-2xl font-semibold ${
          highlighted
            ? "text-indigo-500 dark:text-indigo-300"
            : "text-gray-600 dark:text-white"
        }`}
      >
        {value}
      </Text>

      <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/25">
        {description}
      </Text>
    </View>
  );
}