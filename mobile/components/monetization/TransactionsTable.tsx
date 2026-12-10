import { useMemo, useState } from "react";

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

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import type { LucideIcon } from "lucide-react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  Transaction,
  TransactionStatus,
  TransactionType,
} from "@/utils/monetization/types/monetization";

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
  onViewTransaction?: (transaction: Transaction) => void;
  className?: string;
}

const STATUS_CONFIG: Record<
  TransactionStatus,
  {
    label: string;
    icon: LucideIcon;
    color: string;
    backgroundColor: string;
    borderColor: string;
  }
> = {
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    color: "#047857",
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  pending: {
    label: "Pending",
    icon: Clock3,
    color: "#A16207",
    backgroundColor: "#FEFCE8",
    borderColor: "#FDE68A",
  },
  processing: {
    label: "Processing",
    icon: Loader2,
    color: "#1D4ED8",
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    color: "#DC2626",
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    color: "#6B7280",
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
};

const TYPE_CONFIG: Record<
  TransactionType,
  {
    label: string;
    icon: LucideIcon;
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

const STATUS_FILTERS: Array<{
  label: string;
  value: "all" | TransactionStatus;
}> = [
  { label: "All statuses", value: "all" },
  { label: "Completed", value: "completed" },
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Failed", value: "failed" },
  { label: "Cancelled", value: "cancelled" },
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

function getTransactionStatus(status: TransactionStatus) {
  return STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
}

function getTransactionType(type: TransactionType) {
  return TYPE_CONFIG[type] ?? TYPE_CONFIG.earning;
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
      className="flex-row items-center gap-1.5 self-start rounded-lg border px-2.5 py-1"
      style={{
        backgroundColor: config.backgroundColor,
        borderColor: config.borderColor,
      }}
    >
      {status === "processing" ? (
        <ActivityIndicator
          size="small"
          color={config.color}
        />
      ) : (
        <Icon
          size={14}
          color={config.color}
        />
      )}

      <Text
        className="text-[11px] font-medium"
        style={{ color: config.color }}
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
          ? "bg-gray-100 dark:bg-white/[0.05]"
          : "bg-yellow-50 dark:bg-[#FFD84D]/10",
      ].join(" ")}
    >
      <Icon
        size={16}
        color={outgoing ? "#6B7280" : "#CA8A04"}
      />
    </View>
  );
}

function TransactionSkeleton() {
  return (
    <View className="flex-row items-center gap-4 px-4 py-4">
      <View className="h-9 w-9 rounded-xl bg-gray-200 dark:bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-40 rounded bg-gray-100 dark:bg-white/[0.05]" />
      </View>

      <View className="h-3 w-20 rounded bg-gray-200 dark:bg-white/[0.06]" />
    </View>
  );
}

