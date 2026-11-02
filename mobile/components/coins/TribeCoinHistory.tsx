import React, {
  useMemo,
  useState,
} from "react";

import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  Gift,
  History,
  RefreshCw,
  ShoppingBag,
  Undo2,
  Wallet,
} from "lucide-react-native";

import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import type {
  TribeCoinTransaction,
} from "@/utils/monetization/types/monetization";

interface TribeCoinHistoryProps {
  transactions: TribeCoinTransaction[];
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onBack?: () => void;
}

type Filter =
  | "all"
  | "reward"
  | "purchase"
  | "spend"
  | "refund"
  | "withdrawal"
  | "reversal";

const filters: {
  id: Filter;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "reward", label: "Earned" },
  { id: "purchase", label: "Purchased" },
  { id: "spend", label: "Spent" },
  { id: "refund", label: "Refunds" },
  { id: "withdrawal", label: "Withdrawals" },
  { id: "reversal", label: "Reversals" },
];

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
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function getLabel(
  transaction: TribeCoinTransaction
) {
  if (transaction.description?.trim()) {
    return transaction.description;
  }

  return (
    transaction.transaction_type_display ||
    transaction.transaction_type
  );
}

function TransactionIcon({
  transaction,
}: {
  transaction: TribeCoinTransaction;
}) {
  const color =
    transaction.direction === "credit"
      ? "#34D399"
      : "#A1A1AA";

  switch (transaction.transaction_type) {
    case "reward":
      return <Gift size={17} color={color} />;

    case "purchase":
      return (
        <ShoppingBag
          size={17}
          color={color}
        />
      );

    case "refund":
      return <Undo2 size={17} color={color} />;

    case "withdrawal":
      return <Wallet size={17} color={color} />;

    case "reversal":
      return (
        <RefreshCw
          size={17}
          color={color}
        />
      );

    case "spend":
    default:
      return transaction.direction ===
        "credit" ? (
        <ArrowDownLeft
          size={17}
          color={color}
        />
      ) : (
        <ArrowUpRight
          size={17}
          color={color}
        />
      );
  }
}

export default function TribeCoinHistory({
  transactions,
  loading = false,
  refreshing = false,
  onRefresh,
  onBack,
}: TribeCoinHistoryProps) {
  const [filter, setFilter] =
    useState<Filter>("all");

  const filteredTransactions = useMemo(() => {
    if (filter === "all") {
      return transactions;
    }

    return transactions.filter(
      (transaction) =>
        transaction.transaction_type === filter
    );
  }, [transactions, filter]);

  return (
    <View className="flex-1">
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3">
          {onBack && (
            <Pressable
              onPress={onBack}
              className="h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.02]"
              hitSlop={8}
            >
              <ArrowLeft
                size={17}
                color="#A1A1AA"
              />
            </Pressable>
          )}

          <View>
            <View className="flex-row items-center gap-2">
              <History
                size={18}
                color="#818CF8"
              />

              <Text className="text-base font-semibold text-white">
                TRBC History
              </Text>
            </View>

            <Text className="mt-1 text-[11px] text-white/30">
              Complete Tribe Coin activity
            </Text>
          </View>
        </View>

        {onRefresh && (
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            className="h-9 flex-row items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3"
          >
            <RefreshCw
              size={14}
              color="#A1A1AA"
            />

            <Text className="text-[11px] font-medium text-white/50">
              Refresh
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-4"
      >
        <View className="flex-row gap-2">
          {filters.map((item) => {
            const active =
              filter === item.id;

            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  setFilter(item.id)
                }
                className={[
                  "rounded-lg px-3 py-2",
                  active
                    ? "bg-indigo-500/15"
                    : "bg-white/[0.03]",
                ].join(" ")}
              >
                <Text
                  className={[
                    "text-[11px] font-medium",
                    active
                      ? "text-indigo-300"
                      : "text-white/35",
                  ].join(" ")}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111111]">
        {loading ? (
          <View>
            {Array.from({
              length: 6,
            }).map((_, index) => (
              <View
                key={index}
                className="flex-row items-center gap-3 border-b border-white/[0.05] px-4 py-4"
              >
                <View className="h-10 w-10 rounded-lg bg-white/[0.06]" />

                <View className="flex-1">
                  <View className="h-3 w-40 rounded bg-white/[0.06]" />

                  <View className="mt-2 h-2.5 w-28 rounded bg-white/[0.04]" />
                </View>

                <View className="h-3 w-20 rounded bg-white/[0.06]" />
              </View>
            ))}
          </View>
        ) : filteredTransactions.length ===
          0 ? (
          <View className="items-center px-5 py-14">
            <Clock3
              size={25}
              color="#3F3F46"
            />

            <Text className="mt-3 text-xs font-medium text-white/60">
              No transactions found
            </Text>

            <Text className="mt-1 text-center text-[11px] leading-5 text-white/30">
              {filter === "all"
                ? "Your Tribe Coin activity will appear here."
                : `You don't have any ${
                    filters.find(
                      (item) =>
                        item.id === filter
                    )?.label.toLowerCase()
                  } transactions yet.`}
            </Text>
          </View>
        ) : (
          <View>
            {filteredTransactions.map(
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
                        "h-10 w-10 items-center justify-center rounded-lg",
                        isCredit
                          ? "bg-emerald-500/10"
                          : "bg-white/[0.05]",
                      ].join(" ")}
                    >
                      <TransactionIcon
                        transaction={
                          transaction
                        }
                      />
                    </View>

                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-xs font-medium text-white/80"
                      >
                        {getLabel(
                          transaction
                        )}
                      </Text>

                      <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                        <Text className="text-[10px] text-white/25">
                          {transaction.source_display ||
                            transaction.source}
                        </Text>

                        <Text className="text-[10px] text-white/20">
                          •
                        </Text>

                        <Text className="text-[10px] text-white/25">
                          {transaction.balance_type_display ||
                            transaction.balance_type}
                        </Text>

                        <Text className="text-[10px] text-white/20">
                          •
                        </Text>

                        <Text className="text-[10px] text-white/25">
                          {formatDate(
                            transaction.created_at
                          )}
                        </Text>
                      </View>

                      {transaction.reference && (
                        <Text
                          numberOfLines={1}
                          className="mt-1 text-[9px] text-white/15"
                        >
                          {transaction.reference}
                        </Text>
                      )}
                    </View>

                    <View className="shrink-0 items-end">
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

                      <Text className="mt-1 text-[9px] text-white/20">
                        {transaction.direction_display ||
                          transaction.direction}
                      </Text>
                    </View>
                  </View>
                );
              }
            )}
          </View>
        )}
      </View>
    </View>
  );
}