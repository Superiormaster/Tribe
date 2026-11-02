"use client";

import { useCallback, useEffect, useState } from "react";
import AppLink from '@/components/AppLink';
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Wallet,
  Building2,
  CalendarDays,
  ReceiptText,
  CircleHelp,
  XCircle,
  History,
} from "lucide-react";

import { getWithdrawalById } from "@/utils/monetization/services/monetization";

import type {
  WithdrawalDetails,
  WithdrawalStatus,
} from "@/utils/monetization/types/monetization";

import WithdrawalStatusBadge from "@/components/monetization/WithdrawalStatusBadge";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatAmount(
  amount: string | number,
  currency: string
): string {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return `${amount} ${currency}`;
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function isTerminalStatus(status: WithdrawalStatus): boolean {
  return [
    "completed",
    "rejected",
    "failed",
    "cancelled",
  ].includes(status);
}

function getStatusMessage(status: WithdrawalStatus): string {
  switch (status) {
    case "pending":
      return "Your withdrawal request has been submitted and is awaiting review.";

    case "under_review":
      return "Your withdrawal request is being reviewed by the Tribe team.";

    case "approved":
      return "Your withdrawal request has been approved. Payment may still need to be processed.";

    case "processing":
      return "Your withdrawal is being processed. Check this page for updates.";

    case "completed":
      return "This withdrawal has been marked as completed.";

    case "rejected":
      return "This withdrawal request was rejected. Check the reason below if one was provided.";

    case "failed":
      return "The withdrawal could not be completed. Check the reason below if one was provided.";

    case "cancelled":
      return "This withdrawal request has been cancelled.";

    default:
      return "Check this page for the latest withdrawal information.";
  }
}

/* -------------------------------------------------------------------------- */
/* Countdown                                                                  */
/* -------------------------------------------------------------------------- */

interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calculateCountdown(
  deadline: string,
  now: number
): CountdownValue | null {
  const deadlineTime = new Date(deadline).getTime();

  if (!Number.isFinite(deadlineTime)) {
    return null;
  }

  const difference = Math.max(0, deadlineTime - now);
  const totalSeconds = Math.floor(difference / 1000);

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    expired: difference === 0,
  };
}

function CountdownUnit({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-indigo-200 bg-white px-2 py-3 text-center dark:border-indigo-500/20 dark:bg-black/20 sm:px-3 sm:py-4">
      <p className="text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-3xl">
        {String(value).padStart(2, "0")}
      </p>

      <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 sm:text-xs">
        {label}
      </p>
    </div>
  );
}

function WithdrawalCountdown({
  deadline,
  status,
}: {
  deadline: string | null;
  status: WithdrawalStatus;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());

    if (isTerminalStatus(status)) {
      return;
    }

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [status]);

  if (isTerminalStatus(status)) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 shrink-0 text-gray-500" size={21} />

          <div>
            <h3 className="font-semibold">
              Withdrawal request closed
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
              This request has reached a final status. The review
              countdown is no longer active.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!deadline) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <div className="flex items-start gap-3">
          <CircleHelp
            className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
            size={21}
          />

          <div>
            <h3 className="font-semibold text-amber-900 dark:text-amber-300">
              Deadline unavailable
            </h3>

            <p className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200/80">
              Tribe has not provided a response deadline for this
              request. The countdown cannot be calculated yet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (now === null) {
    return (
      <div className="animate-pulse rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/5">
        <div className="h-5 w-40 rounded bg-indigo-200 dark:bg-white/10" />
        <div className="mt-4 h-20 rounded-xl bg-indigo-100 dark:bg-white/5" />
      </div>
    );
  }

  const countdown = calculateCountdown(deadline, now);

  if (!countdown) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <h3 className="font-semibold text-amber-900 dark:text-amber-300">
          Invalid response deadline
        </h3>

        <p className="mt-1 text-sm text-amber-800 dark:text-amber-200/80">
          The response deadline returned by the server could not
          be read.
        </p>
      </div>
    );
  }

  if (countdown.expired) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
        <div className="flex items-start gap-3">
          <Clock3
            size={22}
            className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
          />

          <div>
            <h3 className="font-semibold text-amber-900 dark:text-amber-300">
              Response deadline reached
            </h3>

            <p className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200/80">
              The response deadline has passed. This does not
              automatically mean your withdrawal has been rejected
              or paid. Contact Tribe support if your request still
              needs attention.
            </p>

            <p className="mt-2 text-xs text-amber-800 dark:text-amber-200/80">
              Deadline: {formatDate(deadline)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-500/20 dark:bg-indigo-500/5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Clock3 size={21} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-indigo-950 dark:text-indigo-200">
            Response countdown
          </h2>

          <p className="mt-1 text-sm leading-6 text-indigo-900/80 dark:text-indigo-200/75">
            Tribe aims to respond to your request by the deadline
            below.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
        <CountdownUnit
          value={countdown.days}
          label="Days"
        />

        <CountdownUnit
          value={countdown.hours}
          label="Hours"
        />

        <CountdownUnit
          value={countdown.minutes}
          label="Minutes"
        />

        <CountdownUnit
          value={countdown.seconds}
          label="Seconds"
        />
      </div>

      <p className="mt-4 text-xs leading-5 text-indigo-900/75 dark:text-indigo-200/75">
        Response deadline: {formatDate(deadline)}
      </p>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail sections                                                            */
/* -------------------------------------------------------------------------- */

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
      <span className="text-sm text-gray-500 dark:text-gray-400">
        {label}
      </span>

      <span className="break-words text-sm font-medium sm:max-w-[65%] sm:text-right">
        {value || "Not available"}
      </span>
    </div>
  );
}

