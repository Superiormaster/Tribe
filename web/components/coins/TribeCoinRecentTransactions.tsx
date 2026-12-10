"use client";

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
} from "lucide-react";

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

function getTransactionIcon(transaction: TribeCoinTransaction) {
  switch (transaction.transaction_type) {
    case "reward":
      return <Gift size={17} />;
  
    case "earnings":
      return <Gift size={17} />;

    case "purchase":
      return <ShoppingBag size={17} />;

    case "refund":
      return <Undo2 size={17} />;

    case "withdrawal":
      return <Wallet size={17} />;

    case "reversal":
      return <RefreshCw size={17} />;

    case "gift":
      return transaction.direction === "credit" ? (
        <ArrowDownLeft size={17} />
      ) : (
        <ArrowUpRight size={17} />
      );

    case "spend":
    default:
      return transaction.direction === "credit" ? (
        <ArrowDownLeft size={17} />
      ) : (
        <ArrowUpRight size={17} />
      );
  }
}

function getTransactionLabel(transaction: TribeCoinTransaction) {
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

export default function TribeCoinRecentTransactions({
  transactions,
  loading = false,
  limit = 5,
  onViewAll,
}: TribeCoinRecentTransactionsProps) {
  const recentTransactions = transactions.slice(0, limit);

  return (
    <section className="mt-5 rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4 sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <History size={17} className="text-indigo-400" />

            <h2 className="text-sm font-semibold text-gray-700 dark:text-white">
              Recent transactions
            </h2>
          </div>

          <p className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
            Your latest TRBC activity
          </p>
        </div>

        {onViewAll && transactions.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-[11px] font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            View all
          </button>
        )}
      </div>

      {loading ? (
        <div className="divide-y divide-white/[0.05]">
          {Array.from({ length: Math.min(limit, 4) }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 px-4 py-4 sm:px-5"
            >
              <div className="h-9 w-9 animate-pulse rounded-lg bg-white/[0.06]" />

              <div className="flex-1">
                <div className="h-3 w-32 animate-pulse rounded bg-white/[0.06]" />
                <div className="mt-2 h-2.5 w-20 animate-pulse rounded bg-white/[0.04]" />
              </div>

              <div className="h-3 w-16 animate-pulse rounded bg-white/[0.06]" />
            </div>
          ))}
        </div>
      ) : recentTransactions.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <Clock3
            size={22}
            className="mx-auto text-gray-800 dark:text-white/20"
          />

          <p className="mt-3 text-xs font-medium text-gray-700 dark:text-white/60">
            No TRBC transactions yet
          </p>

          <p className="mt-1 text-[11px] leading-5 text-gray-600 dark:text-white/30">
            Your rewards, purchases and spending activity
            will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.05]">
          {recentTransactions.map((transaction) => {
            const isCredit =
              transaction.direction === "credit";

            return (
              <div
                key={transaction.id}
                className="flex items-center gap-3 px-4 py-4 sm:px-5"
              >
                <div
                  className={[
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    isCredit
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-indigo-100 dark:bg-white/[0.05] text-gray-700 dark:text-white/50",
                  ].join(" ")}
                >
                  {getTransactionIcon(transaction)}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-gray-700 dark:text-white/75">
                    {getTransactionLabel(transaction)}
                  </p>

                  <p className="mt-1 text-[10px] text-gray-600 dark:text-white/25">
                    {transaction.source_display ||
                      transaction.source}{" "}
                    · {formatDate(transaction.created_at)}
                  </p>
                </div>

                <div
                  className={[
                    "shrink-0 text-xs font-semibold",
                    isCredit
                      ? "text-emerald-400"
                      : "text-gray-700 dark:text-white/65",
                  ].join(" ")}
                >
                  {isCredit ? "+" : "-"}
                  {formatAmount(transaction.amount)} TRBC
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}