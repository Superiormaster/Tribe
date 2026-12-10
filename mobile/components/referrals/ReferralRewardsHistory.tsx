import {
  Coins,
  Clock3,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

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

function getStatusStyle(status: ReferralRewardStatus) {
  switch (status) {
    case "credited":
      return {
        icon: CheckCircle2,
        color: "#059669",
        className:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };

    case "reversed":
      return {
        icon: RotateCcw,
        color: "#DC2626",
        className:
          "bg-red-500/10 text-red-600 dark:text-red-400",
      };

    default:
      return {
        icon: Clock3,
        color: "#D97706",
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
    <View className="mt-8 pb-8">
      {/* Header */}
      <View className="mb-4">
        <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-500">
          TRBC activity
        </Text>

        <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
          Reward History
        </Text>

        <Text className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/40">
          Follow the status of your referral rewards.
        </Text>
      </View>

      {/* Rewards Container */}
      <View className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/[0.07] dark:bg-[#111111]">
        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 8,
            paddingBottom: 12,
          }}
        >
          {filters.map((filter) => {
            const selected = activeFilter === filter.value;

            return (
              <Pressable
                key={filter.value}
                onPress={() => onFilterChange(filter.value)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                className={`shrink-0 rounded-full px-3 py-2 ${
                  selected
                    ? "bg-indigo-600"
                    : "bg-gray-100 dark:bg-white/[0.06]"
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    selected
                      ? "text-white"
                      : "text-gray-600 dark:text-white/60"
                  }`}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Loading */}
        {loading ? (
          <View className="gap-3 py-5">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="flex-row items-center gap-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]"
              >
                <View className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/10" />

                <View className="flex-1 gap-2">
                  <View className="h-3 w-32 rounded bg-gray-200 dark:bg-white/10" />
                  <View className="h-2 w-24 rounded bg-gray-200 dark:bg-white/10" />
                </View>

                <ActivityIndicator size="small" color="#6366F1" />
              </View>
            ))}
          </View>
        ) : error ? (
          /* Error */
          <View className="items-center py-8">
            <Text className="text-center text-sm text-red-500">
              {error}
            </Text>

            {onRetry && (
              <Pressable
                onPress={onRetry}
                className="mt-3 flex-row items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2"
              >
                <RefreshCw size={14} color="#FFFFFF" />

                <Text className="text-xs font-medium text-white">
                  Try again
                </Text>
              </Pressable>
            )}
          </View>
        ) : rewards.length === 0 ? (
          /* Empty State */
          <View className="items-center px-4 py-10">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10">
              <Coins size={22} color="#6366F1" />
            </View>

            <Text className="mt-3 text-center text-sm font-semibold text-gray-900 dark:text-white">
              No reward transactions yet
            </Text>

            <Text className="mx-auto mt-1 text-center text-xs leading-5 text-gray-500 dark:text-white/40">
              Your referral reward transactions will appear here when records are created.
            </Text>
          </View>
        ) : (
          /* Reward List */
          <View>
            {rewards.map((reward, index) => {
              const statusStyle = getStatusStyle(
                reward.status
              );

              const StatusIcon = statusStyle.icon;
              const amount = Number(reward.amount);

              return (
                <View
                  key={reward.id}
                  className={`flex-row items-center gap-3 py-4 ${
                    index === 0
                      ? "border-t-0"
                      : "border-t border-gray-100 dark:border-white/[0.06]"
                  }`}
                >
                  {/* Reward Icon */}
                  <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
                    <Coins size={18} color="#6366F1" />
                  </View>

                  {/* Transaction Details */}
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Referral reward
                    </Text>

                    <Text
                      numberOfLines={1}
                      className="mt-1 text-[11px] text-gray-500 dark:text-white/40"
                    >
                      @{reward.referred_username}
                    </Text>

                    <Text className="mt-1 text-[10px] text-gray-400 dark:text-white/25">
                      {formatDate(
                        reward.credited_at ?? reward.created_at
                      )}
                    </Text>
                  </View>

                  {/* Amount and Status */}
                  <View className="shrink-0 items-end">
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                      {Number.isFinite(amount)
                        ? amount.toLocaleString(undefined, {
                            maximumFractionDigits: 4,
                          })
                        : "—"}{" "}
                      <Text className="text-[10px] font-medium text-indigo-500">
                        {reward.reward_currency}
                      </Text>
                    </Text>

                    <View
                      className={`mt-1 flex-row items-center gap-1 rounded-full px-2 py-1 ${statusStyle.className}`}
                    >
                      <StatusIcon
                        size={11}
                        color={statusStyle.color}
                      />

                      <Text className="text-[10px] font-medium capitalize text-current">
                        {reward.status}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}