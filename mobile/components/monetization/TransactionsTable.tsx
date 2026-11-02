import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  Loader2,
  MoreHorizontal,
  Search,
  XCircle,
} from "lucide-react-native";
import { useMemo, useState } from "react";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  Transaction,
  TransactionStatus,
  TransactionType,
} from "@/utils/monetization/types/monetization";

import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

interface TransactionsTableProps {
  transactions: Transaction[];
  count?: number;
  page?: number;
  pageSize?: number;

  loading?: boolean;
  error?: string | null;

  hasNext?: boolean;
  hasPrevious?: boolean;

  onNextPage?: () => void;
  onPreviousPage?: () => void;
  onRetry?: () => void;

  onViewTransaction?: (
    transaction: Transaction
  ) => void;

  className?: string;
}

const STATUS_CONFIG: Record<
  TransactionStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    className: string;
    iconColor: string;
  }
> = {
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "bg-emerald-400/10",
    iconColor: "#34d399",
  },

  pending: {
    label: "Pending",
    icon: Clock3,
    className: "bg-amber-400/10",
    iconColor: "#fbbf24",
  },

  processing: {
    label: "Processing",
    icon: Loader2,
    className: "bg-blue-400/10",
    iconColor: "#60a5fa",
  },

  failed: {
    label: "Failed",
    icon: XCircle,
    className: "bg-red-400/10",
    iconColor: "#f87171",
  },

  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    className: "bg-white/[0.06]",
    iconColor: "rgba(255,255,255,0.4)",
  },
};

const TYPE_CONFIG: Record<
  TransactionType,
  {
    label: string;
    icon: typeof ArrowDownLeft;
  }
> = {
  earning: {
    label: "Earning",
    icon: ArrowDownLeft,
  },

  withdrawal: {
    label: "Withdrawal",
    icon: ArrowUpRight,
  },

  refund: {
    label: "Refund",
    icon: ArrowDownLeft,
  },

  adjustment: {
    label: "Adjustment",
    icon: ArrowDownRight,
  },

  bonus: {
    label: "Bonus",
    icon: ArrowDownLeft,
  },
};

const STATUS_OPTIONS: Array<
  "all" | TransactionStatus
> = [
  "all",
  "completed",
  "pending",
  "processing",
  "failed",
  "cancelled",
];

