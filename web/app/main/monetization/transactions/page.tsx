"use client";

import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Coins,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { useNavigation } from "@/utils/useNavigation";

import MonetizationHeader from "@/components/monetization/MonetizationHeader";
import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useTransactions } from "@/hooks/monetization/useTransactions";

export default function TransactionsPage() {
  const { push, back } = useNavigation();

  const {
    currency,
  } = useMonetization();
  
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
    return (
      transaction.currency ??
      "NGN"
    );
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
    return (
      transaction.status ??
      "completed"
    );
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
    const type = String(
      getType(transaction)
    ).toLowerCase();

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
      return new Intl.DateTimeFormat(
        "en-NG",
        {
          dateStyle: "medium",
          timeStyle: "short",
        }
      ).format(new Date(value));
    } catch {
      return value;
    }
  }

  return (
    <main className="min-h-screen bg-gray-200 dark:bg-[#0D0D0D] text-gray-700 dark:text-white">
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
          push(
            "/main/monetization/wallet"
          )
        }
        onSettings={() =>
          push(
            "/main/monetization/settings"
          )
        }
        onCoins={() =>
          push("/main/coins")
        }
      />

      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">

        {/* Page header */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-700 dark:text-white">
              Transaction history
            </h2>

            <p className="mt-1 text-xs text-gray-600 dark:text-white/30">
              {count.toLocaleString()}{" "}
              transaction
              {count === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => refresh()}
            disabled={loading}
            className="flex h-9 w-fit items-center gap-2 rounded-lg border border-white/[0.07] bg-indigo-400 dark:bg-white/[0.025] px-3 text-[10px] font-semibold text-gray-700 dark:text-white/50 transition dark:hover:bg-white/[0.05] dark:hover:text-white disabled:opacity-40"
          >
            <RefreshCw
              className={[
                "h-3.5 w-3.5",
                loading
                  ? "animate-spin"
                  : "",
              ].join(" ")}
            />

            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-400/10 bg-red-400/[0.04] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <CircleHelp className="h-4 w-4 shrink-0 text-red-400" />

              <p className="text-xs text-red-400 dark:text-red-300">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => refresh()}
              className="shrink-0 text-[10px] font-semibold text-red-400"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515]">
            <div className="divide-y divide-white/[0.05]">
              {Array.from({
                length: 6,
              }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-4"
                >
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-white/[0.06]" />

                  <div className="flex-1">
                    <div className="h-3 w-32 animate-pulse rounded bg-white/[0.06]" />

                    <div className="mt-2 h-2.5 w-48 animate-pulse rounded bg-white/[0.04]" />
                  </div>

                  <div className="h-3 w-20 animate-pulse rounded bg-white/[0.06]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          transactions.length === 0 && (
            <div className="rounded-2xl border border-white/[0.07] bg-gray-300 dark:bg-[#151515] px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/5 dark:bg-[#FFD84D]/10">
                <Wallet
                  className="h-5 w-5 text-[#FFD84D]"
                />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-gray-700 dark:text-white">
                No transactions yet
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-gray-600 dark:text-white/30">
                Your creator earnings, rewards and
                payouts will appear here once there
                is activity on your account.
              </p>
            </div>
          )}

        {/* Desktop transaction table */}
        {!loading &&
          transactions.length > 0 && (
            <div className="hidden overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151515] md:block">
              <div className="grid grid-cols-[minmax(220px,1.5fr)_140px_140px_150px] gap-4 border-b border-white/[0.06] px-5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-white/25">
                  Transaction
                </p>

                <p className="text-[9px] font-semibold uppercase tracking-wider text-white/25">
                  Type
                </p>

                <p className="text-[9px] font-semibold uppercase tracking-wider text-white/25">
                  Status
                </p>

                <p className="text-right text-[9px] font-semibold uppercase tracking-wider text-white/25">
                  Amount
                </p>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {transactions.map(
                  (transaction: any) => {
                    const debit =
                      isDebit(transaction);

                    const amount =
                      getAmount(
                        transaction
                      );

                    const status =
                      String(
                        getStatus(
                          transaction
                        )
                      ).toLowerCase();

                    return (
                      <div
                        key={
                          transaction.id ??
                          transaction.clientId ??
                          transaction.client_id ??
                          Math.random()
                        }
                        className="grid grid-cols-[minmax(220px,1.5fr)_140px_140px_150px] items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <TransactionIcon
                            debit={debit}
                          />

                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {getSource(
                                transaction
                              ) ||
                                getType(
                                  transaction
                                )}
                            </p>

                            <p className="mt-1 truncate text-[10px] text-white/25">
                              {formatDate(
                                getDate(
                                  transaction
                                )
                              )}
                            </p>
                          </div>
                        </div>

                        <p className="text-[10px] capitalize text-white/45">
                          {getType(
                            transaction
                          )}
                        </p>

                        <StatusBadge
                          status={status}
                        />

                        <p
                          className={[
                            "text-right text-xs font-bold",
                            debit
                              ? "text-red-400"
                              : "text-emerald-400",
                          ].join(" ")}
                        >
                          {debit ? "-" : "+"}
                          {formatMoney(
                            amount,
                            getCurrency(
                              transaction
                            )
                          )}
                        </p>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

        {/* Mobile transaction cards */}
        {!loading &&
          transactions.length > 0 && (
            <div className="space-y-2 md:hidden">
              {transactions.map(
                (transaction: any) => {
                  const debit =
                    isDebit(transaction);

                  const amount =
                    getAmount(
                      transaction
                    );

                  const status =
                    String(
                      getStatus(
                        transaction
                      )
                    ).toLowerCase();

                  return (
                    <div
                      key={
                        transaction.id ??
                        transaction.clientId ??
                        transaction.client_id ??
                        Math.random()
                      }
                      className="rounded-2xl border border-white/[0.07] bg-[#151515] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <TransactionIcon
                            debit={debit}
                          />

                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {getSource(
                                transaction
                              ) ||
                                getType(
                                  transaction
                                )}
                            </p>

                            <p className="mt-1 text-[10px] capitalize text-white/25">
                              {getType(
                                transaction
                              )}
                            </p>
                          </div>
                        </div>

                        <p
                          className={[
                            "shrink-0 text-xs font-bold",
                            debit
                              ? "text-red-400"
                              : "text-emerald-400",
                          ].join(" ")}
                        >
                          {debit ? "-" : "+"}
                          {formatMoney(
                            amount,
                            getCurrency(
                              transaction
                            )
                          )}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
                        <p className="text-[10px] text-white/25">
                          {formatDate(
                            getDate(
                              transaction
                            )
                          )}
                        </p>

                        <StatusBadge
                          status={status}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}

        {/* Pagination */}
        {!loading &&
          transactions.length > 0 && (
            <div className="mt-5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#151515] px-4 py-3">
              <p className="text-[10px] text-white/25">
                Page {page}
                {count > 0 && (
                  <>
                    {" "}
                    ·{" "}
                    {Math.min(
                      (page - 1) *
                        pageSize +
                        1,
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
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={previousPage}
                  disabled={
                    !hasPrevious ||
                    loading
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-white/40 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <span className="px-2 text-[10px] font-semibold text-white/50">
                  {page}
                </span>

                <button
                  type="button"
                  onClick={nextPage}
                  disabled={
                    !hasNext ||
                    loading
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-white/40 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

        <div className="h-8" />
      </div>
    </main>
  );
}

function TransactionIcon({
  debit,
}: {
  debit: boolean;
}) {
  return (
    <div
      className={[
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
        debit
          ? "bg-red-400/10"
          : "bg-emerald-400/10",
      ].join(" ")}
    >
      {debit ? (
        <ArrowDownToLine className="h-4 w-4 text-red-400" />
      ) : (
        <ArrowUpRight className="h-4 w-4 text-emerald-400" />
      )}
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized =
    status.toLowerCase();

  const completed =
    normalized === "completed" ||
    normalized === "success" ||
    normalized === "successful";

  const pending =
    normalized === "pending" ||
    normalized === "processing";

  return (
    <span
      className={[
        "inline-flex w-fit rounded-full px-2 py-1 text-[9px] font-semibold capitalize",
        completed
          ? "bg-emerald-400/10 text-emerald-400"
          : pending
          ? "bg-yellow-400/10 text-yellow-400"
          : "bg-red-400/10 text-red-400",
      ].join(" ")}
    >
      {status}
    </span>
  );
}