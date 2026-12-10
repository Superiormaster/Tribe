import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  History,
  ShoppingBag,
  Gift,
  RefreshCw,
  Undo2,
  Wallet,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

import type { TribeCoinTransaction } from "@/utils/monetization/types/monetization";

interface TribeCoinRecentTransactionsProps {
  transactions: TribeCoinTransaction[];
  loading?: boolean;
  limit?: number;
  onViewAll?: () => void;
}

function formatAmount(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return amount;
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

function getTransactionIcon(
  transaction: TribeCoinTransaction
): LucideIcon {
  switch (transaction.transaction_type) {
    case "reward":
    case "earnings":
      return Gift;

    case "purchase":
      return ShoppingBag;

    case "refund":
      return Undo2;

    case "withdrawal":
      return Wallet;

    case "reversal":
      return RefreshCw;

    case "gift":
    case "spend":
    default:
      return transaction.direction === "credit"
        ? ArrowDownLeft
        : ArrowUpRight;
  }
}

function getTransactionLabel(
  transaction: TribeCoinTransaction
) {
  if (transaction.transaction_type === "gift") {
    if (transaction.direction === "credit") {
      return transaction.counterparty_name
        ? `Gift from ${transaction.counterparty_name}`
        : "Gift received";
    }

    return transaction.counterparty_name
      ? `Gift to ${transaction.counterparty_name}`
      : "Gift sent";
  }

  if (transaction.description?.trim()) {
    return transaction.description;
  }

  return (
    transaction.transaction_type_display ||
    transaction.transaction_type ||
    "TRBC transaction"
  );
}

function TransactionSkeleton() {
  return (
    <View className="flex-row items-center gap-3 px-4 py-4">
      <View className="h-9 w-9 rounded-lg bg-gray-200 dark:bg-white/[0.06]" />

      <View className="flex-1">
        <View className="h-3 w-32 rounded bg-gray-200 dark:bg-white/[0.06]" />
        <View className="mt-2 h-2.5 w-20 rounded bg-gray-200 dark:bg-white/[0.04]" />
      </View>

      <View className="h-3 w-16 rounded bg-gray-200 dark:bg-white/[0.06]" />
    </View>
  );
}

export default function TribeCoinRecentTransactions({
  transactions,
  loading = false,
  limit = 5,
  onViewAll,
}: TribeCoinRecentTransactionsProps) {
  const recentTransactions = transactions.slice(0, limit);

  return (
    <View className="mt-5 rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
      {/* HEADER */}

      <View className="flex-row items-center justify-between border-b border-gray-100 px-4 py-4 dark:border-white/[0.06]">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <History size={17} color="#818cf8" />

            <Text className="text-sm font-semibold text-gray-700 dark:text-white">
              Recent transactions
            </Text>
          </View>

          <Text className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
            Your latest TRBC activity
          </Text>
        </View>

        {onViewAll && transactions.length > 0 && (
          <Pressable
            onPress={onViewAll}
            accessibilityRole="button"
            className="px-2 py-1"
          >
            <Text className="text-[11px] font-medium text-indigo-400">
              View all
            </Text>
          </Pressable>
        )}
      </View>

      {/* LOADING */}

      {loading ? (
        <View>
          {Array.from({
            length: Math.max(0, Math.min(limit, 4)),
          }).map((_, index) => (
            <View
              key={index}
              className="border-b border-gray-100 dark:border-white/[0.05]"
            >
              <TransactionSkeleton />
            </View>
          ))}
        </View>
      ) : recentTransactions.length === 0 ? (
        /* EMPTY STATE */

        <View className="items-center px-5 py-10">
          <Clock3
            size={22}
            color="#9ca3af"
          />

          <Text className="mt-3 text-xs font-medium text-gray-700 dark:text-white/60">
            No TRBC transactions yet
          </Text>

          <Text className="mt-1 text-center text-[11px] leading-5 text-gray-600 dark:text-white/30">
            Your rewards, purchases and spending activity
            will appear here.
          </Text>
        </View>
      ) : (
        /* TRANSACTION LIST */

        <View>
          {recentTransactions.map((transaction, index) => {
            const isCredit =
              transaction.direction === "credit";

            const Icon = getTransactionIcon(transaction);

            return (
              <View
                key={transaction.id}
                className={[
                  "flex-row items-center gap-3 px-4 py-4",
                  index !== recentTransactions.length - 1
                    ? "border-b border-gray-100 dark:border-white/[0.05]"
                    : "",
                ].join(" ")}
              >
                {/* ICON */}

                <View
                  className={[
                    "h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    isCredit
                      ? "bg-emerald-500/10"
                      : "bg-indigo-100 dark:bg-white/[0.05]",
                  ].join(" ")}
                >
                  <Icon
                    size={17}
                    color={isCredit ? "#34d399" : "#9ca3af"}
                  />
                </View>

                {/* DESCRIPTION */}

                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-xs font-medium text-gray-700 dark:text-white/75"
                  >
                    {getTransactionLabel(transaction)}
                  </Text>

                  <Text
                    numberOfLines={1}
                    className="mt-1 text-[10px] text-gray-600 dark:text-white/25"
                  >
                    {transaction.source_display ||
                      transaction.source}{" "}
                    · {formatDate(transaction.created_at)}
                  </Text>
                </View>

                {/* AMOUNT */}

                <Text
                  numberOfLines={1}
                  className={[
                    "shrink-0 text-xs font-semibold",
                    isCredit
                      ? "text-emerald-400"
                      : "text-gray-700 dark:text-white/65",
                  ].join(" ")}
                >
                  {isCredit ? "+" : "-"}
                  {formatAmount(transaction.amount)} TRBC
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}