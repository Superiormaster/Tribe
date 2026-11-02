'use client';

import { useCallback, useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import { useParams } from 'next/navigation';
import { apiRequest } from '@/utils/api';

type WithdrawalStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'rejected'
  | 'failed'
  | 'cancelled';

interface BankAccount {
  id?: number;
  account_name?: string;
  account_number?: string;
  bank_name?: string;
  bank_code?: string;
  currency?: string;
  is_verified?: boolean;
  verification_status?: string;
  is_active?: boolean;
}

interface WalletTransaction {
  id: number;
  reference?: string;
  transaction_type?: string;
  direction?: string;
  status?: string;
  amount?: string | number;
  currency?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  completed_at?: string | null;
}

interface WithdrawalAudit {
  id: number;
  action?: string;
  previous_status?: string;
  new_status?: string;
  reason?: string;
  created_at?: string;
}

interface Withdrawal {
  id: number;
  reference: string;
  provider_reference?: string | null;

  username?: string;
  user_email?: string;
  wallet_id?: number;

  // Original request in the selected payout currency.
  requested_amount: string | number;
  payout_currency: string;

  // Internal wallet accounting: NGN amount reserved.
  amount: string | number;
  currency: string;

  // Original rate captured when the request was created.
  exchange_rate?: string | number | null;
  exchange_rate_at?: string | null;

  // Latest available reference rate and estimate.
  current_exchange_rate?: string | number | null;
  current_exchange_rate_at?: string | null;
  current_ngn_equivalent?: string | number | null;
  estimated_payout_amount?: string | number | null;
  estimated_payout_currency?: string | null;
  exchange_rate_error?: string | null;

  status: WithdrawalStatus;
  status_display?: string;
  failure_reason?: string | null;

  wallet?: number | { id?: number; user?: number };

  bank_account?: BankAccount | number | null;
  transactions?: WalletTransaction[];
  audit_history?: WithdrawalAudit[];

  response_deadline?: string | null;
  requested_at?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  processed_at?: string | null;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

const BASE_URL = 'api/admin/withdrawals/';

const STATUS_STYLES: Record<WithdrawalStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  under_review: 'bg-blue-100 text-blue-800',
  approved: 'bg-indigo-100 text-indigo-800',
  processing: 'bg-purple-100 text-purple-800',
  completed: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-700',
};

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

function formatDate(value?: string | null): string {
  if (!value) return '—';
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) return '—';
  
  return date.toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getStatusLabel(withdrawal: Withdrawal): string {
  if (withdrawal.status_display) return withdrawal.status_display;
  
  return withdrawal.status
  .replaceAll('_', ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getDeadlineState(withdrawal: Withdrawal): {
  label: string;
  className: string;
} {
  if (!withdrawal.response_deadline) {
    return {
      label: 'No deadline recorded',
      className: 'text-gray-500',
    };
  }

  if (
    ['completed', 'rejected', 'failed', 'cancelled'].includes(
      withdrawal.status,
    )
  ) {
    return {
      label: 'Request closed',
      className: 'text-gray-500',
    };
  }
  
  const deadline = new Date(withdrawal.response_deadline).getTime();
  
  if (Number.isNaN(deadline)) {
    return {
      label: 'Invalid deadline',
      className: 'text-gray-500',
    };
  }

  const remaining = deadline - Date.now();
  
  if (remaining < 0) {
    return {
      label: 'Response overdue',
      className: 'text-red-700',
    };
  }

  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  );
  
  return {
    label: `${days}d ${hours}h remaining`,
    className: 'text-amber-700',
  };
}

function getBankAccount(
  value: Withdrawal['bank_account'],
): BankAccount | null {
  if (!value || typeof value === 'number') return null;
  return value;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-gray-100 py-3 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="break-words text-sm font-medium text-gray-900 sm:max-w-[65%] sm:text-right">
        {value ?? '—'}
      </span>
    </div>
  );
}

export default function AdminWithdrawalDetailPage() {
  const params = useParams();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  
  const [withdrawal, setWithdrawal] = useState<Withdrawal | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reason, setReason] = useState('');
  
  const fetchWithdrawal = useCallback(async () => {
    if (!id || !/^\d+$/.test(id)) {
      setError('Invalid withdrawal ID.');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await apiRequest(`${BASE_URL}${id}/`, {
        method: 'GET',
      });
    
      setWithdrawal(response as Withdrawal);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load withdrawal details.';
    
      setError(message);
    } finally {
      setLoading(false);
    }
  
  }, [id]);
  
  useEffect(() => {
    void fetchWithdrawal();
  }, [fetchWithdrawal]);
  
  const performAction = async (
    action: 'review' | 'approve' | 'reject',
  ) => {
    if (!id || !withdrawal || acting) return;
    
    if (action === 'reject' && !reason.trim()) {
      setError('Enter a reason before rejecting this withdrawal.');
      return;
    }
    
    const messages = {
      review: 'Move this withdrawal into review?',
      approve:
        'Approve this withdrawal request? Approval does not transfer money.',
      reject:
        'Reject this withdrawal and return the reserved amount to the user’s available wallet balance?',
    };
    
    if (!window.confirm(messages[action])) return;
    
    setActing(true);
    setError('');
    setSuccess('');
    
    try {
      const payload =
        action === 'reject'
          ? { reason: reason.trim() }
          : { reason: reason.trim() };
    
      await apiRequest(`${BASE_URL}${id}/${action}/`, {
        method: "POST",
        data: payload,
      });
    
      const messagesAfterAction = {
        review: 'Withdrawal moved into review.',
        approve:
          'Withdrawal approved. No bank transfer has been made by this action.',
        reject: 'Withdrawal rejected.',
      };
    
      setSuccess(messagesAfterAction[action]);
      setReason('');
      await fetchWithdrawal();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to ${action} this withdrawal.`,
      );
    } finally {
      setActing(false);
    }
  
  };
  
  if (loading && !withdrawal) {
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <p className="text-sm text-gray-600">Loading withdrawal details…</p>
      </main>
    );
  }
  
  if (!withdrawal) {
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <AppLink
          href="/admin/withdrawals"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to withdrawals
        </AppLink>
    
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Withdrawal not found.'}
        </div>
    
        <button
          type="button"
          onClick={() => void fetchWithdrawal()}
          className="mt-4 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
        >
          Try again
        </button>
      </main>
    );
  }
  
  const bank = getBankAccount(withdrawal.bank_account);
  const deadline = getDeadlineState(withdrawal);
  
  const canReview = withdrawal.status === 'pending';
  
  const canApprove = ['pending', 'under_review'].includes(
    withdrawal.status,
  );
  
  const canReject = ['pending', 'under_review'].includes(
    withdrawal.status,
  );
  
  const isClosed = [
    'completed',
    'rejected',
    'failed',
    'cancelled',
  ].includes(withdrawal.status);

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AppLink
            href="/admin/withdrawals"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            ← Back to withdrawals
          </AppLink>
    
          <h1 className="mt-3 break-words text-2xl font-bold text-gray-900">
            Withdrawal details
          </h1>
    
          <p className="mt-1 break-all text-sm text-gray-500">
            Reference: {withdrawal.reference}
          </p>
        </div>
    
        <button
          type="button"
          onClick={() => void fetchWithdrawal()}
          disabled={loading || acting}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    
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
    
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">
              Original requested amount
            </p>
  
            <p className="mt-1 text-3xl font-bold text-gray-900">
              {formatAmount(
                withdrawal.requested_amount,
                withdrawal.payout_currency,
              )}
            </p>
  
            <p className="mt-2 text-sm text-gray-600">
              NGN reserved in wallet:{' '}
              <span className="font-semibold">
                {formatAmount(withdrawal.amount, withdrawal.currency)}
              </span>
            </p>
    
            {withdrawal.payout_currency &&
              withdrawal.payout_currency !== withdrawal.currency && (
                <p className="mt-1 text-sm text-gray-500">
                  Payout currency: {withdrawal.payout_currency}
                </p>
              )}
          </div>
    
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              STATUS_STYLES[withdrawal.status] ??
              'bg-gray-100 text-gray-700'
            }`}
          >
            {getStatusLabel(withdrawal)}
          </span>
        </div>
    
        <div className="mt-4 grid gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Response deadline
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {formatDate(withdrawal.response_deadline)}
            </p>
            <p className={`mt-1 text-sm ${deadline.className}`}>
              {deadline.label}
            </p>
          </div>
    
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Last updated
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {formatDate(withdrawal.updated_at)}
            </p>
          </div>
        </div>
      </section>
    
      <section className="rounded-xl border border-indigo-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Exchange rate and payout estimate
        </h2>
      
        <p className="mt-1 text-sm leading-6 text-gray-500">
          The reserved NGN amount is fixed. The estimated payout can change
          with the exchange rate available on payout day. This estimate is
          not a guaranteed provider quote and excludes applicable fees.
        </p>
      
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              Original request
            </p>
      
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatAmount(
                withdrawal.requested_amount,
                withdrawal.payout_currency,
              )}
            </p>
          </div>
      
          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              NGN reserved
            </p>
      
            <p className="mt-1 text-xl font-bold text-gray-900">
              {formatAmount(withdrawal.amount, withdrawal.currency)}
            </p>
          </div>
        </div>
      
        <div className="mt-3">
          <DetailRow
            label="Original exchange rate"
            value={
              withdrawal.exchange_rate != null
                ? `1 ${withdrawal.payout_currency} = ${formatAmount(
                    withdrawal.exchange_rate,
                    'NGN',
                  )}`
                : 'Not available'
            }
          />
      
          <DetailRow
            label="Original rate timestamp"
            value={formatDate(withdrawal.exchange_rate_at)}
          />
      
          <DetailRow
            label="Current reference rate"
            value={
              withdrawal.current_exchange_rate != null
                ? `1 ${withdrawal.payout_currency} = ${formatAmount(
                    withdrawal.current_exchange_rate,
                    'NGN',
                  )}`
                : 'Unavailable'
            }
          />
      
          <DetailRow
            label="Current rate timestamp"
            value={formatDate(withdrawal.current_exchange_rate_at)}
          />
      
          <DetailRow
            label="Current NGN equivalent of original request"
            value={
              withdrawal.current_ngn_equivalent != null
                ? formatAmount(
                    withdrawal.current_ngn_equivalent,
                    'NGN',
                  )
                : 'Unavailable'
            }
          />
        </div>
      
        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
          <p className="text-sm font-medium text-indigo-800">
            Estimated payout at current reference rate
          </p>
      
          <p className="mt-1 text-2xl font-bold text-indigo-900">
            {withdrawal.estimated_payout_amount != null
              ? formatAmount(
                  withdrawal.estimated_payout_amount,
                  withdrawal.estimated_payout_currency ||
                    withdrawal.payout_currency,
                )
              : 'Unavailable'}
          </p>
      
          {withdrawal.exchange_rate_error && (
            <p className="mt-2 text-sm text-red-700">
              {withdrawal.exchange_rate_error}
            </p>
          )}
      
          <p className="mt-2 text-xs leading-5 text-indigo-800">
            This is an estimate based on the NGN reservation and the latest
            reference rate returned by the exchange-rate service. The actual
            payout may differ because of the provider's rate, fees, and
            settlement terms.
          </p>
        </div>
      </section>
    
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Beneficiary bank account
        </h2>
    
        {bank ? (
          <div className="mt-2">
            <DetailRow label="Account name" value={bank.account_name || '—'} />
            <DetailRow
              label="Account number"
              value={bank.account_number || '—'}
            />
            <DetailRow label="Bank" value={bank.bank_name || '—'} />
            <DetailRow label="Bank code" value={bank.bank_code || '—'} />
            <DetailRow label="Account currency" value={bank.currency || '—'} />
            <DetailRow
              label="Verification"
              value={
                bank.is_verified
                  ? 'Verified'
                  : bank.verification_status || 'Not verified'
              }
            />
            <DetailRow
              label="Account active"
              value={bank.is_active ? 'Yes' : 'No'}
            />
          </div>
        ) : (
          <p className="mt-3 text-sm text-amber-700">
            Bank account details were not included in the API response. Check
            that the detail endpoint returns the nested bank account object.
          </p>
        )}
      </section>
    
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Request information
        </h2>
    
        <div className="mt-2">
          <DetailRow label="Withdrawal ID" value={withdrawal.id} />
          <DetailRow label="Reference" value={withdrawal.reference} />
          <DetailRow
            label="Provider reference"
            value={withdrawal.provider_reference || 'Not assigned'}
          />
          <DetailRow
            label="Requested at"
            value={formatDate(withdrawal.requested_at)}
          />
          <DetailRow
            label="Approved at"
            value={formatDate(withdrawal.approved_at)}
          />
          <DetailRow
            label="Rejected at"
            value={formatDate(withdrawal.rejected_at)}
          />
          <DetailRow
            label="Processing started"
            value={formatDate(withdrawal.processed_at)}
          />
          <DetailRow
            label="Completed at"
            value={formatDate(withdrawal.completed_at)}
          />
          <DetailRow
            label="Wallet ID"
            value={
              typeof withdrawal.wallet === 'object'
                ? withdrawal.wallet?.id ?? '—'
                : withdrawal.wallet ?? '—'
            }
          />
          {withdrawal.failure_reason && (
            <DetailRow
              label="Failure/rejection reason"
              value={
                <span className="text-red-700">
                  {withdrawal.failure_reason}
                </span>
              }
            />
          )}
        </div>
      </section>
    
      {!isClosed && (
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Admin actions
          </h2>
    
          <p className="mt-1 text-sm text-gray-500">
            Every action should be validated by the backend. Approval is not a
            bank transfer; payout processing should be a separate, auditable
            step.
          </p>
    
          <div className="mt-4">
            <label
              htmlFor="withdrawal-reason"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Reason or admin note
              {canReject && (
                <span className="text-red-600"> (required to reject)</span>
              )}
            </label>
    
            <textarea
              id="withdrawal-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Add a reason or internal note…"
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
    
          <div className="mt-4 flex flex-wrap gap-3">
            {canReview && (
              <button
                type="button"
                disabled={acting}
                onClick={() => void performAction('review')}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {acting ? 'Processing…' : 'Start review'}
              </button>
            )}
    
            {canApprove && (
              <button
                type="button"
                disabled={acting}
                onClick={() => void performAction('approve')}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                {acting ? 'Processing…' : 'Approve withdrawal'}
              </button>
            )}
    
            {canReject && (
              <button
                type="button"
                disabled={acting || !reason.trim()}
                onClick={() => void performAction('reject')}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {acting ? 'Processing…' : 'Reject withdrawal'}
              </button>
            )}
          </div>
    
          <p className="mt-4 text-xs leading-5 text-gray-500">
            Rejection should release the reserved funds exactly once. Do not
            mark a withdrawal completed until the payout provider confirms
            success.
          </p>
        </section>
      )}
    
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Transaction ledger
        </h2>
    
        {withdrawal.transactions?.length ? (
          <div className="mt-4 space-y-3">
            {withdrawal.transactions.map((transaction) => (
              <article
                key={transaction.id}
                className="rounded-lg border border-gray-200 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900">
                      {transaction.transaction_type || 'Transaction'}
                    </p>
                    <p className="mt-1 break-all text-xs text-gray-500">
                      {transaction.reference || `Transaction #${transaction.id}`}
                    </p>
                  </div>
    
                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
                    {transaction.status || 'Unknown status'}
                  </span>
                </div>
    
                <p className="mt-3 text-lg font-semibold text-gray-900">
                  {formatAmount(
                    transaction.amount,
                    transaction.currency || withdrawal.currency,
                  )}
                </p>
    
                <div className="mt-2 grid gap-1 text-xs text-gray-500 sm:grid-cols-2">
                  <p>Direction: {transaction.direction || '—'}</p>
                  <p>Created: {formatDate(transaction.created_at)}</p>
                  <p>Completed: {formatDate(transaction.completed_at)}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-500">
            No linked wallet transactions were returned.
          </p>
        )}
      </section>
    
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Audit history
        </h2>
    
        {withdrawal.audit_history?.length ? (
          <div className="mt-4 space-y-4">
            {withdrawal.audit_history.map((entry) => (
              <div key={entry.id} className="flex gap-3">
                <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
    
                <div className="min-w-0 flex-1 border-b border-gray-100 pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-medium text-gray-900">
                      {(entry.action || 'update')
                        .replaceAll('_', ' ')
                        .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                    </p>
                    <time className="text-xs text-gray-500">
                      {formatDate(entry.created_at)}
                    </time>
                  </div>
    
                  <p className="mt-1 text-sm text-gray-600">
                    {entry.previous_status || '—'} → {entry.new_status || '—'}
                  </p>
    
                  {entry.reason && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                      {entry.reason}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-500">
            No audit entries were returned for this withdrawal.
          </p>
        )}
      </section>
    </main>
  
  );
}