function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03] sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300">
          {icon}
        </div>

        <h2 className="text-lg font-bold">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function WithdrawalDetailsPage() {
  const params = useParams<{ id: string }>();
  const withdrawalId = params.id;

  const [withdrawal, setWithdrawal] =
    useState<WithdrawalDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWithdrawal = useCallback(
    async (isRefresh = false) => {
      if (!withdrawalId) {
        setError("A withdrawal ID was not provided.");
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const result = await getWithdrawalById(withdrawalId);

        setWithdrawal(result);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load this withdrawal."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [withdrawalId]
  );

  useEffect(() => {
    void loadWithdrawal();
  }, [loadWithdrawal]);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <AppLink
          href="/main/monetization/withdrawals"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft size={18} />
          Back to withdrawals
        </AppLink>

        {/* Header */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Withdrawal details
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
              Review your request, payment destination, and status
              history.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadWithdrawal(true)}
            disabled={loading || refreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 sm:self-center"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-5" aria-live="polite">
            <div className="h-52 animate-pulse rounded-2xl bg-gray-200 dark:bg-white/5" />
            <div className="h-44 animate-pulse rounded-2xl bg-gray-200 dark:bg-white/5" />
            <div className="h-52 animate-pulse rounded-2xl bg-gray-200 dark:bg-white/5" />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-500/20 dark:bg-red-500/5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                size={21}
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              />

              <div className="flex-1">
                <h2 className="font-bold text-red-800 dark:text-red-400">
                  Unable to load withdrawal
                </h2>

                <p className="mt-2 text-sm leading-6 text-red-700 dark:text-red-300">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => void loadWithdrawal()}
                  className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Try again
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Withdrawal details */}
        {!loading && !error && withdrawal && (
          <div className="space-y-5">
            {/* Main summary */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03] sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Withdrawal amount
                  </p>

                  <p className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-4xl">
                    {formatAmount(
                      withdrawal.requested_amount,
                      withdrawal.payout_currency
                    )}
                  </p>

                  <p className="mt-3 break-all text-sm text-gray-500 dark:text-gray-400">
                    Reference: {withdrawal.reference}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                    Withdrawal ID: {withdrawal.id}
                  </p>
                </div>

                <div className="self-start">
                  <WithdrawalStatusBadge
                    status={withdrawal.status}
                  />
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-white/[0.04]">
                <p className="text-sm leading-6 text-gray-700 dark:text-gray-300">
                  {getStatusMessage(withdrawal.status)}
                </p>
              </div>

              {withdrawal.failure_reason && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/5">
                  <p className="text-sm font-semibold text-red-800 dark:text-red-400">
                    Reason provided
                  </p>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-red-700 dark:text-red-300">
                    {withdrawal.failure_reason}
                  </p>
                </div>
              )}
            </section>

            {/* Countdown */}
            <WithdrawalCountdown
              deadline={withdrawal.response_deadline}
              status={withdrawal.status}
            />

            {/* Bank account */}
            <SectionCard
              title="Bank account"
              icon={<Building2 size={21} />}
            >
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                <DetailRow
                  label="Account name"
                  value={withdrawal.bank_account.account_name}
                />

                <DetailRow
                  label="Bank"
                  value={withdrawal.bank_account.bank_name}
                />

                <DetailRow
                  label="Account number"
                  value={
                    withdrawal.bank_account.masked_account_number ??
                    withdrawal.bank_account.account_number
                  }
                />

                <DetailRow
                  label="Account currency"
                  value={
                    withdrawal.bank_account.currency ??
                    "Not specified"
                  }
                />

                <DetailRow
                  label="Country"
                  value={withdrawal.bank_account.country}
                />

                <DetailRow
                  label="Verification"
                  value={
                    withdrawal.bank_account.is_verified
                      ? "Verified"
                      : formatStatusLabel(
                          withdrawal.bank_account.verification_status
                        )
                  }
                />
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.04]">
                <ShieldCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
                />

                <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">
                  Your withdrawal is associated with the bank account
                  recorded for this request. If the account details
                  look incorrect, contact Tribe support.
                </p>
              </div>
            </SectionCard>

            {/* Timeline */}
            <SectionCard
              title="Request timeline"
              icon={<CalendarDays size={21} />}
            >
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                <DetailRow
                  label="Requested"
                  value={formatDate(withdrawal.requested_at)}
                />

                <DetailRow
                  label="Approved"
                  value={formatDate(withdrawal.approved_at)}
                />

                <DetailRow
                  label="Rejected"
                  value={formatDate(withdrawal.rejected_at)}
                />

                <DetailRow
                  label="Processing started"
                  value={formatDate(withdrawal.processed_at)}
                />

                <DetailRow
                  label="Completed"
                  value={formatDate(withdrawal.completed_at)}
                />

                <DetailRow
                  label="Response deadline"
                  value={formatDate(withdrawal.response_deadline)}
                />
              </div>
            </SectionCard>

            {/* Ledger transactions */}
            <SectionCard
              title="Wallet transactions"
              icon={<ReceiptText size={21} />}
            >
              {withdrawal.transactions.length === 0 ? (
                <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                  No wallet transactions are attached to this
                  withdrawal yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {withdrawal.transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="rounded-xl border border-gray-200 p-4 dark:border-white/10"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-semibold">
                            {formatStatusLabel(
                              transaction.transaction_type
                            )}
                          </p>

                          <p className="mt-1 break-all text-xs text-gray-500 dark:text-gray-400">
                            {transaction.reference}
                          </p>

                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(transaction.created_at)}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="font-bold">
                            {formatAmount(
                              transaction.amount,
                              transaction.currency
                            )}
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {formatStatusLabel(transaction.status)}
                          </p>
                        </div>
                      </div>

                      {transaction.description && (
                        <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                          {transaction.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* Audit history */}
            <SectionCard
              title="Status history"
              icon={<History size={21} />}
            >
              {withdrawal.audit_history.length === 0 ? (
                <p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                  No status history is available yet.
                </p>
              ) : (
                <div className="space-y-0">
                  {withdrawal.audit_history.map(
                    (entry, index) => (
                      <div
                        key={`${entry.action}-${entry.created_at}-${index}`}
                        className="relative flex gap-3 pb-5 last:pb-0"
                      >
                        <div className="relative flex flex-col items-center">
                          <div className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            <History size={16} />
                          </div>

                          {index <
                            withdrawal.audit_history.length - 1 && (
                            <div className="absolute top-9 h-full w-px bg-gray-200 dark:bg-white/10" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 pt-1">
                          <p className="font-semibold">
                            {formatStatusLabel(entry.action)}
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(entry.created_at)}
                          </p>

                          {(entry.previous_status ||
                            entry.new_status) && (
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                              {entry.previous_status
                                ? formatStatusLabel(
                                    entry.previous_status
                                  )
                                : "Initial"}{" "}
                              <span aria-hidden="true">→</span>{" "}
                              {formatStatusLabel(
                                entry.new_status
                              )}
                            </p>
                          )}

                          {entry.reason && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-gray-400">
                              {entry.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </SectionCard>

            {/* Final note */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-start gap-3">
                {withdrawal.status === "completed" ? (
                  <CheckCircle2
                    size={21}
                    className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
                  />
                ) : withdrawal.status === "rejected" ||
                  withdrawal.status === "failed" ||
                  withdrawal.status === "cancelled" ? (
                  <XCircle
                    size={21}
                    className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
                  />
                ) : (
                  <Clock3
                    size={21}
                    className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400"
                  />
                )}

                <div>
                  <h2 className="font-semibold">
                    Need help with this withdrawal?
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">
                    Keep your withdrawal reference available when
                    contacting Tribe support. A countdown reaching
                    zero does not itself change the request status
                    or trigger a payment.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}