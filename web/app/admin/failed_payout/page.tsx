'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import AppLink from '@/components/AppLink';
import { apiRequest } from '@/utils/api';

type AttemptStatus = 'failed' | 'unknown';

interface FailedPayout {
  id: number;
  withdrawal_id: number;
  withdrawal_reference: string;

  amount: string | number;
  currency: string;
  payout_currency?: string;

  payout_status: string;
  attempt_status: AttemptStatus;

  provider?: string | null;
  provider_reference?: string | null;

  transfer_id?: string | null;
  attempt_reference?: string | null;

  failure_reason?: string | null;
  payout_failure_reason?: string | null;

  created_at?: string;
  updated_at?: string;

  retry_eligible: boolean;
  recovery_type: 'retry_failed' | 'retry_rejected';
}

interface PaginatedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FailedPayout[];
}

interface RetryResult {
  ok?: boolean;
  total?: number;
  successful?: number;
  failed?: number;
  output?: string;
  detail?: string;
  results?: Array<{
    payout_id: number;
    success: boolean;
    message: string;
    output?: string;
  }>;
}

const LIST_URL = 'api/admin/payouts/failed/';
const FAILED_RETRY_URL = 'api/admin/payouts/retry-failed/';
const UNKNOWN_RETRY_URL = 'api/admin/payouts/retry-rejected/';

function formatAmount(
  amount: string | number | undefined,
  currency = 'NGN',
): string {
  const value = Number(amount ?? 0);

  if (!Number.isFinite(value)) {
    return `${currency} ${String(amount ?? '0')}`;
  }

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function formatDate(value?: string): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}

