import {
  ArrowDownToLine,
  CheckCircle2,
  Clock3,
  Loader2,
  MoreHorizontal,
  XCircle,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  Payout,
  PayoutStatus,
} from "@/utils/monetization/types/monetization";

interface PayoutHistoryProps {
  payouts: Payout[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onViewPayout?: (payout: Payout) => void;
  className?: string;
}

const STATUS_CONFIG: Record<
  PayoutStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    color: string;
    backgroundColor: string;
  }
> = {
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    color: "#059669",
    backgroundColor: "rgba(16, 185, 129, 0.10)",
  },

  pending: {
    label: "Pending",
    icon: Clock3,
    color: "#D97706",
    backgroundColor: "rgba(245, 158, 11, 0.10)",
  },

  processing: {
    label: "Processing",
    icon: Loader2,
    color: "#2563EB",
    backgroundColor: "rgba(59, 130, 246, 0.10)",
  },

  failed: {
    label: "Failed",
    icon: XCircle,
    color: "#DC2626",
    backgroundColor: "rgba(239, 68, 68, 0.10)",
  },
};

function formatDate(date: string) {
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

function formatTime(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function StatusBadge({
  status,
}: {
  status: PayoutStatus;
}) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <View
      className="flex-row items-center self-start gap-1.5 rounded-lg px-2.5 py-1"
      style={{
        backgroundColor: config.backgroundColor,
      }}
    >
      <Icon
        size={14}
        color={config.color}
      />

      <Text
        className="text-xs font-medium"
        style={{ color: config.color }}
      >
        {config.label}
      </Text>
    </View>
  );
}

function PayoutSkeleton() {
  return (
    <View className="flex-row items-center gap-4 border-b border-gray-100 px-4 py-4 dark:border-white/[0.05]">
      <View className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-28 rounded bg-gray-200 dark:bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-40 rounded bg-gray-100 dark:bg-white/[0.05]" />
      </View>

      <View className="items-end">
        <View className="h-3 w-20 rounded bg-gray-200 dark:bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-14 rounded bg-gray-100 dark:bg-white/[0.05]" />
      </View>
    </View>
  );
}

function PayoutCard({
  payout,
  onViewPayout,
}: {
  payout: Payout;
  onViewPayout?: (payout: Payout) => void;
}) {
  const amount = formatCurrency(
    payout.netAmount ?? payout.amount,
    payout.currency
  );

  return (
    <Pressable
      onPress={() => onViewPayout?.(payout)}
      disabled={!onViewPayout}
      accessibilityRole={onViewPayout ? "button" : undefined}
      accessibilityLabel={`Withdrawal ${payout.reference}`}
      className="flex-row items-start gap-3 border-b border-gray-100 p-4 dark:border-white/[0.05]"
    >
      <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
        <ArrowDownToLine
          size={17}
          color="#CA8A04"
        />
      </View>

      <View className="min-w-0 flex-1">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-medium text-gray-800 dark:text-white"
            >
              Withdrawal
            </Text>

            <Text
              numberOfLines={1}
              className="mt-0.5 text-xs text-gray-400 dark:text-white/30"
            >
              {payout.reference}
            </Text>
          </View>

          <Text className="shrink-0 text-sm font-semibold text-gray-800 dark:text-white">
            {amount}
          </Text>
        </View>

        <View className="mt-3 flex-row flex-wrap items-center gap-2">
          <StatusBadge status={payout.status} />

          <Text className="text-xs text-gray-400 dark:text-white/30">
            {formatDate(payout.createdAt)}
          </Text>

          {payout.bankAccount && (
            <Text
              numberOfLines={1}
              className="text-xs text-gray-400 dark:text-white/30"
            >
              • {payout.bankAccount.account_number}
            </Text>
          )}
        </View>

        {payout.fee ? (
          <Text className="mt-2 text-xs text-gray-400 dark:text-white/30">
            Fee: {formatCurrency(payout.fee, payout.currency)}
          </Text>
        ) : null}

        {payout.bankAccount && (
          <View className="mt-2">
            <Text
              numberOfLines={1}
              className="text-xs text-gray-500 dark:text-white/50"
            >
              {payout.bankAccount.bank_name}
            </Text>
          </View>
        )}

        <Text className="mt-1 text-xs text-gray-400 dark:text-white/30">
          {formatTime(payout.createdAt)}
        </Text>
      </View>

      {onViewPayout && (
        <View className="pt-1">
          <MoreHorizontal
            size={18}
            color="#9CA3AF"
          />
        </View>
      )}
    </Pressable>
  );
}

export default function PayoutHistory({
  payouts,
  loading = false,
  error = null,
  onRetry,
  onViewPayout,
  className = "",
}: PayoutHistoryProps) {
  return (
    <View
      className={[
        "w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-white/[0.07]">
        <View className="flex-1">
          <Text className="text-base font-semibold text-gray-800 dark:text-white">
            Payout history
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-white/40">
            Track your Tribe withdrawals
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-xl bg-yellow-50 dark:bg-[#FFD84D]/10">
          <ArrowDownToLine
            size={17}
            color="#CA8A04"
          />
        </View>
      </View>

      {/* Error */}
      {error && !loading && (
        <View className="items-center justify-center px-5 py-10">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-red-50 dark:bg-red-400/10">
            <XCircle
              size={21}
              color="#DC2626"
            />
          </View>

          <Text className="mt-3 text-center text-sm font-medium text-gray-800 dark:text-white">
            Unable to load payouts
          </Text>

          <Text className="mt-1 text-center text-xs text-gray-500 dark:text-white/40">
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
          {Array.from({ length: 4 }).map((_, index) => (
            <PayoutSkeleton key={index} />
          ))}
        </View>
      )}

      {/* Empty */}
      {!loading && !error && payouts.length === 0 && (
        <View className="items-center justify-center px-5 py-12">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-yellow-50 dark:bg-[#FFD84D]/10">
            <ArrowDownToLine
              size={25}
              color="#CA8A04"
            />
          </View>

          <Text className="mt-4 text-sm font-semibold text-gray-800 dark:text-white">
            No payouts yet
          </Text>

          <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-gray-500 dark:text-white/40">
            Your withdrawal history will appear here after you make your first payout.
          </Text>
        </View>
      )}

      {/* Payout list */}
      {!loading && !error && payouts.length > 0 && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {payouts.map((payout) => (
            <PayoutCard
              key={payout.id}
              payout={payout}
              onViewPayout={onViewPayout}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}