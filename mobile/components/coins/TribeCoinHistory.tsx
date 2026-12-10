import React, { useState } from "react";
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
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import type { TribeCoinTransaction } from "@/utils/monetization/types/monetization";

interface TribeCoinHistoryProps {
  transactions: TribeCoinTransaction[];

  loading?: boolean;
  refreshing?: boolean;

  onRefresh?: () => void;
  onBack?: () => void;

  currentPage?: number;
  totalPages?: number;
  totalTransactions?: number;
  pageSize?: number;
  
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  
  onPageChange?: (page: number) => void;
}

type Filter =
  | "all"
  | "reward"
  | "earnings"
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
  { id: "reward", label: "Rewards" },
  { id: "earnings", label: "Earned" },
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

function getIcon(transaction: TribeCoinTransaction) {
  switch (transaction.transaction_type) {
    case "reward":
    case "earnings":
      return <Gift size={17} color="#34d399" />;

    case "purchase":
      return <ShoppingBag size={17} color="#818cf8" />;

    case "refund":
      return <Undo2 size={17} color="#34d399" />;

    case "withdrawal":
      return <Wallet size={17} color="#818cf8" />;

    case "reversal":
      return <RefreshCw size={17} color="#818cf8" />;

    case "spend":
    default:
      return transaction.direction === "credit" ? (
        <ArrowDownLeft size={17} color="#34d399" />
      ) : (
        <ArrowUpRight size={17} color="#818cf8" />
      );
  }
}

function getLabel(transaction: TribeCoinTransaction) {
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
    transaction.transaction_type
  );
}

function getIconBackground(transaction: TribeCoinTransaction) {
  return transaction.direction === "credit"
    ? "bg-emerald-500/10"
    : "bg-indigo-100 dark:bg-white/[0.05]";
}

function getAmountColor(transaction: TribeCoinTransaction) {
  return transaction.direction === "credit"
    ? "text-emerald-500"
    : "text-gray-700 dark:text-white/65";
}