export default function AdminFailedPayoutsPage() {
  const [payouts, setPayouts] = useState<FailedPayout[]>([]);

  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [next, setNext] = useState<string | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [evidence, setEvidence] = useState('');

  const [showEvidenceModal, setShowEvidenceModal] = useState(false);

  const [lastRetryResult, setLastRetryResult] =
    useState<RetryResult | null>(null);

  const selectedPayouts = useMemo(
    () => payouts.filter((payout) => selectedIds.includes(payout.id)),
    [payouts, selectedIds],
  );

  const failedSelected = selectedPayouts.filter(
    (payout) => payout.attempt_status === 'failed',
  );

  const unknownSelected = selectedPayouts.filter(
    (payout) => payout.attempt_status === 'unknown',
  );

  const fetchPayouts = useCallback(async (requestedPage = 1) => {
    setLoading(true);
    setError('');

    try {
      const query = new URLSearchParams({
        page: String(requestedPage),
        page_size: '20',
      });

      if (search.trim()) {
        query.set('search', search.trim());
      }

      const response = await apiRequest(
        `${LIST_URL}?${query.toString()}`,
        {
          method: 'GET',
        },
      ) as PaginatedResponse;

      setPayouts(response.results ?? []);
      setCount(response.count ?? 0);
      setNext(response.next ?? null);
      setPrevious(response.previous ?? null);

      setPage(requestedPage);

      // Remove selections that are no longer on this page.
      const currentIds = new Set(
        (response.results ?? []).map((item) => item.id),
      );

      setSelectedIds((current) =>
        current.filter((id) => currentIds.has(id)),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPayouts(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [fetchPayouts]);

  const isSelected = (id: number) => selectedIds.includes(id);

  const toggleSelection = (id: number) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const toggleSelectAll = () => {
    const visibleIds = payouts.map((payout) => payout.id);

    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !visibleIds.includes(id)),
      );
    } else {
      setSelectedIds((current) =>
        Array.from(new Set([...current, ...visibleIds])),
      );
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const retryFailed = async (payoutIds: number[]) => {
    if (!payoutIds.length) return;

    const confirmed = window.confirm(
      `You are about to retry ${payoutIds.length} failed payout(s).\n\n` +
      'The system will verify the original Flutterwave transfer status before retrying.\n\n' +
      'Continue?',
    );

    if (!confirmed) return;

    setActing(true);
    setError('');
    setSuccess('');
    setLastRetryResult(null);

    try {
      const response = await apiRequest(FAILED_RETRY_URL, {
        method: 'POST',
        data: {
          payout_ids: payoutIds,
          confirm_failed: true,
        },
      }) as RetryResult;

      setLastRetryResult(response);

      const successful = response.successful ?? 0;
      const failed = response.failed ?? 0;

      setSuccess(
        `Failed payout retry finished. Successful: ${successful}. Failed: ${failed}. Reconciliation is required.`,
      );

      clearSelection();
      await fetchPayouts(page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const retryUnknown = async (
    payoutIds: number[],
    recoveryEvidence: string,
  ) => {
    if (!payoutIds.length) return;

    if (recoveryEvidence.trim().length < 20) {
      setError('Evidence must contain at least 20 characters.');
      return;
    }

    const confirmed = window.confirm(
      `You are about to recover ${payoutIds.length} unknown payout(s).\n\n` +
      'This operation may submit new transfers. Continue only if the evidence independently confirms that the original transfer was not created.\n\n' +
      'Continue?',
    );

    if (!confirmed) return;

    setActing(true);
    setError('');
    setSuccess('');
    setLastRetryResult(null);

    try {
      const response = await apiRequest(UNKNOWN_RETRY_URL, {
        method: 'POST',
        data: {
          payout_ids: payoutIds,
          confirm_provider_rejected: true,
          evidence: recoveryEvidence.trim(),
        },
      }) as RetryResult;

      setLastRetryResult(response);

      setSuccess(
        'Unknown payout recovery command completed. Review the command output and reconcile every payout before considering it settled.',
      );

      setShowEvidenceModal(false);
      setEvidence('');

      clearSelection();
      await fetchPayouts(page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const handleIndividualRetry = async (payout: FailedPayout) => {
    if (payout.attempt_status === 'failed') {
      await retryFailed([payout.id]);
      return;
    }

    setSelectedIds([payout.id]);
    setShowEvidenceModal(true);
  };

  const handleRetrySelected = async () => {
    if (!selectedIds.length || acting) return;
  
    if (unknownSelected.length > 0) {
      setShowEvidenceModal(true);
      return;
    }
  
    await retryFailed(failedSelected.map((item) => item.id));
  };

  const handleConfirmUnknownRecovery = async () => {
  if (!unknownSelected.length || acting) return;

  if (evidence.trim().length < 20) {
    setError('Evidence must contain at least 20 characters.');
    return;
  }

  const failedIds = failedSelected.map((item) => item.id);
    const unknownIds = unknownSelected.map((item) => item.id);
  
    await retryUnknown(unknownIds, evidence);
  
    // Failed payouts are processed separately.
    if (failedIds.length > 0) {
      await retryFailed(failedIds);
    }
  };

  const allVisibleSelected =
    payouts.length > 0 &&
    payouts.every((payout) => selectedIds.includes(payout.id));

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">

      {/* Header */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AppLink
            href="/admin"
            className="text-sm font-medium text-indigo-700 hover:underline"
          >
            ← Back to admin dashboard
          </AppLink>

          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            Failed Payouts
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Review and recover failed or uncertain Flutterwave transfers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchPayouts(page)}
          disabled={loading || acting}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Messages */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {success}
        </div>
      )}

      {/* Summary */}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total matching payouts</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {count}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">Failed selected</p>
          <p className="mt-1 text-2xl font-bold text-red-800">
            {failedSelected.length}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-700">Unknown selected</p>
          <p className="mt-1 text-2xl font-bold text-amber-800">
            {unknownSelected.length}
          </p>
        </div>
      </div>

      {/* Search and selection controls */}

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search payout ID, withdrawal reference, transfer ID..."
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            Select all on this page
          </label>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              disabled={!selectedIds.length || acting}
              onClick={() => void handleRetrySelected()}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {acting
                ? 'Processing…'
                : `Retry Selected (${selectedIds.length})`}
            </button>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                disabled={acting}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Clear selection
              </button>
            )}

          </div>
        </div>

        {selectedIds.length > 0 && (
          <p className="mt-3 text-xs text-gray-500">
            Failed payouts use the verified failed-transfer retry.
            Unknown payouts require independent evidence before recovery.
            Mixed selections are handled through their respective endpoints.
          </p>
        )}
      </section>

      {/* Payout list */}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

        <div className="border-b border-gray-200 px-4 py-4 sm:px-5">
          <h2 className="font-semibold text-gray-900">
            Payout recovery queue
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading payouts…
          </div>
        ) : payouts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-gray-800">
              No failed or unknown payouts found.
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Payouts requiring recovery will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">

            {payouts.map((payout) => {
              const isFailed = payout.attempt_status === 'failed';

              return (
                <article
                  key={payout.id}
                  className="p-4 transition hover:bg-gray-50 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                    <div className="flex min-w-0 gap-3">

                      <input
                        type="checkbox"
                        checked={isSelected(payout.id)}
                        onChange={() => toggleSelection(payout.id)}
                        disabled={acting}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        aria-label={`Select payout ${payout.id}`}
                      />

                      <div className="min-w-0">

                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-gray-900">
                            Payout #{payout.id}
                          </h3>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              isFailed
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isFailed ? 'FAILED' : 'UNKNOWN'}
                          </span>
                        </div>

                        <p className="mt-2 break-all text-sm text-gray-600">
                          Reference:{' '}
                          <span className="font-medium text-gray-900">
                            {payout.withdrawal_reference}
                          </span>
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                          Amount:{' '}
                          <span className="font-semibold text-gray-900">
                            {formatAmount(
                              payout.amount,
                              payout.currency || 'NGN',
                            )}
                          </span>
                        </p>

                        <p className="mt-1 break-all text-sm text-gray-600">
                          Transfer ID:{' '}
                          <span className="font-medium text-gray-900">
                            {payout.transfer_id || 'Not available'}
                          </span>
                        </p>

                        <p className="mt-1 break-all text-sm text-gray-600">
                          Attempt reference:{' '}
                          <span className="font-medium text-gray-900">
                            {payout.attempt_reference || '—'}
                          </span>
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Updated: {formatDate(payout.updated_at)}
                        </p>

                        {(payout.failure_reason ||
                          payout.payout_failure_reason) && (
                          <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                              Failure reason
                            </p>

                            <p className="mt-1 break-words text-sm text-red-800">
                              {payout.failure_reason ||
                                payout.payout_failure_reason}
                            </p>
                          </div>
                        )}

                        {!isFailed && (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                            <p className="text-sm font-medium text-amber-900">
                              Provider outcome is uncertain.
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-800">
                              Do not submit another transfer without
                              independently confirming that the original
                              transfer was not created.
                            </p>
                          </div>
                        )}

                      </div>
                    </div>

                    <div className="shrink-0 sm:pl-4">

                      <button
                        type="button"
                        onClick={() => void handleIndividualRetry(payout)}
                        disabled={acting}
                        className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
                          isFailed
                            ? 'bg-red-600 hover:bg-red-700'
                            : 'bg-amber-600 hover:bg-amber-700'
                        }`}
                      >
                        {acting
                          ? 'Processing…'
                          : isFailed
                            ? 'Retry'
                            : 'Recover'}
                      </button>

                    </div>

                  </div>
                </article>
              );
            })}

          </div>
        )}

        {/* Pagination */}

        <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">

          <p className="text-sm text-gray-500">
            Showing {payouts.length} of {count} payouts
          </p>

          <div className="flex gap-2">

            <button
              type="button"
              disabled={!previous || loading || acting}
              onClick={() => void fetchPayouts(page - 1)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={!next || loading || acting}
              onClick={() => void fetchPayouts(page + 1)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>

          </div>
        </div>

      </section>

      {/* Retry result */}

      {lastRetryResult && (
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">
            Latest recovery response
          </h2>

          {lastRetryResult.results && (
            <div className="mt-3 space-y-2">
              {lastRetryResult.results.map((result) => (
                <div
                  key={result.payout_id}
                  className={`rounded-lg p-3 text-sm ${
                    result.success
                      ? 'bg-green-50 text-green-800'
                      : 'bg-red-50 text-red-800'
                  }`}
                >
                  <p className="font-semibold">
                    Payout #{result.payout_id}:{' '}
                    {result.success ? 'Success' : 'Failed'}
                  </p>
                  <p className="mt-1">{result.message}</p>
                </div>
              ))}
            </div>
          )}

          {lastRetryResult.output && (
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-gray-900 p-3 text-xs text-gray-100">
              {lastRetryResult.output}
            </pre>
          )}
        </section>
      )}

      {/* Unknown payout evidence modal */}

      {showEvidenceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-6">

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Recover unknown payouts
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {unknownSelected.length} unknown payout(s) selected.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                disabled={acting}
                className="rounded-lg px-2 py-1 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm font-semibold text-amber-900">
                Important payment safety warning
              </p>

              <p className="mt-1 text-sm leading-6 text-amber-800">
                Only proceed when independent provider evidence confirms
                that the original transfer was not created. An unknown
                status does not automatically mean a transfer failed.
              </p>
            </div>

            {unknownSelected.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold text-gray-700">
                  Selected payout IDs
                </p>

                <div className="flex flex-wrap gap-2">
                  {unknownSelected.map((payout) => (
                    <span
                      key={payout.id}
                      className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800"
                    >
                      #{payout.id}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <label className="mt-5 block text-sm font-semibold text-gray-700">
              Provider evidence
            </label>

            <textarea
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              rows={5}
              placeholder="Describe the independent confirmation that Flutterwave did not create the original transfer. Include the relevant support confirmation or provider reference."
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <p className="mt-1 text-xs text-gray-500">
              Minimum 20 characters. This evidence will be passed to the
              backend recovery command.
            </p>

            {failedSelected.length > 0 && (
              <p className="mt-3 text-sm text-indigo-700">
                Your selection also contains {failedSelected.length} failed
                payout(s). Those will be sent to the separate failed-retry
                endpoint after this recovery.
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                disabled={acting}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmUnknownRecovery()}
                disabled={acting || evidence.trim().length < 20}
                className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {acting ? 'Processing…' : 'Confirm unknown recovery'}
              </button>

            </div>

          </div>
        </div>
      )}

    </main>
  );
}