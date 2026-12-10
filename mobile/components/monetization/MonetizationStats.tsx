import type { ReactNode } from "react";

import {
  ArrowDown,
  ArrowUp,
  CircleDollarSign,
  Clock3,
  Wallet,
} from "lucide-react-native";

import {
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  MonetizationDashboard,
} from "@/utils/monetization/types/monetization";

interface MonetizationStatsProps {
  dashboard: MonetizationDashboard | null;
  loading?: boolean;
  className?: string;
}

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
  growth?: number;
  icon: ReactNode;
  highlight?: boolean;
}

function StatCard({
  label,
  value,
  description,
  growth,
  icon,
  highlight = false,
}: StatCardProps) {
  const hasGrowth =
    growth !== undefined &&
    Number.isFinite(growth);

  const positive = hasGrowth && growth > 0;
  const negative = hasGrowth && growth < 0;

  const growthColor = positive
    ? "#059669"
    : negative
      ? "#DC2626"
      : "#6B7280";

  const growthBackground = positive
    ? "rgba(16, 185, 129, 0.10)"
    : negative
      ? "rgba(239, 68, 68, 0.10)"
      : "rgba(156, 163, 175, 0.12)";

  return (
    <View
      className={[
        "relative overflow-hidden rounded-2xl border p-4",
        "border-gray-200 dark:border-white/[0.08]",
        highlight
          ? "bg-yellow-50 dark:bg-[#FFD84D]/[0.08]"
          : "bg-white dark:bg-[#121212]",
      ].join(" ")}
    >
      {highlight && (
        <View className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-yellow-400/10 dark:bg-[#FFD84D]/10" />
      )}

      <View className="relative">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-xs font-medium text-gray-500 dark:text-white/40">
              {label}
            </Text>

            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              className="mt-2 text-xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              {value}
            </Text>
          </View>

          <View
            className={[
              "h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              highlight
                ? "bg-yellow-100 dark:bg-[#FFD84D]/15"
                : "bg-gray-100 dark:bg-white/[0.05]",
            ].join(" ")}
          >
            {icon}
          </View>
        </View>

        <View className="mt-4 min-h-5 flex-row flex-wrap items-center gap-2">
          {hasGrowth && (
            <View
              className="flex-row items-center gap-1 rounded-md px-1.5 py-1"
              style={{
                backgroundColor: growthBackground,
              }}
            >
              {positive ? (
                <ArrowUp
                  size={12}
                  color={growthColor}
                />
              ) : negative ? (
                <ArrowDown
                  size={12}
                  color={growthColor}
                />
              ) : null}

              <Text
                className="text-[11px] font-semibold"
                style={{ color: growthColor }}
              >
                {Math.abs(growth).toFixed(1)}%
              </Text>
            </View>
          )}

          {description && (
            <Text
              numberOfLines={1}
              className="flex-1 text-xs text-gray-500 dark:text-white/30"
            >
              {description}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

function StatSkeleton() {
  return (
    <View className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#121212]">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <View className="h-3 w-24 rounded bg-gray-200 dark:bg-white/[0.07]" />

          <View className="mt-3 h-7 w-32 rounded bg-gray-200 dark:bg-white/[0.07]" />
        </View>

        <View className="h-10 w-10 rounded-xl bg-gray-100 dark:bg-white/[0.06]" />
      </View>

      <View className="mt-5 h-3 w-28 rounded bg-gray-100 dark:bg-white/[0.05]" />
    </View>
  );
}

export default function MonetizationStats({
  dashboard,
  loading = false,
  className = "",
}: MonetizationStatsProps) {
  if (loading) {
    return (
      <View
        className={[
          "flex-row flex-wrap gap-3",
          className,
        ].join(" ")}
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={index}
            className="w-[48%] flex-grow"
          >
            <StatSkeleton />
          </View>
        ))}
      </View>
    );
  }

  if (!dashboard) {
    return null;
  }

  return (
    <View
      className={[
        "flex-row flex-wrap gap-3",
        className,
      ].join(" ")}
    >
      <View className="w-[48%] flex-grow">
        <StatCard
          label="Total earnings"
          value={formatCurrency(
            dashboard.totalEarnings,
            dashboard.currency
          )}
          description="All-time monetization"
          icon={
            <CircleDollarSign
              size={20}
              color="#CA8A04"
            />
          }
          highlight
        />
      </View>

      <View className="w-[48%] flex-grow">
        <StatCard
          label="Available balance"
          value={formatCurrency(
            dashboard.availableBalance,
            dashboard.currency
          )}
          description="Available to withdraw"
          icon={
            <Wallet
              size={20}
              color="#CA8A04"
            />
          }
        />
      </View>

      <View className="w-[48%] flex-grow">
        <StatCard
          label="Pending balance"
          value={formatCurrency(
            dashboard.pendingBalance,
            dashboard.currency
          )}
          description="Currently processing"
          icon={
            <Clock3
              size={20}
              color="#CA8A04"
            />
          }
        />
      </View>

      <View className="w-[48%] flex-grow">
        <StatCard
          label="Lifetime earnings"
          value={formatCurrency(
            dashboard.lifetimeEarnings,
            dashboard.currency
          )}
          description="Since joining Tribe"
          icon={
            <CircleDollarSign
              size={20}
              color="#CA8A04"
            />
          }
        />
      </View>
    </View>
  );
}