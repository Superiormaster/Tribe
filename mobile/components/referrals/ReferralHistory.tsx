import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Users,
  Clock3,
  CheckCircle2,
  Gift,
  XCircle,
  RefreshCw,
} from "lucide-react-native";

export type ReferralStatus =
  | "pending"
  | "qualified"
  | "rewarded"
  | "rejected";

export interface ReferralRecord {
  id: number;
  referred_username: string;
  referral_code_value?: string;
  status: ReferralStatus;
  registered_at: string | null;
  qualified_at: string | null;
  rewarded_at: string | null;
  fraud_flagged: boolean;
  created_at: string;
}

interface ReferralHistoryProps {
  referrals: ReferralRecord[];
  loading?: boolean;
  error?: string | null;
  activeFilter: "all" | ReferralStatus;
  onFilterChange: (
    filter: "all" | ReferralStatus
  ) => void;
  onRetry?: () => void;
}

const filters: {
  label: string;
  value: "all" | ReferralStatus;
}[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Qualified", value: "qualified" },
  { label: "Rewarded", value: "rewarded" },
  { label: "Rejected", value: "rejected" },
];

function getStatusStyle(status: ReferralStatus) {
  switch (status) {
    case "qualified":
      return {
        icon: CheckCircle2,
        className:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };

    case "rewarded":
      return {
        icon: Gift,
        className:
          "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
      };

    case "rejected":
      return {
        icon: XCircle,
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

export default function ReferralHistory({
  referrals,
  loading = false,
  error = null,
  activeFilter,
  onFilterChange,
  onRetry,
}: ReferralHistoryProps) {
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSearch("");
  }, [activeFilter]);

  const normalizedSearch = search
    .trim()
    .replace(/^@/, "")
    .toLowerCase();

  const visibleReferrals = referrals.filter((referral) =>
    referral.referred_username
      .toLowerCase()
      .includes(normalizedSearch)
  );

  return (
    <View className="mt-8">
      {/* Header */}
      <View className="mb-4 flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[10px] font-semibold uppercase tracking-widest text-indigo-500">
            Your network
          </Text>

          <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
            Your Referrals
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
            Track the people you invited to Tribe.
          </Text>
        </View>

        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
          <Users size={19} color="#6366F1" />
        </View>
      </View>

      {/* Referral Container */}
      <View className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/[0.07] dark:bg-[#111111]">
        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 8,
            paddingBottom: 8,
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

        {/* Search */}
        <View className="mt-2">
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search username..."
            placeholderTextColor="#9CA3AF"
            accessibilityLabel="Search referrals by username"
            autoCapitalize="none"
            autoCorrect={false}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white"
          />
        </View>

        {/* Loading */}
        {loading ? (
          <View className="gap-3 py-5">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="flex-row items-center gap-3 rounded-xl bg-gray-100 p-4 dark:bg-white/[0.04]"
              >
                <View className="h-10 w-10 rounded-full bg-gray-200 dark:bg-white/10" />

                <View className="flex-1 gap-2">
                  <View className="h-3 w-28 rounded bg-gray-200 dark:bg-white/10" />
                  <View className="h-2 w-20 rounded bg-gray-200 dark:bg-white/10" />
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
        ) : visibleReferrals.length === 0 ? (
          /* Empty State */
          <View className="items-center px-4 py-10">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10">
              <Users size={22} color="#6366F1" />
            </View>

            <Text className="mt-3 text-center text-sm font-semibold text-gray-900 dark:text-white">
              {search
                ? "No matching referrals"
                : activeFilter === "all"
                  ? "Your Tribe is waiting"
                  : `No ${activeFilter} referrals`}
            </Text>

            <Text className="mx-auto mt-1 text-center text-xs leading-5 text-gray-500 dark:text-white/40">
              {search
                ? "Try searching for a different username."
                : "Your invited users will appear here as their referrals are recorded."}
            </Text>
          </View>
        ) : (
          /* Referral List */
          <View className="mt-3">
            {visibleReferrals.map((referral, index) => {
              const statusStyle = getStatusStyle(
                referral.status
              );

              const StatusIcon = statusStyle.icon;

              return (
                <View
                  key={referral.id}
                  className={`flex-row items-center gap-3 py-4 ${
                    index === 0
                      ? "border-t-0"
                      : "border-t border-gray-100 dark:border-white/[0.06]"
                  }`}
                >
                  {/* Username Avatar */}
                  <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10">
                    <Text className="text-sm font-semibold text-indigo-500">
                      {referral.referred_username
                        .charAt(0)
                        .toUpperCase()}
                    </Text>
                  </View>

                  {/* Referral Details */}
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-gray-900 dark:text-white"
                    >
                      @{referral.referred_username}
                    </Text>

                    <Text className="mt-1 text-[11px] text-gray-500 dark:text-white/40">
                      Joined referral list ·{" "}
                      {formatDate(
                        referral.registered_at ??
                          referral.created_at
                      )}
                    </Text>

                    {referral.fraud_flagged && (
                      <Text className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                        Under review
                      </Text>
                    )}
                  </View>

                  {/* Status */}
                  <View
                    className={`shrink-0 flex-row items-center gap-1.5 rounded-full px-2.5 py-1.5 ${statusStyle.className}`}
                  >
                    <StatusIcon
                      size={12}
                      color={
                        referral.status === "qualified"
                          ? "#059669"
                          : referral.status === "rewarded"
                            ? "#6366F1"
                            : referral.status === "rejected"
                              ? "#DC2626"
                              : "#D97706"
                      }
                    />

                    <Text className="text-[10px] font-medium capitalize text-current">
                      {referral.status}
                    </Text>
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