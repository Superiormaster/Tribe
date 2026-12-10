import { useState } from "react";

import {
  ArrowDownToLine,
  ArrowUpRight,
  Eye,
  EyeOff,
  History,
  LockKeyhole,
  Plus,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  MonetizationCurrency,
} from "@/utils/monetization/types/monetization";

interface WalletCardProps {
  availableBalance: number;
  pendingBalance?: number;
  totalEarnings?: number;
  currency?: MonetizationCurrency;

  loading?: boolean;

  onWithdraw?: () => void;
  onViewTransactions?: () => void;
  onAddFunds?: () => void;

  showActions?: boolean;
  className?: string;
}

function WalletSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <View
      className={[
        "relative overflow-hidden rounded-2xl",
        "border border-gray-200 bg-white p-5",
        "dark:border-white/[0.08] dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      <View className="flex-row items-center justify-between">
        <View className="h-3 w-24 rounded bg-gray-200 dark:bg-white/[0.07]" />

        <View className="h-9 w-9 rounded-xl bg-gray-200 dark:bg-white/[0.06]" />
      </View>

      <View className="mt-5 h-9 w-44 rounded bg-gray-200 dark:bg-white/[0.07]" />

      <View className="mt-6 flex-row gap-3">
        <View className="h-16 flex-1 rounded-xl bg-gray-100 dark:bg-white/[0.05]" />
        <View className="h-16 flex-1 rounded-xl bg-gray-100 dark:bg-white/[0.05]" />
      </View>

      <View className="mt-5 h-11 rounded-xl bg-gray-100 dark:bg-white/[0.06]" />
    </View>
  );
}

export default function WalletCard({
  availableBalance,
  pendingBalance = 0,
  totalEarnings = 0,
  currency = "NGN",
  loading = false,
  onWithdraw,
  onViewTransactions,
  onAddFunds,
  showActions = true,
  className = "",
}: WalletCardProps) {
  const [visible, setVisible] = useState(true);

  if (loading) {
    return <WalletSkeleton className={className} />;
  }

  const formattedAvailable = formatCurrency(
    availableBalance,
    currency
  );

  const formattedPending = formatCurrency(
    pendingBalance,
    currency
  );

  const formattedTotal = formatCurrency(
    totalEarnings,
    currency
  );

  const hiddenBalance = "••••••";

  const canWithdraw =
    !!onWithdraw && availableBalance > 0;

  return (
    <View
      className={[
        "relative overflow-hidden rounded-2xl",
        "border border-[#FFD84D]/25",
        "bg-gray-100 dark:border-[#FFD84D]/15",
        "dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Tribe glow */}
      <View
        pointerEvents="none"
        className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#FFD84D]/10"
      />

      <View
        pointerEvents="none"
        className="absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-[#FFD84D]/[0.04]"
      />

      <View className="relative p-5">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <Wallet
                size={20}
                color="#FFD84D"
              />
            </View>

            <View>
              <Text className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-white/35">
                Tribe wallet
              </Text>

              <Text className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                Creator earnings
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setVisible((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={
              visible
                ? "Hide wallet balance"
                : "Show wallet balance"
            }
            className="h-9 w-9 items-center justify-center rounded-xl"
          >
            {visible ? (
              <EyeOff
                size={16}
                color="#9CA3AF"
              />
            ) : (
              <Eye
                size={16}
                color="#9CA3AF"
              />
            )}
          </Pressable>
        </View>

        {/* Main balance */}
        <View className="mt-6">
          <View className="flex-row items-center gap-2">
            <Text className="text-xs text-gray-500 dark:text-white/35">
              Available balance
            </Text>

            <LockKeyhole
              size={12}
              color="#9CA3AF"
            />
          </View>

          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            className="mt-1.5 text-3xl font-bold tracking-tight text-gray-900 dark:text-white"
          >
            {visible ? formattedAvailable : hiddenBalance}
          </Text>
        </View>

        {/* Secondary balances */}
        <View className="mt-6 flex-row gap-3">
          {/* Pending */}
          <View className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
            <View className="flex-row items-center gap-2">
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-amber-400/10">
                <History
                  size={14}
                  color="#F59E0B"
                />
              </View>

              <Text className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-white/30">
                Pending
              </Text>
            </View>

            <Text
              numberOfLines={1}
              className="mt-3 text-sm font-semibold text-gray-800 dark:text-white/80"
            >
              {visible ? formattedPending : hiddenBalance}
            </Text>
          </View>

          {/* Total earned */}
          <View className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
            <View className="flex-row items-center gap-2">
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/10">
                <ArrowUpRight
                  size={14}
                  color="#10B981"
                />
              </View>

              <Text className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-white/30">
                Total earned
              </Text>
            </View>

            <Text
              numberOfLines={1}
              className="mt-3 text-sm font-semibold text-gray-800 dark:text-white/80"
            >
              {visible ? formattedTotal : hiddenBalance}
            </Text>
          </View>
        </View>

        {/* Actions */}
        {showActions && (
          <View className="mt-5 gap-2">
            {/* Withdraw */}
            <Pressable
              onPress={onWithdraw}
              disabled={!canWithdraw}
              className={[
                "h-11 flex-row items-center justify-center gap-2 rounded-xl",
                canWithdraw
                  ? "bg-[#FFD84D]"
                  : "bg-gray-200 dark:bg-white/[0.06]",
              ].join(" ")}
            >
              <ArrowDownToLine
                size={16}
                color={canWithdraw ? "#000000" : "#9CA3AF"}
              />

              <Text
                className={[
                  "text-xs font-semibold",
                  canWithdraw
                    ? "text-black"
                    : "text-gray-400 dark:text-white/25",
                ].join(" ")}
              >
                Withdraw
              </Text>
            </Pressable>

            {/* Transactions */}
            <Pressable
              onPress={onViewTransactions}
              disabled={!onViewTransactions}
              className={[
                "h-11 flex-row items-center justify-center gap-2 rounded-xl",
                "border border-gray-200 bg-white/70",
                "dark:border-white/[0.08] dark:bg-white/[0.025]",
                onViewTransactions ? "" : "opacity-40",
              ].join(" ")}
            >
              <History
                size={16}
                color="#9CA3AF"
              />

              <Text className="text-xs font-semibold text-gray-600 dark:text-white/65">
                Transactions
              </Text>
            </Pressable>
          </View>
        )}

        {/* Optional add funds */}
        {onAddFunds && (
          <Pressable
            onPress={onAddFunds}
            className="mt-3 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
          >
            <Plus
              size={14}
              color="#9CA3AF"
            />

            <Text className="text-[11px] font-semibold text-gray-500 dark:text-white/30">
              Add funds
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}