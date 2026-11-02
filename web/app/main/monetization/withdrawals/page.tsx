"use client";

import { useCallback, useEffect, useState } from "react";
import AppLink from '@/components/AppLink';
import {
  ArrowLeft,
  ArrowDownToLine,
  ArrowRight,
  Clock3,
  RefreshCw,
  Wallet,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import { getPendingWithdrawals } from "@/utils/monetization/services/monetization";

import type {
  WithdrawalDetails,
} from "@/utils/monetization/types/monetization";

import WithdrawalStatusBadge from "@/components/monetization/WithdrawalStatusBadge";

function formatAmount(
  amount: string | number,
  currency: string
): string {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${amount} ${currency}`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${numericAmount.toFixed(2)} ${currency}`;
  }
}

function formatDate(dateValue: string): string {
  if (!dateValue) {
    return "Date unavailable";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<
    WithdrawalDetails[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWithdrawals = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await getPendingWithdrawals();

        setWithdrawals(response.results);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load your withdrawal requests.";

        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Back navigation */}
        <AppLink
          href="/main/monetization"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft size={18} />
          Back to monetization
        </AppLink>

        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <ArrowDownToLine size={25} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Withdrawal requests
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              View your withdrawal requests, check their status,
              and open a request to see its full details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadWithdrawals(true)}
            disabled={loading || refreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 sm:self-center"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Summary card */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03] sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Wallet size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Withdrawal requests returned
              </p>

              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : withdrawals.length}
              </p>
            </div>

            <div className="hidden items-center gap-2 rounded-xl bg-gray-100 px-3 py-2 text-xs text-gray-600 dark:bg-white/5 dark:text-gray-400 sm:flex">
              <Clock3 size={15} />
              <span>Request review: up to 7 days</span>
            </div>
          </div>
        </section>

        {/* Error state */}
        {error && (
          <section
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-500/20 dark:bg-red-500/5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              />

              <div className="flex-1">
                <h2 className="font-semibold text-red-800 dark:text-red-400">
                  Unable to load withdrawals
                </h2>

                <p className="mt-1 text-sm leading-6 text-red-700 dark:text-red-300">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => void loadWithdrawals()}
                  className="mt-3 text-sm font-semibold text-red-800 underline underline-offset-4 dark:text-red-400"
                >
                  Try again
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Loading state */}
        {loading && !error && (
          <div
            className="space-y-4"
            aria-label="Loading withdrawal requests"
            aria-live="polite"
          >
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="mb-4 h-4 w-32 rounded bg-gray-200 dark:bg-white/10" />

                <div className="mb-3 h-7 w-48 rounded bg-gray-200 dark:bg-white/10" />

                <div className="h-4 w-40 rounded bg-gray-200 dark:bg-white/10" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && withdrawals.length === 0 && (
          <section className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-white/15 dark:bg-white/[0.02] sm:py-16">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
              <Wallet size={27} />
            </div>

            <h2 className="text-lg font-bold">
              No withdrawal requests found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">
              When you submit a withdrawal request, it will appear
              here so you can follow its progress.
            </p>

            <AppLink
              href="/main/monetization"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Return to monetization
            </AppLink>
          </section>
        )}

        {/* Withdrawal list */}
        {!loading && !error && withdrawals.length > 0 && (
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                Your requests
              </h2>

              <span className="text-sm text-gray-500 dark:text-gray-400">
                {withdrawals.length}{" "}
                {withdrawals.length === 1
                  ? "request"
                  : "requests"}
              </span>
            </div>

            <div className="space-y-4">
              {withdrawals.map((withdrawal) => (
                <article
                  key={withdrawal.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-indigo-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-indigo-500/40 sm:p-6"
                >
                  {/* Amount and status */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Requested amount
                      </p>

                      <p className="mt-1 break-words text-2xl font-bold tracking-tight">
                        {formatAmount(
                          withdrawal.requested_amount,
                          withdrawal.payout_currency
                        )}
                      </p>

                      <p className="mt-2 break-all text-xs text-gray-500 dark:text-gray-400">
                        Reference: {withdrawal.reference}
                      </p>
                    </div>

                    <div className="self-start">
                      <WithdrawalStatusBadge
                        status={withdrawal.status}
                      />
                    </div>
                  </div>

                  {/* Request information */}
                  <div className="mt-5 grid gap-4 border-t border-gray-100 pt-5 dark:border-white/10 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 text-gray-400">
                        <CalendarDays size={18} />
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Request date
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {formatDate(
                            withdrawal.requested_at
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 text-gray-400">
                        <Clock3 size={18} />
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Response deadline
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {withdrawal.response_deadline
                            ? formatDate(
                                withdrawal.response_deadline
                              )
                            : "Not available"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Details link */}
                  <div className="mt-5 border-t border-gray-100 pt-4 dark:border-white/10">
                    <AppLink
                      href={`/main/monetization/withdrawals/${withdrawal.id}`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:w-auto"
                    >
                      View details
                      <ArrowRight size={16} />
                    </AppLink>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Review information */}
        <div className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5 sm:p-5">
          <div className="flex items-start gap-3">
            <Clock3
              size={20}
              className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400"
            />

            <div>
              <h3 className="text-sm font-semibold text-indigo-900 dark:text-indigo-300">
                About withdrawal requests
              </h3>

              <p className="mt-1 text-sm leading-6 text-indigo-800 dark:text-indigo-200/80">
                Tribe aims to respond to withdrawal requests
                within seven days. A submitted request does not
                mean payment has been completed. Check the request
                details for the latest status.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}