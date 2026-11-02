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
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type { MonetizationCurrency } from "@/utils/monetization/types/monetization";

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
    return (
      <View
        className={[
          "relative overflow-hidden rounded-2xl",
          "border border-white/[0.08]",
          "bg-[#121212]",
          "p-5",
          className,
        ].join(" ")}
      >
        <View className="opacity-70">
          <View className="flex-row items-center justify-between">
            <View className="h-3 w-24 rounded bg-white/[0.07]" />

            <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06]">
              <ActivityIndicator size="small" color="#FFD84D" />
            </View>
          </View>

          <View className="mt-5 h-9 w-44 rounded bg-white/[0.07]" />

          <View className="mt-6 flex-row gap-3">
            <View className="h-16 flex-1 rounded-xl bg-white/[0.05]" />
            <View className="h-16 flex-1 rounded-xl bg-white/[0.05]" />
          </View>

          <View className="mt-5 h-11 rounded-xl bg-white/[0.06]" />
        </View>
      </View>
    );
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

  const canWithdraw =
    availableBalance > 0 && !!onWithdraw;

  return (
    <View
      className={[
        "relative overflow-hidden rounded-2xl",
        "border border-[#FFD84D]/15",
        "bg-[#121212]",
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
              <Wallet size={20} color="#FFD84D" />
            </View>

            <View>
              <Text className="text-xs font-medium uppercase tracking-wide text-white/35">
                Tribe wallet
              </Text>

              <Text className="mt-1 text-sm font-medium text-white">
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
            className="h-9 w-9 items-center justify-center rounded-xl active:bg-white/[0.05]"
          >
            {visible ? (
              <EyeOff size={16} color="rgba(255,255,255,0.35)" />
            ) : (
              <Eye size={16} color="rgba(255,255,255,0.35)" />
            )}
          </Pressable>
        </View>

        {/* Main balance */}
        <View className="mt-6">
          <View className="flex-row items-center gap-2">
            <Text className="text-xs text-white/35">
              Available balance
            </Text>

            <LockKeyhole
              size={12}
              color="rgba(255,255,255,0.20)"
            />
          </View>

          <Text className="mt-1.5 text-3xl font-bold tracking-tight text-white">
            {visible ? formattedAvailable : "••••••"}
          </Text>
        </View>

        {/* Secondary balances */}
        <View className="mt-6 flex-row gap-3">
          {/* Pending */}
          <View className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <View className="flex-row items-center gap-2">
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-amber-400/10">
                <History size={14} color="#FBBF24" />
              </View>

              <Text className="text-[10px] font-medium uppercase tracking-wide text-white/30">
                Pending
              </Text>
            </View>

            <Text
              numberOfLines={1}
              className="mt-3 text-sm font-semibold text-white/80"
            >
              {visible ? formattedPending : "••••••"}
            </Text>
          </View>

          {/* Total earned */}
          <View className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <View className="flex-row items-center gap-2">
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/10">
                <ArrowUpRight
                  size={14}
                  color="#34D399"
                />
              </View>

              <Text className="text-[10px] font-medium uppercase tracking-wide text-white/30">
                Total earned
              </Text>
            </View>

            <Text
              numberOfLines={1}
              className="mt-3 text-sm font-semibold text-white/80"
            >
              {visible ? formattedTotal : "••••••"}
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
              accessibilityRole="button"
              accessibilityLabel="Withdraw"
              className={[
                "h-11 flex-row items-center justify-center gap-2 rounded-xl",
                canWithdraw
                  ? "bg-[#FFD84D] active:bg-[#FFE066]"
                  : "bg-white/[0.06] opacity-50",
              ].join(" ")}
            >
              <ArrowDownToLine
                size={16}
                color={canWithdraw ? "#000000" : "rgba(255,255,255,0.25)"}
              />

              <Text
                className={[
                  "text-xs font-semibold",
                  canWithdraw
                    ? "text-black"
                    : "text-white/25",
                ].join(" ")}
              >
                Withdraw
              </Text>
            </Pressable>

            {/* Transactions */}
            <Pressable
              onPress={onViewTransactions}
              disabled={!onViewTransactions}
              accessibilityRole="button"
              accessibilityLabel="Transactions"
              className={[
                "h-11 flex-row items-center justify-center gap-2 rounded-xl",
                "border border-white/[0.08]",
                "bg-white/[0.025]",
                onViewTransactions
                  ? "active:border-[#FFD84D]/25 active:bg-white/[0.04]"
                  : "opacity-40",
              ].join(" ")}
            >
              <History
                size={16}
                color={
                  onViewTransactions
                    ? "rgba(255,255,255,0.65)"
                    : "rgba(255,255,255,0.25)"
                }
              />

              <Text
                className={[
                  "text-xs font-semibold",
                  onViewTransactions
                    ? "text-white/65"
                    : "text-white/25",
                ].join(" ")}
              >
                Transactions
              </Text>
            </Pressable>
          </View>
        )}

        {/* Optional add funds */}
        {onAddFunds && (
          <Pressable
            onPress={onAddFunds}
            accessibilityRole="button"
            accessibilityLabel="Add funds"
            className="mt-3 flex-row items-center justify-center gap-1.5 rounded-xl py-2 active:bg-white/[0.03]"
          >
            <Plus
              size={14}
              color="rgba(255,255,255,0.30)"
            />

            <Text className="text-[11px] font-semibold text-white/30">
              Add funds
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}