function formatDate(date?: string | null) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function formatTime(date?: string | null) {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function getTransactionStatus(
  status: TransactionStatus
) {
  return (
    STATUS_CONFIG[status] ??
    STATUS_CONFIG.pending
  );
}

function getTransactionType(
  type: TransactionType
) {
  return (
    TYPE_CONFIG[type] ??
    TYPE_CONFIG.earning
  );
}

function StatusBadge({
  status,
}: {
  status: TransactionStatus;
}) {
  const config = getTransactionStatus(status);
  const Icon = config.icon;

  return (
    <View
      className={[
        "flex-row items-center gap-1.5 self-start",
        "rounded-lg px-2.5 py-1",
        config.className,
      ].join(" ")}
    >
      {status === "processing" ? (
        <ActivityIndicator
          size="small"
          color={config.iconColor}
        />
      ) : (
        <Icon
          size={14}
          color={config.iconColor}
        />
      )}

      <Text
        className={[
          "text-[11px] font-medium",
          status === "completed"
            ? "text-emerald-400"
            : status === "pending"
              ? "text-amber-400"
              : status === "processing"
                ? "text-blue-400"
                : status === "failed"
                  ? "text-red-400"
                  : "text-white/40",
        ].join(" ")}
      >
        {config.label}
      </Text>
    </View>
  );
}

function TypeIcon({
  type,
}: {
  type: TransactionType;
}) {
  const config = getTransactionType(type);
  const Icon = config.icon;

  const outgoing = type === "withdrawal";

  return (
    <View
      className={[
        "h-9 w-9 shrink-0 items-center justify-center rounded-xl",
        outgoing
          ? "bg-white/[0.05]"
          : "bg-[#FFD84D]/10",
      ].join(" ")}
    >
      <Icon
        size={16}
        color={
          outgoing
            ? "rgba(255,255,255,0.5)"
            : "#FFD84D"
        }
      />
    </View>
  );
}

function TransactionSkeleton() {
  return (
    <View className="flex-row items-center gap-4 px-4 py-4">
      <View className="h-9 w-9 rounded-xl bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-28 rounded bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-40 rounded bg-white/[0.05]" />
      </View>

      <View className="h-3 w-20 rounded bg-white/[0.07]" />
    </View>
  );
}

export default function TransactionsTable({
  transactions,
  count = 0,
  page = 1,
  pageSize = 10,
  loading = false,
  error = null,
  hasNext = false,
  hasPrevious = false,
  onNextPage,
  onPreviousPage,
  onRetry,
  onViewTransaction,
  className = "",
}: TransactionsTableProps) {
  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<"all" | TransactionStatus>("all");

  const [filterOpen, setFilterOpen] =
    useState(false);

  const filteredTransactions = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    return transactions.filter(
      (transaction) => {
        const matchesSearch =
          !query ||
          transaction.reference
            ?.toLowerCase()
            .includes(query) ||
          transaction.description
            ?.toLowerCase()
            .includes(query) ||
          transaction.type
            ?.toLowerCase()
            .includes(query);

        const matchesStatus =
          statusFilter === "all" ||
          transaction.status ===
            statusFilter;

        return (
          matchesSearch &&
          matchesStatus
        );
      }
    );
  }, [
    transactions,
    search,
    statusFilter,
  ]);

  const start =
    count === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const end = Math.min(
    page * pageSize,
    count
  );

  const selectedStatusLabel =
    statusFilter === "all"
      ? "All statuses"
      : getTransactionStatus(
          statusFilter
        ).label;

  return (
    <View
      className={[
        "w-full overflow-hidden",
        "rounded-2xl border border-white/[0.08]",
        "bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="border-b border-white/[0.07] px-4 py-4">
        <View className="gap-4">
          <View>
            <Text className="text-base font-semibold text-white">
              Transactions
            </Text>

            <Text className="mt-1 text-xs text-white/40">
              Your Tribe earnings, rewards and
              payouts
            </Text>
          </View>

          {/* Filters */}
          <View className="gap-2">
            {/* Search */}
            <View className="relative">
              <View className="absolute left-3 top-0 bottom-0 z-10 justify-center">
                <Search
                  size={16}
                  color="rgba(255,255,255,0.25)"
                />
              </View>

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search transactions"
                placeholderTextColor="rgba(255,255,255,0.25)"
                returnKeyType="search"
                className={[
                  "h-10 w-full rounded-xl",
                  "border border-white/[0.08]",
                  "bg-white/[0.03]",
                  "pl-9 pr-3",
                  "text-xs text-white",
                ].join(" ")}
              />
            </View>

            {/* Status filter */}
            <View className="relative">
              <Pressable
                onPress={() =>
                  setFilterOpen(
                    (current) => !current
                  )
                }
                className={[
                  "h-10 flex-row items-center",
                  "rounded-xl",
                  "border border-white/[0.08]",
                  "bg-[#121212]",
                  "px-3",
                ].join(" ")}
              >
                <Filter
                  size={14}
                  color="rgba(255,255,255,0.3)"
                />

                <Text className="ml-2 flex-1 text-xs text-white/70">
                  {selectedStatusLabel}
                </Text>

                <ChevronDown
                  size={15}
                  color="rgba(255,255,255,0.4)"
                  style={{
                    transform: [
                      {
                        rotate: filterOpen
                          ? "180deg"
                          : "0deg",
                      },
                    ],
                  }}
                />
              </Pressable>

              {filterOpen && (
                <View className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-white/[0.08] bg-[#181818] p-1.5">
                  {STATUS_OPTIONS.map(
                    (status) => {
                      const label =
                        status === "all"
                          ? "All statuses"
                          : getTransactionStatus(
                              status
                            ).label;

                      const selected =
                        status ===
                        statusFilter;

                      return (
                        <Pressable
                          key={status}
                          onPress={() => {
                            setStatusFilter(
                              status
                            );
                            setFilterOpen(
                              false
                            );
                          }}
                          className={[
                            "rounded-lg px-3 py-2.5",
                            selected
                              ? "bg-[#FFD84D]/10"
                              : "bg-transparent",
                          ].join(" ")}
                        >
                          <Text
                            className={[
                              "text-xs font-medium",
                              selected
                                ? "text-[#FFD84D]"
                                : "text-white/70",
                            ].join(" ")}
                          >
                            {label}
                          </Text>
                        </Pressable>
                      );
                    }
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Error */}
      {error && !loading && (
        <View className="items-center justify-center px-5 py-12">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-400/10">
            <XCircle
              size={20}
              color="#f87171"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-white">
            Unable to load transactions
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
            {error}
          </Text>

          {onRetry && (
            <Pressable
              onPress={onRetry}
              className="mt-4 rounded-xl bg-[#FFD84D] px-4 py-2"
            >
              <Text className="text-xs font-semibold text-black">
                Try again
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View>
          {Array.from({ length: 6 }).map(
            (_, index) => (
              <View
                key={index}
                className={[
                  "border-b border-white/[0.05]",
                  index === 5
                    ? "border-b-0"
                    : "",
                ].join(" ")}
              >
                <TransactionSkeleton />
              </View>
            )
          )}
        </View>
      )}

      {/* Empty */}
      {!loading &&
        !error &&
        filteredTransactions.length ===
          0 && (
          <View className="items-center justify-center px-5 py-14">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD84D]/10">
              <ArrowDownLeft
                size={24}
                color="#FFD84D"
              />
            </View>

            <Text className="mt-4 text-center text-sm font-semibold text-white">
              {search ||
              statusFilter !== "all"
                ? "No matching transactions"
                : "No transactions yet"}
            </Text>

            <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
              {search ||
              statusFilter !== "all"
                ? "Try changing your search or filter."
                : "Your Tribe earnings, rewards and payouts will appear here."}
            </Text>
          </View>
        )}

      {/* Transactions */}
      {!loading &&
        !error &&
        filteredTransactions.length >
          0 && (
          <View>
            {filteredTransactions.map(
              (transaction, index) => {
                const typeConfig =
                  getTransactionType(
                    transaction.type
                  );

                const incoming =
                  transaction.type !==
                  "withdrawal";

                const isLast =
                  index ===
                  filteredTransactions.length -
                    1;

                const handleView =
                  () => {
                    onViewTransaction?.(
                      transaction
                    );
                  };

                return (
                  <View
                    key={transaction.id}
                    className={[
                      "border-b border-white/[0.05]",
                      isLast
                        ? "border-b-0"
                        : "",
                    ].join(" ")}
                  >
                    <Pressable
                      disabled={
                        !onViewTransaction
                      }
                      onPress={
                        handleView
                      }
                      className={[
                        "w-full px-4 py-4",
                        onViewTransaction
                          ? "active:bg-white/[0.025]"
                          : "",
                      ].join(" ")}
                    >
                      <View className="flex-row items-start gap-3">
                        <TypeIcon
                          type={
                            transaction.type
                          }
                        />

                        <View className="min-w-0 flex-1">
                          {/* Top row */}
                          <View className="flex-row items-start gap-3">
                            <View className="min-w-0 flex-1">
                              <Text
                                numberOfLines={
                                  1
                                }
                                className="text-sm font-medium text-white"
                              >
                                {transaction.description ||
                                  typeConfig.label}
                              </Text>

                              <Text
                                numberOfLines={
                                  1
                                }
                                className="mt-0.5 text-[11px] text-white/30"
                              >
                                {
                                  transaction.reference
                                }
                              </Text>
                            </View>

                            <View className="items-end">
                              <Text
                                className={[
                                  "text-sm font-semibold",
                                  incoming
                                    ? "text-emerald-400"
                                    : "text-white",
                                ].join(
                                  " "
                                )}
                              >
                                {incoming
                                  ? "+"
                                  : "-"}
                                {formatCurrency(
                                  Math.abs(
                                    Number(
                                      transaction.amount
                                    )
                                  ),
                                  transaction.currency
                                )}
                              </Text>

                              {transaction.fee ? (
                                <Text className="mt-0.5 text-[10px] text-white/25">
                                  Fee{" "}
                                  {formatCurrency(
                                    transaction.fee,
                                    transaction.currency
                                  )}
                                </Text>
                              ) : null}
                            </View>
                          </View>

                          {/* Metadata */}
                          <View className="mt-3 flex-row flex-wrap items-center gap-2">
                            <StatusBadge
                              status={
                                transaction.status
                              }
                            />

                            <Text className="text-[11px] text-white/25">
                              {formatDate(
                                transaction.createdAt
                              )}
                            </Text>

                            <Text className="text-[11px] text-white/20">
                              •
                            </Text>

                            <Text className="text-[11px] text-white/30">
                              {
                                typeConfig.label
                              }
                            </Text>
                          </View>

                          {/* Time + view indicator */}
                          <View className="mt-2 flex-row items-center justify-between">
                            <Text className="text-[11px] text-white/20">
                              {formatTime(
                                transaction.createdAt
                              )}
                            </Text>

                            {onViewTransaction && (
                              <View className="h-8 w-8 items-center justify-center rounded-lg bg-white/[0.03]">
                                <MoreHorizontal
                                  size={16}
                                  color="rgba(255,255,255,0.35)"
                                />
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  </View>
                );
              }
            )}
          </View>
        )}

      {/* Pagination */}
      {!loading &&
        !error &&
        count > 0 && (
          <View className="border-t border-white/[0.06] px-4 py-3">
            <View className="gap-3">
              <Text className="text-center text-xs text-white/30">
                Showing{" "}
                <Text className="text-white/60">
                  {start}
                </Text>
                {"–"}
                <Text className="text-white/60">
                  {end}
                </Text>{" "}
                of{" "}
                <Text className="text-white/60">
                  {count}
                </Text>{" "}
                transactions
              </Text>

              <View className="flex-row items-center justify-center gap-1.5">
                <Pressable
                  disabled={
                    !hasPrevious ||
                    !onPreviousPage
                  }
                  onPress={
                    onPreviousPage
                  }
                  className={[
                    "h-9 w-9 items-center justify-center rounded-xl",
                    "border border-white/[0.08]",
                    "bg-white/[0.02]",
                    hasPrevious &&
                    onPreviousPage
                      ? "active:border-[#FFD84D]/30"
                      : "opacity-30",
                  ].join(" ")}
                  accessibilityLabel="Previous page"
                >
                  <ChevronLeft
                    size={16}
                    color="rgba(255,255,255,0.5)"
                  />
                </Pressable>

                <View className="h-9 min-w-9 items-center justify-center rounded-xl bg-[#FFD84D]/10 px-3">
                  <Text className="text-xs font-semibold text-[#FFD84D]">
                    {page}
                  </Text>
                </View>

                <Pressable
                  disabled={
                    !hasNext ||
                    !onNextPage
                  }
                  onPress={onNextPage}
                  className={[
                    "h-9 w-9 items-center justify-center rounded-xl",
                    "border border-white/[0.08]",
                    "bg-white/[0.02]",
                    hasNext && onNextPage
                      ? "active:border-[#FFD84D]/30"
                      : "opacity-30",
                  ].join(" ")}
                  accessibilityLabel="Next page"
                >
                  <ChevronRight
                    size={16}
                    color="rgba(255,255,255,0.5)"
                  />
                </Pressable>
              </View>
            </View>
          </View>
        )}
    </View>
  );
}