import {
  ArrowDownToLine,
  CheckCircle2,
  Clock3,
  Loader2,
  MoreHorizontal,
  XCircle,
} from "lucide-react-native";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

import type {
  Payout,
  PayoutStatus,
} from "@/utils/monetization/types/monetization";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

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
    className: string;
    color: string;
  }
> = {
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "bg-emerald-400/10",
    color: "#34d399",
  },

  pending: {
    label: "Pending",
    icon: Clock3,
    className: "bg-amber-400/10",
    color: "#fbbf24",
  },

  processing: {
    label: "Processing",
    icon: Loader2,
    className: "bg-blue-400/10",
    color: "#60a5fa",
  },

  failed: {
    label: "Failed",
    icon: XCircle,
    className: "bg-red-400/10",
    color: "#f87171",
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
      className={[
        "flex-row items-center gap-1.5",
        "self-start rounded-lg px-2.5 py-1",
        config.className,
      ].join(" ")}
    >
      {status === "processing" ? (
        <ActivityIndicator
          size={12}
          color={config.color}
        />
      ) : (
        <Icon
          size={14}
          color={config.color}
        />
      )}

      <Text
        className={[
          "text-xs font-medium",
          status === "completed"
            ? "text-emerald-400"
            : status === "pending"
              ? "text-amber-400"
              : status === "processing"
                ? "text-blue-400"
                : "text-red-400",
        ].join(" ")}
      >
        {config.label}
      </Text>
    </View>
  );
}

function PayoutIcon({
  large = false,
}: {
  large?: boolean;
}) {
  return (
    <View
      className={[
        "items-center justify-center rounded-xl",
        large
          ? "h-14 w-14 rounded-2xl bg-[#FFD84D]/10"
          : "h-10 w-10 bg-[#FFD84D]/10",
      ].join(" ")}
    >
      <ArrowDownToLine
        size={large ? 24 : 16}
        color="#FFD84D"
      />
    </View>
  );
}

function PayoutLoadingRow() {
  return (
    <View className="flex-row items-center gap-4 border-b border-white/[0.05] px-4 py-4">
      <View className="h-10 w-10 rounded-xl bg-white/[0.06]" />

      <View className="min-w-0 flex-1">
        <View className="h-3 w-28 rounded bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-40 rounded bg-white/[0.05]" />
      </View>

      <View className="items-end">
        <View className="h-3 w-20 rounded bg-white/[0.07]" />

        <View className="mt-2 h-2.5 w-14 rounded bg-white/[0.05]" />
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
  const content = (
    <View className="flex-row items-start gap-3 p-4">
      <PayoutIcon />

      <View className="min-w-0 flex-1">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-medium text-white"
            >
              Withdrawal
            </Text>

            <Text
              numberOfLines={1}
              className="mt-0.5 text-xs text-white/30"
            >
              {payout.reference}
            </Text>
          </View>

          <Text className="shrink-0 text-sm font-semibold text-white">
            {formatCurrency(
              payout.netAmount ?? payout.amount,
              payout.currency
            )}
          </Text>
        </View>

        <View className="mt-3 flex-row flex-wrap items-center gap-2">
          <StatusBadge status={payout.status} />

          <Text className="text-xs text-white/30">
            {formatDate(payout.createdAt)}
          </Text>

          {payout.bankAccount && (
            <Text
              numberOfLines={1}
              className="max-w-[130px] text-xs text-white/30"
            >
              • {payout.bankAccount.accountNumber}
            </Text>
          )}
        </View>

        {payout.bankAccount && (
          <View className="mt-3">
            <Text className="text-xs text-white/30">
              {payout.bankAccount.bankName}
            </Text>
          </View>
        )}

        {payout.fee ? (
          <Text className="mt-2 text-xs text-white/30">
            Fee{" "}
            {formatCurrency(
              payout.fee,
              payout.currency
            )}
          </Text>
        ) : null}
      </View>

      {onViewPayout && (
        <MoreHorizontal
          size={18}
          color="rgba(255,255,255,0.3)"
        />
      )}
    </View>
  );

  if (!onViewPayout) {
    return (
      <View className="border-b border-white/[0.05]">
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onViewPayout(payout)}
      className="border-b border-white/[0.05] active:bg-white/[0.025]"
      accessibilityRole="button"
      accessibilityLabel={`View payout ${payout.reference}`}
    >
      {content}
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
        "w-full overflow-hidden rounded-2xl",
        "border border-white/[0.08]",
        "bg-[#121212]",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-4">
        <View className="min-w-0 flex-1">
          <Text className="text-base font-semibold text-white">
            Payout history
          </Text>

          <Text className="mt-1 text-xs text-white/40">
            Track your Tribe withdrawals
          </Text>
        </View>

        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFD84D]/10">
          <ArrowDownToLine
            size={16}
            color="#FFD84D"
          />
        </View>
      </View>

      {/* Error */}
      {error && !loading && (
        <View className="items-center justify-center px-5 py-10">
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-red-400/10">
            <XCircle
              size={20}
              color="#f87171"
            />
          </View>

          <Text className="mt-3 text-sm font-medium text-white">
            Unable to load payouts
          </Text>

          <Text className="mt-1 max-w-sm text-center text-xs text-white/40">
            {error}
          </Text>

          {onRetry && (
            <Pressable
              onPress={onRetry}
              className="mt-4 rounded-xl bg-[#FFD84D] px-4 py-2 active:bg-[#FFE066]"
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
          {Array.from({ length: 4 }).map(
            (_, index) => (
              <PayoutLoadingRow key={index} />
            )
          )}
        </View>
      )}

      {/* Empty */}
      {!loading &&
        !error &&
        payouts.length === 0 && (
          <View className="items-center justify-center px-5 py-12">
            <PayoutIcon large />

            <Text className="mt-4 text-sm font-semibold text-white">
              No payouts yet
            </Text>

            <Text className="mt-1.5 max-w-sm text-center text-xs leading-5 text-white/40">
              Your withdrawal history will appear here
              after you make your first payout.
            </Text>
          </View>
        )}

      {/* Payout list */}
      {!loading &&
        !error &&
        payouts.length > 0 && (
          <View>
            {payouts.map((payout) => (
              <PayoutCard
                key={payout.id}
                payout={payout}
                onViewPayout={onViewPayout}
              />
            ))}
          </View>
        )}
    </View>
  );
}