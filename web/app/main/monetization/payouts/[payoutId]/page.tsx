"use client";

import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useNavigation } from "@/utils/useNavigation";

import { getPayoutById } from "@/utils/monetization/services/monetization";

import type {
  Payout,
  PayoutStatus,
} from "@/utils/monetization/types/monetization";

const statusStyles: Record<
  PayoutStatus,
  {
    label: string;
    className: string;
    icon: typeof Clock3;
  }
> = {
  pending: {
    label: "Pending",
    className:
      "bg-amber-500/10 text-amber-500 border-amber-500/20",
    icon: Clock3,
  },
  processing: {
    label: "Processing",
    className:
      "bg-blue-500/10 text-blue-500 border-blue-500/20",
    icon: RefreshCw,
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className:
      "bg-red-500/10 text-red-500 border-red-500/20",
    icon: XCircle,
  },
};

function formatMoney(
  amount: number | null | undefined,
  currency?: string
) {
  if (amount == null || !Number.isFinite(Number(amount))) {
    return "—";
  }

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${currency ?? ""}`.trim();
  }
}

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] py-3 last:border-0">
      <span className="text-sm text-white/45">{label}</span>
      <span className="max-w-[60%] break-words text-right text-sm font-medium text-white">
        {value || "—"}
      </span>
    </div>
  );
}

export default function PayoutDetailPage() {
  const { push, back } = useNavigation();
  const params = useParams<{ payoutId: string }>();

  const payoutId = params?.payoutId;

  const [payout, setPayout] = useState<Payout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!payoutId) {
      setError("Payout ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getPayoutById(payoutId);
      setPayout(result);
    } catch (err) {
      setPayout(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payout details."
      );
    } finally {
      setLoading(false);
    }
  }, [payoutId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const bankAccount =
    payout?.bankAccount ??
    payout?.withdrawal?.bankAccount ??
    null;

  const status =
    payout?.status && statusStyles[payout.status]
      ? statusStyles[payout.status]
      : statusStyles.pending;

  const StatusIcon = status.icon;

  return (
    <main className="min-h-screen bg-gray-200 text-gray-900 dark:bg-[#0D0D0D] dark:text-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={back}
              aria-label="Go back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/65 transition hover:bg-white/[0.08] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div>
              <h1 className="text-lg font-bold">
                Payout details
              </h1>
              <p className="mt-0.5 text-xs text-gray-600 dark:text-white/40">
                View the status and details of this payout.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-xs font-medium text-white/60 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                loading ? "animate-spin" : ""
              }`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        {loading && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#121212] p-8 text-center">
            <RefreshCw className="mx-auto mb-3 h-5 w-5 animate-spin text-[#FFD84D]" />
            <p className="text-sm text-white/55">
              Loading payout details...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-5">
            <p className="text-sm font-medium text-red-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-4 rounded-lg bg-white/[0.08] px-4 py-2 text-sm text-white hover:bg-white/[0.12]"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && payout && (
          <>
            {/* Amount and status */}
            <section className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-white/40">
                    Payout amount
                  </p>

                  <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                    {formatMoney(payout.amount, payout.currency)}
                  </h2>

                  <p className="mt-2 break-all text-xs text-white/35">
                    Reference: {payout.reference}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${status.className}`}
                >
                  <StatusIcon
                    className={`h-3.5 w-3.5 ${
                      payout.status === "processing"
                        ? "animate-spin"
                        : ""
                    }`}
                  />
                  {status.label}
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-white/[0.03] p-4">
                <p className="text-xs leading-5 text-white/45">
                  {payout.status === "completed"
                    ? "This payout has been marked as completed."
                    : payout.status === "failed"
                      ? "This payout failed. Check the reason below for more information."
                      : payout.status === "processing"
                        ? "This payout is being processed. The funds may not have reached your bank account yet."
                        : "This payout is awaiting review or processing. A pending status does not mean the funds have been sent."}
                </p>
              </div>
            </section>

            {/* Payout information */}
            <section className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#FFD84D]" />
                <h2 className="text-sm font-semibold">
                  Transaction information
                </h2>
              </div>

              <DetailRow
                label="Payout reference"
                value={payout.reference}
              />

              <DetailRow
                label="Payout status"
                value={status.label}
              />

              <DetailRow
                label="Payout amount"
                value={formatMoney(
                  payout.amount,
                  payout.currency
                )}
              />

              {payout.sourceAmount != null && (
                <DetailRow
                  label="Original amount"
                  value={formatMoney(
                    payout.sourceAmount,
                    payout.sourceCurrency
                  )}
                />
              )}

              {payout.exchangeRate != null && (
                <DetailRow
                  label="Exchange rate"
                  value={`1 ${payout.sourceCurrency ?? ""} = ${Number(
                    payout.exchangeRate
                  )} ${payout.currency}`}
                />
              )}

              {payout.fee != null && (
                <DetailRow
                  label="Payout fee"
                  value={formatMoney(payout.fee, payout.currency)}
                />
              )}

              {payout.netAmount != null && (
                <DetailRow
                  label="Net amount"
                  value={formatMoney(
                    payout.netAmount,
                    payout.currency
                  )}
                />
              )}

              <DetailRow
                label="Created"
                value={formatDate(payout.createdAt)}
              />

              <DetailRow
                label="Processed"
                value={formatDate(payout.processedAt)}
              />

              <DetailRow
                label="Completed"
                value={formatDate(payout.completedAt)}
              />

              {payout.provider && (
                <DetailRow
                  label="Payment provider"
                  value={payout.provider}
                />
              )}

              {payout.providerReference && (
                <DetailRow
                  label="Provider reference"
                  value={payout.providerReference}
                />
              )}
            </section>

            {/* Destination bank account */}
            <section className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#FFD84D]" />
                <h2 className="text-sm font-semibold">
                  Destination bank account
                </h2>
              </div>

              {bankAccount ? (
                <>
                  <DetailRow
                    label="Bank"
                    value={bankAccount.bank_name}
                  />

                  <DetailRow
                    label="Account name"
                    value={bankAccount.account_name}
                  />

                  <DetailRow
                    label="Account number"
                    value={bankAccount.account_number || "Hidden"}
                  />

                  <DetailRow
                    label="Account verification"
                    value={
                      bankAccount.is_verified
                        ? "Verified"
                        : "Not verified"
                    }
                  />
                </>
              ) : (
                <p className="text-sm leading-6 text-white/45">
                  Bank account information was not included with
                  this payout.
                </p>
              )}
            </section>

            {/* Failure information */}
            {payout.status === "failed" &&
              payout.failureReason && (
                <section className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/[0.05] p-4 sm:p-5">
                  <div className="mb-2 flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-red-400" />
                    <h2 className="text-sm font-semibold text-red-300">
                      Failure reason
                    </h2>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-6 text-white/65">
                    {payout.failureReason}
                  </p>
                </section>
              )}

            {/* Timeline */}
            <section className="mb-5 rounded-2xl border border-white/[0.08] bg-[#121212] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#FFD84D]" />
                <h2 className="text-sm font-semibold">
                  Payout timeline
                </h2>
              </div>

              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
                    <CalendarDays className="h-3.5 w-3.5 text-white/50" />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-white">
                      Withdrawal requested
                    </p>
                    <p className="mt-1 text-xs text-white/40">
                      {formatDate(
                        payout.withdrawal?.requestedAt ??
                          payout.createdAt
                      )}
                    </p>
                  </div>
                </div>

                {payout.processedAt && (
                  <div className="flex gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/10">
                      <Clock3 className="h-3.5 w-3.5 text-blue-400" />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-white">
                        Processing started
                      </p>
                      <p className="mt-1 text-xs text-white/40">
                        {formatDate(payout.processedAt)}
                      </p>
                    </div>
                  </div>
                )}

                {payout.completedAt && (
                  <div className="flex gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-white">
                        Payout completed
                      </p>
                      <p className="mt-1 text-xs text-white/40">
                        {formatDate(payout.completedAt)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <button
              type="button"
              onClick={() =>
                push("/main/monetization/withdraw")
              }
              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/[0.08] hover:text-white"
            >
              Back to payouts
            </button>
          </>
        )}
      </div>
    </main>
  );
}