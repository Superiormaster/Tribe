import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  RefreshCw,
  Wallet,
} from "lucide-react-native";

import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import MonetizationHeader from "@/components/monetization/MonetizationHeader";
import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useTransactions } from "@/hooks/monetization/useTransactions";

export default function TransactionsPage() {
  const { push, back } = useNavigation();

  const { currency } = useMonetization();

  const currentCurrency = currency;

  const {
    transactions,
    count,
    page,
    pageSize,
    loading,
    error,
    hasNext,
    hasPrevious,
    nextPage,
    previousPage,
    refresh,
    availableBalance,
    responseCurrency,
  } = useTransactions({
    currency: currentCurrency,
  });

  function formatMoney(
    amount: number,
    currency = "NGN"
  ) {
    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  }

  function getAmount(transaction: any) {
    return (
      transaction.amount ??
      transaction.value ??
      transaction.netAmount ??
      transaction.net_amount ??
      0
    );
  }

  function getCurrency(transaction: any) {
    return transaction.currency ?? "NGN";
  }

  function getType(transaction: any) {
    return (
      transaction.type ??
      transaction.transactionType ??
      transaction.transaction_type ??
      "Transaction"
    );
  }

  function getSource(transaction: any) {
    return (
      transaction.source ??
      transaction.sourceName ??
      transaction.source_name ??
      ""
    );
  }

  function getStatus(transaction: any) {
    return transaction.status ?? "completed";
  }

  function getDate(transaction: any) {
    return (
      transaction.createdAt ??
      transaction.created_at ??
      transaction.date ??
      ""
    );
  }

  function isDebit(transaction: any) {
    const type = String(getType(transaction)).toLowerCase();

    return (
      type.includes("withdraw") ||
      type.includes("payout") ||
      type.includes("debit") ||
      type.includes("spent")
    );
  }

  function formatDate(value: string) {
    if (!value) {
      return "";
    }

    try {
      return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));
    } catch {
      return value;
    }
  }

  return (
    <View className="flex-1 bg-gray-200 dark:bg-[#0D0D0D]">
      <MonetizationHeader
        title="Transactions"
        subtitle="View your creator earnings, payouts and wallet activity."
        availableBalance={Number(availableBalance || 0)}
        currency={responseCurrency}
        loading={loading}
        showBackButton
        onBack={back}
        onAnalytics={() =>
          push("/main/monetization/analytics")
        }
        onWalletClick={() =>
          push("/main/monetization/wallet")
        }
        onSettings={() =>
          push("/main/monetization/settings")
        }
        onCoins={() =>
          push("/main/coins")
        }
      />

      <FlatList
        data={loading ? [] : transactions}
        keyExtractor={(transaction: any, index) =>
          String(
            transaction.id ??
              transaction.clientId ??
              transaction.client_id ??
              index
          )
        }
        contentContainerClassName="px-4 pt-5 pb-8"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Page header */}
            <View className="mb-5 flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-700 dark:text-white">
                  Transaction history
                </Text>

                <Text className="mt-1 text-xs text-gray-600 dark:text-white/30">
                  {count.toLocaleString()} transaction
                  {count === 1 ? "" : "s"}
                </Text>
              </View>

              <Pressable
                onPress={refresh}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Refresh transactions"
                className="ml-3 h-9 flex-row items-center gap-2 rounded-lg border border-white/[0.07] bg-yellow-600/5 px-3 dark:bg-white/[0.025]"
              >
                <RefreshCw
                  size={14}
                  color={loading ? "#9CA3AF" : "#6B7280"}
                />

                <Text className="text-[10px] font-semibold text-gray-700 dark:text-white/50">
                  Refresh
                </Text>
              </Pressable>
            </View>

            {/* Error */}
            {error && (
              <View className="mb-5 flex-row items-center justify-between gap-3 rounded-xl border border-red-400/10 bg-red-400/[0.04] px-4 py-3">
                <View className="min-w-0 flex-1 flex-row items-center gap-2">
                  <CircleHelp
                    size={16}
                    color="#F87171"
                  />

                  <Text className="flex-1 text-xs text-red-400">
                    {error}
                  </Text>
                </View>

                <Pressable
                  onPress={refresh}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading transactions"
                  className="shrink-0"
                >
                  <Text className="text-[10px] font-semibold text-red-400">
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Loading */}
            {loading && (
              <View className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515]">
                {Array.from({ length: 6 }).map(
                  (_, index) => (
                    <View
                      key={index}
                      className="flex-row items-center gap-3 border-b border-white/[0.05] p-4"
                    >
                      <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />

                      <View className="flex-1">
                        <View className="h-3 w-32 rounded bg-white/[0.06]" />

                        <View className="mt-2 h-2.5 w-48 rounded bg-white/[0.04]" />
                      </View>

                      <View className="h-3 w-20 rounded bg-white/[0.06]" />
                    </View>
                  )
                )}
              </View>
            )}

            {/* Empty */}
            {!loading &&
              !error &&
              transactions.length === 0 && (
                <View className="items-center rounded-2xl border border-white/[0.07] bg-gray-100 px-5 py-12 dark:bg-[#151515]">
                  <View className="h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/5 dark:bg-[#FFD84D]/10">
                    <Wallet
                      size={20}
                      color="#FFD84D"
                    />
                  </View>

                  <Text className="mt-4 text-sm font-semibold text-gray-700 dark:text-white">
                    No transactions yet
                  </Text>

                  <Text className="mt-2 max-w-sm text-center text-xs leading-5 text-gray-600 dark:text-white/30">
                    Your creator earnings, rewards and
                    payouts will appear here once there
                    is activity on your account.
                  </Text>
                </View>
              )}

            {/* Transaction section title */}
            {!loading &&
              transactions.length > 0 && (
                <View className="mb-3">
                  <Text className="text-sm font-semibold text-gray-700 dark:text-white">
                    Recent transactions
                  </Text>
                </View>
              )}
          </View>
        }
        renderItem={({ item: transaction }) => {
          const debit = isDebit(transaction);

          const amount = getAmount(transaction);

          const status = String(
            getStatus(transaction)
          ).toLowerCase();

          return (
            <View className="mb-2 rounded-2xl border border-white/[0.07] bg-gray-100 dark:bg-[#151515] p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="min-w-0 flex-1 flex-row items-center gap-3">
                  <TransactionIcon debit={debit} />

                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-xs font-semibold text-gray-700 dark:text-white"
                    >
                      {getSource(transaction) ||
                        getType(transaction)}
                    </Text>

                    <Text
                      numberOfLines={1}
                      className="mt-1 text-[10px] text-gray-600 dark:text-white/25"
                    >
                      {getType(transaction)}
                    </Text>
                  </View>
                </View>

                <Text
                  className={[
                    "shrink-0 text-xs font-bold",
                    debit
                      ? "text-red-400"
                      : "text-emerald-400",
                  ].join(" ")}
                >
                  {debit ? "-" : "+"}
                  {formatMoney(
                    Number(amount),
                    getCurrency(transaction)
                  )}
                </Text>
              </View>

              <View className="mt-4 flex-row items-center justify-between border-t border-white/[0.05] pt-3">
                <Text className="text-[10px] text-gray-600 dark:text-white/25">
                  {formatDate(getDate(transaction))}
                </Text>

                <StatusBadge status={status} />
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          !loading && transactions.length > 0 ? (
            <View className="mt-3 flex-row items-center justify-between rounded-xl border border-white/[0.07] bg-gray-100 dark:bg-[#151515] px-4 py-3">
              <Text className="text-[10px] text-gray-700 dark:text-white/25">
                Page {page}

                {count > 0 && (
                  <>
                    {" "}
                    ·{" "}
                    {Math.min(
                      (page - 1) * pageSize + 1,
                      count
                    )}
                    –
                    {Math.min(
                      page * pageSize,
                      count
                    )}{" "}
                    of {count}
                  </>
                )}
              </Text>

              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={previousPage}
                  disabled={!hasPrevious || loading}
                  accessibilityRole="button"
                  accessibilityLabel="Previous page"
                  className={[
                    "h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07]",
                    !hasPrevious ? "opacity-25" : "",
                  ].join(" ")}
                >
                  <ChevronLeft
                    size={16}
                    color={
                      hasPrevious
                        ? "#FFFFFF"
                        : "#FFFFFF40"
                    }
                  />
                </Pressable>

                <Text className="px-2 text-[10px] font-semibold text-white/50">
                  {page}
                </Text>

                <Pressable
                  onPress={nextPage}
                  disabled={!hasNext || loading}
                  accessibilityRole="button"
                  accessibilityLabel="Next page"
                  className={[
                    "h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07]",
                    !hasNext ? "opacity-25" : "",
                  ].join(" ")}
                >
                  <ChevronRight
                    size={16}
                    color={
                      hasNext
                        ? "#FFFFFF"
                        : "#FFFFFF40"
                    }
                  />
                </Pressable>
              </View>
            </View>
          ) : null
        }
      />
    </View>
  );
}

function TransactionIcon({
  debit,
}: {
  debit: boolean;
}) {
  return (
    <View
      className={[
        "h-10 w-10 shrink-0 items-center justify-center rounded-xl",
        debit
          ? "bg-red-400/10"
          : "bg-emerald-400/10",
      ].join(" ")}
    >
      {debit ? (
        <ArrowDownToLine
          size={16}
          color="#F87171"
        />
      ) : (
        <ArrowUpRight
          size={16}
          color="#34D399"
        />
      )}
    </View>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = status.toLowerCase();

  const completed =
    normalized === "completed" ||
    normalized === "success" ||
    normalized === "successful";

  const pending =
    normalized === "pending" ||
    normalized === "processing";

  return (
    <View
      className={[
        "w-fit rounded-full px-2 py-1",
        completed
          ? "bg-emerald-400/10"
          : pending
          ? "bg-yellow-400/10"
          : "bg-red-400/10",
      ].join(" ")}
    >
      <Text
        className={[
          "text-[9px] font-semibold capitalize",
          completed
            ? "text-emerald-400"
            : pending
            ? "text-yellow-400"
            : "text-red-400",
        ].join(" ")}
      >
        {status}
      </Text>
    </View>
  );
}