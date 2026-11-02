import {
  ArrowDown,
  ArrowUp,
  CircleDollarSign,
  Clock3,
  Wallet,
} from "lucide-react-native";
import { Text, View } from "react-native";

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
  icon: React.ReactNode;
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

  const positive =
    hasGrowth && growth > 0;

  const negative =
    hasGrowth && growth < 0;

  return (
    <View
      className={[
        "relative overflow-hidden rounded-2xl",
        "border border-white/[0.08]",
        highlight
          ? "bg-[#FFD84D]/[0.08]"
          : "bg-[#121212]",
        "p-4",
      ].join(" ")}
    >
      {highlight && (
        <View className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#FFD84D]/10" />
      )}

      <View className="relative">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-xs font-medium text-white/40">
              {label}
            </Text>

            <Text className="mt-2 text-xl font-bold tracking-tight text-white">
              {value}
            </Text>
          </View>

          <View
            className={[
              "h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              highlight
                ? "bg-[#FFD84D]/15"
                : "bg-white/[0.05]",
            ].join(" ")}
          >
            {icon}
          </View>
        </View>

        <View className="mt-4 min-h-5 flex-row items-center gap-2">
          {hasGrowth && (
            <View
              className={[
                "flex-row items-center gap-1 rounded-md px-1.5 py-1",
                positive
                  ? "bg-emerald-400/10"
                  : negative
                    ? "bg-red-400/10"
                    : "bg-white/[0.06]",
              ].join(" ")}
            >
              {positive ? (
                <ArrowUp
                  size={12}
                  color="#34d399"
                />
              ) : negative ? (
                <ArrowDown
                  size={12}
                  color="#f87171"
                />
              ) : null}

              <Text
                className={[
                  "text-[11px] font-semibold",
                  positive
                    ? "text-emerald-400"
                    : negative
                      ? "text-red-400"
                      : "text-white/40",
                ].join(" ")}
              >
                {Math.abs(growth).toFixed(1)}%
              </Text>
            </View>
          )}

          {description && (
            <Text
              numberOfLines={1}
              className="flex-1 text-xs text-white/30"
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
    <View className="rounded-2xl border border-white/[0.08] bg-[#121212] p-4">
      <View>
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <View className="h-3 w-24 rounded bg-white/[0.07]" />
            <View className="mt-3 h-7 w-32 rounded bg-white/[0.07]" />
          </View>

          <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />
        </View>

        <View className="mt-5 h-3 w-28 rounded bg-white/[0.05]" />
      </View>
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
        {Array.from({ length: 4 }).map(
          (_, index) => (
            <View
              key={index}
              className="w-[48%]"
            >
              <StatSkeleton />
            </View>
          )
        )}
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
      <View className="w-[48%]">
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
              color="#FFD84D"
            />
          }
          highlight
        />
      </View>

      <View className="w-[48%]">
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
              color="#FFD84D"
            />
          }
        />
      </View>

      <View className="w-[48%]">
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
              color="#FFD84D"
            />
          }
        />
      </View>

      <View className="w-[48%]">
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
              color="#FFD84D"
            />
          }
        />
      </View>
    </View>
  );
}