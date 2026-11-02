import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  History,
  ShoppingBag,
} from "lucide-react-native";

import {
  Pressable,
  Text,
  View,
} from "react-native";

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
) {
  if (transaction.direction === "credit") {
    return (
      <ArrowDownLeft
        size={17}
        color="#34D399"
      />
    );
  }

  if (transaction.transaction_type === "purchase") {
    return (
      <ShoppingBag
        size={17}
        color="#A1A1AA"
      />
    );
  }

  return (
    <ArrowUpRight
      size={17}
      color="#A1A1AA"
    />
  );
}

function getTransactionLabel(
  transaction: TribeCoinTransaction
) {
  if (transaction.description?.trim()) {
    return transaction.description;
  }

  if (transaction.transaction_type_display?.trim()) {
    return transaction.transaction_type_display;
  }

  return transaction.transaction_type;
}

export default function TribeCoinRecentTransactions({
  transactions,
  loading = false,
  limit = 5,
  onViewAll,
}: TribeCoinRecentTransactionsProps) {
  const recentTransactions =
    transactions.slice(0, limit);

  return (
    <View className="mt-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111111]">
      <View className="flex-row items-center justify-between border-b border-white/[0.06] px-4 py-4">
        <View>
          <View className="flex-row items-center gap-2">
            <History
              size={17}
              color="#818CF8"
            />

            <Text className="text-sm font-semibold text-white">
              Recent transactions
            </Text>
          </View>

          <Text className="mt-1 text-[11px] text-white/30">
            Your latest TRBC activity
          </Text>
        </View>

        {onViewAll &&
          transactions.length > 0 && (
            <Pressable
              onPress={onViewAll}
              hitSlop={8}
            >
              <Text className="text-[11px] font-medium text-indigo-400">
                View all
              </Text>
            </Pressable>
          )}
      </View>

      {loading ? (
        <View>
          {Array.from({
            length: Math.min(limit, 4),
          }).map((_, index) => (
            <View
              key={index}
              className="flex-row items-center gap-3 border-b border-white/[0.05] px-4 py-4"
            >
              <View className="h-9 w-9 rounded-lg bg-white/[0.06]" />

              <View className="flex-1">
                <View className="h-3 w-32 rounded bg-white/[0.06]" />

                <View className="mt-2 h-2.5 w-20 rounded bg-white/[0.04]" />
              </View>

              <View className="h-3 w-16 rounded bg-white/[0.06]" />
            </View>
          ))}
        </View>
      ) : recentTransactions.length === 0 ? (
        <View className="items-center px-5 py-10">
          <Clock3
            size={22}
            color="#52525B"
          />

          <Text className="mt-3 text-xs font-medium text-white/60">
            No TRBC transactions yet
          </Text>

          <Text className="mt-1 text-center text-[11px] leading-5 text-white/30">
            Your rewards, purchases and spending
            activity will appear here.
          </Text>
        </View>
      ) : (
        <View>
          {recentTransactions.map(
            (transaction) => {
              const isCredit =
                transaction.direction ===
                "credit";

              return (
                <View
                  key={transaction.id}
                  className="flex-row items-center gap-3 border-b border-white/[0.05] px-4 py-4"
                >
                  <View
                    className={[
                      "h-9 w-9 items-center justify-center rounded-lg",
                      isCredit
                        ? "bg-emerald-500/10"
                        : "bg-white/[0.05]",
                    ].join(" ")}
                  >
                    {getTransactionIcon(
                      transaction
                    )}
                  </View>

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-xs font-medium text-white/75"
                    >
                      {getTransactionLabel(
                        transaction
                      )}
                    </Text>

                    <Text className="mt-1 text-[10px] text-white/25">
                      {transaction.source_display ||
                        transaction.source}{" "}
                      ·{" "}
                      {formatDate(
                        transaction.created_at
                      )}
                    </Text>
                  </View>

                  <Text
                    className={[
                      "text-xs font-semibold",
                      isCredit
                        ? "text-emerald-400"
                        : "text-white/65",
                    ].join(" ")}
                  >
                    {isCredit ? "+" : "-"}
                    {formatAmount(
                      transaction.amount
                    )}{" "}
                    TRBC
                  </Text>
                </View>
              );
            }
          )}
        </View>
      )}
    </View>
  );
}