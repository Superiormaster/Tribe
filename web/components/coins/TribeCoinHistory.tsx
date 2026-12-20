"use client";

import React from "react";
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
} from "lucide-react";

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

    case "spend":
    default:
      return transaction.direction === "credit" ? (
        <ArrowDownLeft size={17} />
      ) : (
        <ArrowUpRight size={17} />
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

function getIconClass(transaction: TribeCoinTransaction) {
  if (transaction.direction === "credit") {
    return "bg-emerald-500/10 text-emerald-400";
  }

  return "bg-indigo-100 dark:bg-white/[0.05] text-gray-700 dark:text-white/50";
}

function getAmountClass(transaction: TribeCoinTransaction) {
  if (transaction.direction === "credit") {
    return "text-emerald-400";
  }

  return "text-gray-700 dark:text-white/65";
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
  pageSize = 10,
  
  hasNextPage = false,
  hasPreviousPage = false,
  
  onPageChange,
}: TribeCoinHistoryProps) {
  const [filter, setFilter] =
    React.useState<Filter>("all");
  
  const [selectedTransaction, setSelectedTransaction] =
  React.useState<TribeCoinTransaction | null>(null);

  const filteredTransactions =
    filter === "all"
      ? transactions
      : transactions.filter(
          (transaction) =>
            transaction.transaction_type === filter
        );

  return (
    <section className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.02] text-gray-700 dark:text-white/50 transition hover:bg-white/[0.05] hover:text-white"
              aria-label="Go back"
            >
              <ArrowLeft size={17} />
            </button>
          )}

          <div>
            <div className="flex items-center gap-2">
              <History
                size={18}
                className="text-indigo-400"
              />

              <h1 className="text-base font-semibold text-gray-700 dark:text-white">
                TRBC History
              </h1>
            </div>

            <p className="mt-1 text-[11px] text-gray-600 dark:text-white/30">
              Complete Tribe Coin activity
            </p>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="flex h-9 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 text-[11px] font-medium text-gray-700 dark:text-white/50 transition hover:bg-white/[0.05] dark:hover:text-white disabled:opacity-40"
          >
            <RefreshCw
              size={14}
              className={
                refreshing ? "animate-spin" : ""
              }
            />

            Refresh
          </button>
        )}
      </div>

      <div className="mb-4 overflow-x-auto">
        <div className="flex min-w-max gap-2">
          {filters.map((item) => {
            const active = filter === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={[
                  "rounded-lg px-3 py-2 text-[11px] font-medium transition",
                  active
                    ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                    : "bg-white/[0.03] text-gray-700 dark:text-white/35 dark:hover:bg-white/[0.05] dark:hover:text-white/60",
                ].join(" ")}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white dark:bg-[#111111]">
        {loading ? (
          <div className="divide-y divide-white/[0.05]">
            {Array.from({ length: 6 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 px-4 py-4 sm:px-5"
                >
                  <div className="h-10 w-10 animate-pulse rounded-lg bg-white/[0.06]" />

                  <div className="flex-1">
                    <div className="h-3 w-40 animate-pulse rounded bg-white/[0.06]" />
                    <div className="mt-2 h-2.5 w-28 animate-pulse rounded bg-white/[0.04]" />
                  </div>

                  <div className="h-3 w-20 animate-pulse rounded bg-white/[0.06]" />
                </div>
              )
            )}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Clock3
              size={25}
              className="mx-auto text-gray-700 dark:text-white/15"
            />

            <p className="mt-3 text-xs font-medium text-gray-700 dark:text-white/60">
              No transactions found
            </p>

            <p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-gray-600 dark:text-white/30">
              {filter === "all"
                ? "Your Tribe Coin activity will appear here."
                : `You don't have any ${filters
                    .find((item) => item.id === filter)
                    ?.label.toLowerCase()} transactions yet.`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {filteredTransactions.map(
              (transaction) => {
                const isCredit =
                  transaction.direction === "credit";

                return (
                  <button
                    key={transaction.id}
                    type="button"
                    onClick={() => setSelectedTransaction(transaction)}
                    className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-white/[0.03] sm:px-5"
                  >
                    <div
                      className={[
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        getIconClass(transaction),
                      ].join(" ")}
                    >
                      {getIcon(transaction)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-gray-700 dark:text-white/80">
                        {getLabel(transaction)}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-gray-600 dark:text-white/25">
                        <span>
                          {transaction.source_display ||
                            transaction.source}
                        </span>

                        <span>•</span>

                        <span>
                          {transaction.balance_type_display ||
                            transaction.balance_type}
                        </span>

                        <span>•</span>

                        <span>
                          {formatDate(
                            transaction.created_at
                          )}
                        </span>
                      </div>

                      {transaction.reference && (
                        <p className="mt-1 truncate text-[9px] text-gray-500 dark:text-white/15">
                          {transaction.reference}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={[
                          "text-xs font-semibold",
                          getAmountClass(transaction),
                        ].join(" ")}
                      >
                        {isCredit ? "+" : "-"}
                        {formatAmount(
                          transaction.amount
                        )}{" "}
                        TRBC
                      </p>

                      <p className="mt-1 text-[9px] text-white/20">
                        {transaction.direction_display ||
                          transaction.direction}
                      </p>
                    </div>
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>
  
      {/* PAGINATION */}

      {!loading && totalTransactions > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.07] dark:bg-[#111111] sm:flex-row sm:items-center sm:justify-between">
      
          <p className="text-[11px] text-gray-600 dark:text-white/40">
            Showing{" "}
            <span className="font-semibold text-gray-800 dark:text-white/80">
              {(currentPage - 1) * pageSize + 1}
            </span>
            {" – "}
            <span className="font-semibold text-gray-800 dark:text-white/80">
              {Math.min(currentPage * pageSize, totalTransactions)}
            </span>
            {" of "}
            <span className="font-semibold text-gray-800 dark:text-white/80">
              {totalTransactions}
            </span>
            {" transactions"}
          </p>
      
          <div className="flex items-center gap-2">
      
            <button
              type="button"
              disabled={!hasPreviousPage || loading}
              onClick={() => onPageChange?.(currentPage - 1)}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-[11px] font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-white/60 dark:hover:bg-white/[0.07]"
            >
              Previous
            </button>
      
            <span className="min-w-[75px] text-center text-[11px] font-medium text-gray-700 dark:text-white/60">
              {currentPage} / {Math.max(totalPages, 1)}
            </span>
      
            <button
              type="button"
              disabled={!hasNextPage || loading}
              onClick={() => onPageChange?.(currentPage + 1)}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-[11px] font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-white/60 dark:hover:bg-white/[0.07]"
            >
              Next
            </button>
      
          </div>
        </div>
      )}

      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
    </section>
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
    : (
        transaction.transaction_type_display ||
        transaction.transaction_type
      );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-detail-title"
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-white/[0.08] bg-white dark:bg-[#111111] shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className={[
                "flex h-10 w-10 items-center justify-center rounded-xl",
                isCredit
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-indigo-100 dark:bg-white/[0.05] text-gray-800 dark:text-white/50",
              ].join(" ")}
            >
              {isGift ? (
                <Gift size={18} />
              ) : (
                <History size={18} />
              )}
            </div>

            <div>
              <h2
                id="transaction-detail-title"
                className="text-sm font-semibold text-gray-700 dark:text-white"
              >
                {title}
              </h2>

              <p className="mt-0.5 text-[10px] text-gray-600 dark:text-white/30">
                Transaction #{transaction.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-white/40 transition dark:hover:bg-white/[0.05] dark:hover:text-white"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Amount */}
          <div className="rounded-2xl border border-white/[0.07] bg-gray-200 dark:bg-white/[0.02] p-5 text-center">
            <p className="text-[10px] font-medium uppercase tracking-wider text-gray-700 dark:text-white/30">
              Amount
            </p>

            <p
              className={[
                "mt-2 text-3xl font-black",
                isCredit
                  ? "text-emerald-400"
                  : "text-gray-700 dark:text-white/80",
              ].join(" ")}
            >
              {isCredit ? "+" : "-"}
              {formatAmount(transaction.amount)} TRBC
            </p>
          </div>

          {/* Gift counterparty */}
          {isGift && transaction.counterparty_name && (
            <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.04] p-4">
              <p className="text-[10px] uppercase tracking-wider text-gray-600 dark:text-white/30">
                {counterpartyLabel}
              </p>

              <p className="mt-1 text-sm font-semibold text-gray-700 dark:text-white">
                {transaction.counterparty_name}
              </p>

              {transaction.counterparty_username && (
                <p className="mt-1 text-xs text-indigo-500 dark:text-indigo-400">
                  @{transaction.counterparty_username}
                </p>
              )}
            </div>
          )}

          {/* Gift message */}
          {isGift && transaction.gift_message && (
            <div className="p-2 rounded-xl dark:bg-white/[0.02] bg-gray-200">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-700 dark:text-white/30">
                Message
              </p>

              <div className="rounded-xl bg-white/[0.03] p-4">
                <p className="text-sm leading-6 text-gray-600 dark:text-white/70">
                  {transaction.gift_message}
                </p>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="overflow-hidden rounded-2xl border border-gray-500 dark:border-white/[0.07]">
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
          </div>

          {/* Description */}
          {transaction.description && (
            <div className="dark:bg-white/[0.02] rounded-xl p-2 bg-gray-100">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-700 dark:text-white/30">
                Description
              </p>

              <p className="text-xs leading-5 text-gray-600 dark:text-white/50">
                {transaction.description}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-11 w-full rounded-xl bg-white/[0.06] text-xs font-semibold text-white/70 transition hover:bg-white/[0.09] hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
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
    <div className="flex items-start justify-between gap-5 border-b border-gray-400 dark:border-white/[0.05] px-4 py-3 last:border-b-0">
      <span className="shrink-0 text-[10px] text-gray-700 dark:text-white/30">
        {label}
      </span>

      <span
        className={[
          "break-all text-right text-[11px] font-medium text-gray-600 dark:text-white/65",
          mono ? "font-mono text-[10px]" : "",
        ].join(" ")}
      >
        {value}
      </span>
    </div>
  );
}