function FilterDropdown({
  value,
  onChange,
}: {
  value: "all" | TransactionStatus;
  onChange: (value: "all" | TransactionStatus) => void;
}) {
  const [open, setOpen] = useState(false);

  const selected =
    STATUS_FILTERS.find((item) => item.value === value) ??
    STATUS_FILTERS[0];

  return (
    <View className="relative z-20">
      <Pressable
        onPress={() => setOpen((previous) => !previous)}
        className="h-10 flex-row items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 dark:border-white/[0.08] dark:bg-[#121212]"
      >
        <Filter
          size={14}
          color="#9CA3AF"
        />

        <Text
          numberOfLines={1}
          className="flex-1 text-xs text-gray-700 dark:text-white/70"
        >
          {selected.label}
        </Text>

        <ChevronDown
          size={14}
          color="#9CA3AF"
        />
      </Pressable>

      {open && (
        <>
          <Pressable
            onPress={() => setOpen(false)}
            className="absolute -left-[500px] -top-5 h-[500px] w-[1000px]"
          />

          <View className="absolute right-0 top-11 z-30 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-white/[0.08] dark:bg-[#1A1A1A]">
            {STATUS_FILTERS.map((item) => {
              const active = item.value === value;

              return (
                <Pressable
                  key={item.value}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className={[
                    "px-3 py-3",
                    active
                      ? "bg-yellow-50 dark:bg-[#FFD84D]/10"
                      : "bg-white dark:bg-[#1A1A1A]",
                  ].join(" ")}
                >
                  <Text
                    className={[
                      "text-xs",
                      active
                        ? "font-semibold text-yellow-700 dark:text-[#FFD84D]"
                        : "text-gray-700 dark:text-white/70",
                    ].join(" ")}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

function TransactionCard({
  transaction,
  onPress,
}: {
  transaction: Transaction;
  onPress?: () => void;
}) {
  const typeConfig = getTransactionType(transaction.type);

  const incoming = transaction.type !== "withdrawal";

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="flex-row items-start gap-3 border-b border-gray-100 p-4 dark:border-white/[0.05]"
    >
      <TypeIcon type={transaction.type} />

      <View className="min-w-0 flex-1">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-medium text-gray-800 dark:text-white"
            >
              {transaction.description || typeConfig.label}
            </Text>

            <Text
              numberOfLines={1}
              className="mt-0.5 text-[11px] text-gray-400 dark:text-white/30"
            >
              {transaction.reference}
            </Text>
          </View>

          <Text
            className={[
              "shrink-0 text-sm font-semibold",
              incoming
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-gray-800 dark:text-white",
            ].join(" ")}
          >
            {incoming ? "+" : "-"}
            {formatCurrency(
              Math.abs(Number(transaction.amount)),
              transaction.currency
            )}
          </Text>
        </View>

        <View className="mt-3 flex-row flex-wrap items-center gap-2">
          <StatusBadge status={transaction.status} />

          <Text className="text-[11px] text-gray-400 dark:text-white/25">
            {formatDate(transaction.createdAt)}
          </Text>

          <Text className="text-[11px] text-gray-300 dark:text-white/20">
            •
          </Text>

          <Text className="text-[11px] text-gray-500 dark:text-white/30">
            {typeConfig.label}
          </Text>
        </View>
      </View>

      {onPress && (
        <MoreHorizontal
          size={16}
          color="#9CA3AF"
        />
      )}
    </Pressable>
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

  const [statusFilter, setStatusFilter] = useState<
    "all" | TransactionStatus
  >("all");

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesSearch =
        !query ||
        transaction.reference?.toLowerCase().includes(query) ||
        transaction.description?.toLowerCase().includes(query) ||
        transaction.type?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        transaction.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [transactions, search, statusFilter]);

  const start =
    count === 0
      ? 0
      : (page - 1) * pageSize + 1;

  const end = Math.min(page * pageSize, count);

  return (
    <View
      className={[
        "w-full overflow-hidden rounded-2xl border border-gray-200 bg-white",
        "dark:border-white/[0.08] dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
        <Text className="text-base font-semibold text-gray-800 dark:text-white">
          Transactions
        </Text>

        <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
          Your Tribe earnings, rewards and payouts
        </Text>

        {/* Filters */}
        <View className="mt-4 flex-row items-center gap-2">
          <View className="h-10 min-w-0 flex-1 flex-row items-center rounded-xl border border-gray-300 bg-gray-50 px-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <Search
              size={15}
              color="#9CA3AF"
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search transactions"
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              className="ml-2 min-w-0 flex-1 py-0 text-xs text-gray-800 dark:text-white"
            />
          </View>

          <View className="w-36">
            <FilterDropdown
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </View>
        </View>
      </View>

      {/* Error */}
      {error && !loading && (
        <View className="items-center justify-center px-5 py-12">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-400/10">
            <XCircle
              size={20}
              color="#DC2626"
            />
          </View>

          <Text className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white">
            Unable to load transactions
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/40">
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
          {Array.from({ length: 6 }).map((_, index) => (
            <TransactionSkeleton key={index} />
          ))}
        </View>
      )}

      {/* Empty */}
      {!loading &&
        !error &&
        filteredTransactions.length === 0 && (
          <View className="items-center justify-center px-5 py-14">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-yellow-50 dark:bg-[#FFD84D]/10">
              <ArrowDownLeft
                size={24}
                color="#CA8A04"
              />
            </View>

            <Text className="mt-4 text-center text-sm font-semibold text-gray-800 dark:text-white">
              {search || statusFilter !== "all"
                ? "No matching transactions"
                : "No transactions yet"}
            </Text>

            <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/40">
              {search || statusFilter !== "all"
                ? "Try changing your search or filter."
                : "Your Tribe earnings, rewards and payouts will appear here."}
            </Text>
          </View>
        )}

      {/* Transactions */}
      {!loading &&
        !error &&
        filteredTransactions.length > 0 && (
          <View>
            {filteredTransactions.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                onPress={
                  onViewTransaction
                    ? () => onViewTransaction(transaction)
                    : undefined
                }
              />
            ))}
          </View>
        )}

      {/* Pagination */}
      {!loading && !error && count > 0 && (
        <View className="flex-row flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 dark:border-white/[0.06]">
          <Text className="text-xs text-gray-500 dark:text-white/30">
            Showing{" "}
            <Text className="text-gray-700 dark:text-white/60">
              {start}–{end}
            </Text>{" "}
            of{" "}
            <Text className="text-gray-700 dark:text-white/60">
              {count}
            </Text>{" "}
            transactions
          </Text>

          <View className="flex-row items-center gap-1.5">
            <Pressable
              disabled={!hasPrevious || !onPreviousPage}
              onPress={onPreviousPage}
              accessibilityRole="button"
              accessibilityLabel="Previous page"
              className={[
                "h-9 w-9 items-center justify-center rounded-xl border",
                "border-gray-200 bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.02]",
                hasPrevious && onPreviousPage
                  ? ""
                  : "opacity-30",
              ].join(" ")}
            >
              <ChevronLeft
                size={16}
                color="#6B7280"
              />
            </Pressable>

            <View className="h-9 min-w-9 items-center justify-center rounded-xl bg-yellow-50 px-3 dark:bg-[#FFD84D]/10">
              <Text className="text-xs font-semibold text-yellow-700 dark:text-[#FFD84D]">
                {page}
              </Text>
            </View>

            <Pressable
              disabled={!hasNext || !onNextPage}
              onPress={onNextPage}
              accessibilityRole="button"
              accessibilityLabel="Next page"
              className={[
                "h-9 w-9 items-center justify-center rounded-xl border",
                "border-gray-200 bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.02]",
                hasNext && onNextPage
                  ? ""
                  : "opacity-30",
              ].join(" ")}
            >
              <ChevronRight
                size={16}
                color="#6B7280"
              />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}