export default function TribeCoinHistory({
  transactions,
  loading = false,
  refreshing = false,
  onRefresh,
  onBack,

  currentPage = 1,
  totalPages = 1,
  totalTransactions = transactions.length,
  pageSize = transactions.length || 1,
  hasNextPage = false,
  hasPreviousPage = false,
  onPageChange,
}: TribeCoinHistoryProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const [selectedTransaction, setSelectedTransaction] =
    useState<TribeCoinTransaction | null>(null);

  const filteredTransactions =
    filter === "all"
      ? transactions
      : transactions.filter(
          (transaction) =>
            transaction.transaction_type === filter
        );

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: 32,
      }}
    >
      <View className="mx-auto w-full max-w-3xl">
        {/* HEADER */}
  
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-3">
            {onBack && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                className="h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-white/[0.02]"
              >
                <ArrowLeft
                  size={17}
                  color="#9ca3af"
                />
              </Pressable>
            )}
  
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <History
                  size={18}
                  color="#818cf8"
                />
  
                <Text className="text-base font-semibold text-gray-700 dark:text-white">
                  TRBC History
                </Text>
              </View>
  
              <Text className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
                Complete Tribe Coin activity
              </Text>
            </View>
          </View>
  
          {onRefresh && (
            <Pressable
              onPress={onRefresh}
              disabled={refreshing}
              accessibilityRole="button"
              accessibilityLabel="Refresh transactions"
              className="h-9 flex-row items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 dark:border-white/[0.07] dark:bg-white/[0.02]"
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color="#818cf8"
                />
              ) : (
                <RefreshCw
                  size={14}
                  color="#9ca3af"
                />
              )}
  
              <Text className="text-[11px] font-medium text-gray-700 dark:text-white/50">
                Refresh
              </Text>
            </Pressable>
          )}
        </View>
  
        {/* FILTERS */}
  
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-4"
          contentContainerStyle={{
            gap: 8,
          }}
        >
          {filters.map((item) => {
            const active = filter === item.id;
  
            return (
              <Pressable
                key={item.id}
                onPress={() => setFilter(item.id)}
                className={[
                  "rounded-lg px-3 py-2",
                  active
                    ? "bg-indigo-500/15"
                    : "bg-gray-100 dark:bg-white/[0.03]",
                ].join(" ")}
              >
                <Text
                  className={[
                    "text-[11px] font-medium",
                    active
                      ? "text-indigo-600 dark:text-indigo-300"
                      : "text-gray-700 dark:text-white/35",
                  ].join(" ")}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
  
        {/* TRANSACTION LIST */}
  
        <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.07] dark:bg-[#111111]">
          {loading ? (
            <View>
              {Array.from({ length: 6 }).map((_, index) => (
                <View
                  key={index}
                  className="flex-row items-center gap-3 border-b border-gray-100 px-4 py-4 dark:border-white/[0.05]"
                >
                  <View className="h-10 w-10 rounded-lg bg-gray-200 dark:bg-white/[0.06]" />
  
                  <View className="flex-1">
                    <View className="h-3 w-40 rounded bg-gray-200 dark:bg-white/[0.06]" />
  
                    <View className="mt-2 h-2.5 w-28 rounded bg-gray-100 dark:bg-white/[0.04]" />
                  </View>
  
                  <View className="h-3 w-20 rounded bg-gray-200 dark:bg-white/[0.06]" />
                </View>
              ))}
            </View>
          ) : filteredTransactions.length === 0 ? (
            <View className="items-center px-5 py-14">
              <Clock3
                size={25}
                color="#6b7280"
              />
  
              <Text className="mt-3 text-xs font-medium text-gray-700 dark:text-white/60">
                No transactions found
              </Text>
  
              <Text className="mt-1 max-w-xs text-center text-[11px] leading-5 text-gray-600 dark:text-white/30">
                {filter === "all"
                  ? "Your Tribe Coin activity will appear here."
                  : `You don't have any ${
                      filters
                        .find((item) => item.id === filter)
                        ?.label.toLowerCase()
                    } transactions yet.`}
              </Text>
            </View>
          ) : (
            <View>
              {filteredTransactions.map((transaction) => {
                const isCredit =
                  transaction.direction === "credit";
  
                return (
                  <Pressable
                    key={transaction.id}
                    onPress={() =>
                      setSelectedTransaction(transaction)
                    }
                    className="flex-row items-center gap-3 border-b border-gray-100 px-4 py-4 active:bg-gray-50 dark:border-white/[0.05] dark:active:bg-white/[0.03]"
                  >
                    {/* ICON */}
  
                    <View
                      className={[
                        "h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        getIconBackground(transaction),
                      ].join(" ")}
                    >
                      {getIcon(transaction)}
                    </View>
  
                    {/* TRANSACTION INFO */}
  
                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-xs font-medium text-gray-700 dark:text-white/80"
                      >
                        {getLabel(transaction)}
                      </Text>
  
                      <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                        <Text className="text-[10px] text-gray-600 dark:text-white/25">
                          {transaction.source_display ||
                            transaction.source}
                        </Text>
  
                        <Text className="text-[10px] text-gray-400">
                          •
                        </Text>
  
                        <Text className="text-[10px] text-gray-600 dark:text-white/25">
                          {transaction.balance_type_display ||
                            transaction.balance_type}
                        </Text>
  
                        <Text className="text-[10px] text-gray-400">
                          •
                        </Text>
  
                        <Text className="text-[10px] text-gray-600 dark:text-white/25">
                          {formatDate(transaction.created_at)}
                        </Text>
                      </View>
  
                      {transaction.reference && (
                        <Text
                          numberOfLines={1}
                          className="mt-1 text-[9px] text-gray-500 dark:text-white/15"
                        >
                          {transaction.reference}
                        </Text>
                      )}
                    </View>
  
                    {/* AMOUNT */}
  
                    <View className="shrink-0 items-end">
                      <Text
                        className={[
                          "text-xs font-semibold",
                          getAmountColor(transaction),
                        ].join(" ")}
                      >
                        {isCredit ? "+" : "-"}
                        {formatAmount(transaction.amount)} TRBC
                      </Text>
  
                      <Text className="mt-1 text-[9px] text-gray-400 dark:text-white/20">
                        {transaction.direction_display ||
                          transaction.direction}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
  
        {/* PAGINATION */}

        {!loading &&
          totalTransactions > 0 &&
          onPageChange && (
          <View className="mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111]">

            {/* TRANSACTION COUNT */}

            <Text className="mb-3 text-center text-[11px] text-gray-600 dark:text-white/40">
              Showing{" "}
              <Text className="font-semibold text-gray-800 dark:text-white/80">
                {(currentPage - 1) * pageSize + 1}
              </Text>

              {" – "}

              <Text className="font-semibold text-gray-800 dark:text-white/80">
                {Math.min(
                  currentPage * pageSize,
                  totalTransactions
                )}
              </Text>

              {" of "}

              <Text className="font-semibold text-gray-800 dark:text-white/80">
                {totalTransactions}
              </Text>

              {" transactions"}
            </Text>

            {/* PAGE NAVIGATION */}

            <View className="flex-row items-center justify-between gap-3">

              {/* PREVIOUS */}

              <Pressable
                onPress={() =>
                  onPageChange(currentPage - 1)
                }
                disabled={!hasPreviousPage || loading}
                accessibilityRole="button"
                accessibilityLabel="Previous page"
                className={[
                  "min-h-10 flex-1 flex-row items-center justify-center rounded-lg border border-gray-200 px-3 dark:border-white/[0.07]",
                  hasPreviousPage
                    ? "bg-gray-100 dark:bg-white/[0.05]"
                    : "bg-gray-50 opacity-40 dark:bg-white/[0.02]",
                ].join(" ")}
              >
                <Text className="text-[11px] font-medium text-gray-700 dark:text-white/70">
                  Previous
                </Text>
              </Pressable>

              {/* CURRENT PAGE */}

              <View className="min-w-[65px] items-center">
                <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                  {currentPage} / {Math.max(totalPages, 1)}
                </Text>

                <Text className="mt-1 text-[9px] text-gray-500 dark:text-white/30">
                  Page
                </Text>
              </View>

              {/* NEXT */}

              <Pressable
                onPress={() =>
                  onPageChange(currentPage + 1)
                }
                disabled={!hasNextPage || loading}
                accessibilityRole="button"
                accessibilityLabel="Next page"
                className={[
                  "min-h-10 flex-1 flex-row items-center justify-center rounded-lg border border-gray-200 px-3 dark:border-white/[0.07]",
                  hasNextPage
                    ? "bg-gray-100 dark:bg-white/[0.05]"
                    : "bg-gray-50 opacity-40 dark:bg-white/[0.02]",
                ].join(" ")}
              >
                <Text className="text-[11px] font-medium text-gray-700 dark:text-white/70">
                  Next
                </Text>
              </Pressable>

            </View>
          </View>
        )}
  
        {/* TRANSACTION DETAILS */}
  
        <Modal
          visible={!!selectedTransaction}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => setSelectedTransaction(null)}
        >
          {selectedTransaction && (
            <TransactionDetailModal
              transaction={selectedTransaction}
              onClose={() => setSelectedTransaction(null)}
            />
          )}
        </Modal>
      </View>
    </ScrollView>
  );
}

function TransactionDetailModal({
  transaction,
  onClose,
}: {
  transaction: TribeCoinTransaction;
  onClose: () => void;
}) {
  const isCredit =
    transaction.direction === "credit";

  const isGift =
    transaction.transaction_type === "gift";

  const counterpartyLabel =
    isGift && transaction.counterparty_name
      ? isCredit
        ? "From"
        : "To"
      : null;

  const title = isGift
    ? isCredit
      ? "Gift received"
      : "Gift sent"
    : transaction.transaction_type_display ||
      transaction.transaction_type;

  return (
    <View className="flex-1 justify-end bg-black/60">
      <Pressable
        onPress={onClose}
        className="absolute inset-0"
      />

      <View className="max-h-[90%] w-full overflow-hidden rounded-t-3xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#111111]">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: 24,
          }}
        >
          {/* HEADER */}

          <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/[0.07]">
            <View className="flex-1 flex-row items-center gap-3">
              <View
                className={[
                  "h-10 w-10 items-center justify-center rounded-xl",
                  isCredit
                    ? "bg-emerald-500/10"
                    : "bg-indigo-100 dark:bg-white/[0.05]",
                ].join(" ")}
              >
                {isGift ? (
                  <Gift
                    size={18}
                    color={isCredit ? "#34d399" : "#818cf8"}
                  />
                ) : (
                  <History
                    size={18}
                    color={isCredit ? "#34d399" : "#818cf8"}
                  />
                )}
              </View>

              <View className="flex-1">
                <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                  {title}
                </Text>

                <Text className="mt-0.5 text-[10px] text-gray-600 dark:text-white/30">
                  Transaction #{transaction.id}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close transaction details"
              className="h-9 w-9 items-center justify-center rounded-lg active:bg-gray-100 dark:active:bg-white/[0.05]"
            >
              <Text className="text-2xl text-gray-500 dark:text-white/50">
                ×
              </Text>
            </Pressable>
          </View>

          <View
            className="p-5"
            style={{ gap: 20 }}
          >
            {/* AMOUNT */}

            <View className="items-center rounded-2xl border border-gray-200 bg-gray-100 p-5 dark:border-white/[0.07] dark:bg-white/[0.02]">
              <Text className="text-[10px] font-medium uppercase tracking-wider text-gray-500 dark:text-white/30">
                Amount
              </Text>

              <Text
                className={[
                  "mt-2 text-3xl font-black",
                  isCredit
                    ? "text-emerald-500"
                    : "text-gray-700 dark:text-white/80",
                ].join(" ")}
              >
                {isCredit ? "+" : "-"}
                {formatAmount(transaction.amount)} TRBC
              </Text>
            </View>

            {/* GIFT COUNTERPARTY */}

            {isGift && transaction.counterparty_name && (
              <View className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.04] p-4">
                <Text className="text-[10px] uppercase tracking-wider text-gray-600 dark:text-white/30">
                  {counterpartyLabel}
                </Text>

                <Text className="mt-1 text-sm font-semibold text-gray-700 dark:text-white">
                  {transaction.counterparty_name}
                </Text>

                {transaction.counterparty_username && (
                  <Text className="mt-1 text-xs text-indigo-500 dark:text-indigo-400">
                    @{transaction.counterparty_username}
                  </Text>
                )}
              </View>
            )}

            {/* GIFT MESSAGE */}

            {isGift && transaction.gift_message && (
              <View className="rounded-xl bg-gray-100 p-3 dark:bg-white/[0.02]">
                <Text className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-white/30">
                  Message
                </Text>

                <View className="rounded-xl bg-white p-4 dark:bg-white/[0.03]">
                  <Text className="text-sm leading-6 text-gray-600 dark:text-white/70">
                    {transaction.gift_message}
                  </Text>
                </View>
              </View>
            )}

            {/* DETAILS */}

            <View className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/[0.07]">
              <DetailRow
                label="Transaction type"
                value={
                  transaction.transaction_type_display ||
                  transaction.transaction_type
                }
              />

              <DetailRow
                label="Source"
                value={
                  transaction.source_display ||
                  transaction.source
                }
              />

              <DetailRow
                label="Balance type"
                value={
                  transaction.balance_type_display ||
                  transaction.balance_type
                }
              />

              <DetailRow
                label="Direction"
                value={
                  transaction.direction_display ||
                  transaction.direction
                }
              />

              <DetailRow
                label="Date"
                value={formatDate(transaction.created_at)}
              />

              {transaction.completed_at && (
                <DetailRow
                  label="Completed"
                  value={formatDate(transaction.completed_at)}
                />
              )}

              {transaction.reference && (
                <DetailRow
                  label="Reference"
                  value={transaction.reference}
                  mono
                />
              )}

              {transaction.source_type && (
                <DetailRow
                  label="Source type"
                  value={transaction.source_type}
                />
              )}

              {transaction.source_id && (
                <DetailRow
                  label="Source ID"
                  value={String(transaction.source_id)}
                />
              )}
            </View>

            {/* DESCRIPTION */}

            {transaction.description && (
              <View className="rounded-xl bg-gray-100 p-3 dark:bg-white/[0.02]">
                <Text className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-white/30">
                  Description
                </Text>

                <Text className="text-xs leading-5 text-gray-600 dark:text-white/50">
                  {transaction.description}
                </Text>
              </View>
            )}

            {/* CLOSE */}

            <Pressable
              onPress={onClose}
              className="h-11 w-full items-center justify-center rounded-xl bg-gray-200 dark:bg-white/[0.06] active:bg-gray-300 dark:active:bg-white/[0.09]"
            >
              <Text className="text-xs font-semibold text-gray-700 dark:text-white/70">
                Close
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View className="flex-row items-start justify-between gap-5 border-b border-gray-200 px-4 py-3 dark:border-white/[0.05]">
      <Text className="shrink-0 text-[10px] text-gray-500 dark:text-white/30">
        {label}
      </Text>

      <Text
        selectable
        className={[
          "flex-1 text-right text-[11px] font-medium text-gray-600 dark:text-white/65",
          mono ? "font-mono text-[10px]" : "",
        ].join(" ")}
      >
        {value}
      </Text>
    </View>
  );
}