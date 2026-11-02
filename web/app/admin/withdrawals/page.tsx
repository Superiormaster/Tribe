'use client';

import { useCallback, useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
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

type Withdrawal = {
  id: number;
  reference: string;
  provider_reference?: string | null;

  username?: string;
  user_email?: string;

  requested_amount: string | number;
  payout_currency: string;

  amount: string | number;
  currency: string;

  exchange_rate?: string | number | null;
  current_exchange_rate?: string | number | null;
  estimated_payout_amount?: string | number | null;
  estimated_payout_currency?: string | null;
  exchange_rate_error?: string | null;

  status: WithdrawalStatus;
  failure_reason?: string | null;
  response_deadline?: string | null;
  requested_at?: string | null;
  created_at: string;
  updated_at?: string;
  approved_at?: string | null;
  rejected_at?: string | null;
  processed_at?: string | null;
  completed_at?: string | null;

  bank_account?: {
    id: number;
    bank_name: string;
    account_name: string;
    account_number: string;
    bank_code?: string;
    provider?: string;
    country?: string;
    currency?: string | null;
    is_verified?: boolean;
    is_active?: boolean;
  };

  transactions?: Array<{
    id: number;
    reference: string;
    status: string;
    amount: string | number;
    currency: string;
  }>;

  audit_history?: Array<{
    action: string;
    previous_status: string;
    new_status: string;
    reason: string;
    created_at: string;
  }>;
};

type PaginatedResponse<T> = {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results?: T[];
};

const WITHDRAWALS_URL = 'api/admin/withdrawals/';

const STATUS_OPTIONS: Array<{
  value: '' | WithdrawalStatus;
  label: string;
}> = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending review' },
  { value: 'under_review', label: 'Under review' },
  { value: 'approved', label: 'Approved' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLES: Record<WithdrawalStatus, string> = {
  pending:
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  under_review:
  'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  approved:
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300',
  processing:
  'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  completed:
  'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  rejected:
  'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  failed:
  'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  cancelled:
  'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300',
};

function getStatusLabel(status: WithdrawalStatus): string {
  return (
    STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    status.replaceAll('_', ' ')
  );
}

function formatAmount(
  amount: string | number,
  currency: string,
): string {
  const numericAmount = Number(amount);
  
  if (!Number.isFinite(numericAmount)) {
    return `${currency} ${amount}`;
  }
  
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toFixed(2)}`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getDeadlineState(value?: string | null): {
  label: string;
  className: string;
} {
  if (!value) {
    return {
      label: 'No deadline set',
      className: 'text-gray-500 dark:text-gray-400',
    };
  }
  
  const deadline = new Date(value);
  const now = Date.now();
  
  if (Number.isNaN(deadline.getTime())) {
    return {
      label: 'Invalid deadline',
      className: 'text-gray-500 dark:text-gray-400',
    };
  }
  
  const difference = deadline.getTime() - now;
  
  if (difference < 0) {
    return {
      label: `Overdue · ${formatDate(value)}`,
      className: 'font-semibold text-red-600 dark:text-red-400',
    };
  }
  
  const hoursRemaining = Math.ceil(
    difference / (1000 * 60 * 60),
  );
  
  if (hoursRemaining <= 24) {
    return {
      label: `Due soon · ${formatDate(value)}`,
      className: 'font-semibold text-amber-600 dark:text-amber-400',
    };
  }
  
  return {
    label: formatDate(value),
    className: 'text-gray-600 dark:text-gray-400',
  };
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<
  '' | WithdrawalStatus>
  ('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  
  const [count, setCount] = useState(0);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [previousPage, setPreviousPage] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  
  const fetchWithdrawals = useCallback(
    async (options?: { background?: boolean }) => {
    const background = options?.background ?? false;
    
      if (background) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
    
      setError('');
    
      try {
        const params = new URLSearchParams();
    
        if (selectedStatus) {
          params.set('status', selectedStatus);
        }
    
        if (search.trim()) {
          params.set('search', search.trim());
        }
    
        params.set('page', String(page));
        params.set('page_size', '20');
    
        const url = `${WITHDRAWALS_URL}?${params.toString()}`;
    
        const data = await apiRequest(url);
    
        if (Array.isArray(data)) {
          setWithdrawals(data);
          setCount(data.length);
          setNextPage(null);
          setPreviousPage(null);
        } else {
          const response = data as PaginatedResponse<Withdrawal>;
    
          setWithdrawals(
            Array.isArray(response?.results)
              ? response.results
              : [],
          );
    
          setCount(
            typeof response?.count === 'number'
              ? response.count
              : response?.results?.length ?? 0,
          );
    
          setNextPage(response?.next ?? null);
          setPreviousPage(response?.previous ?? null);
        }
      } catch (err) {
        console.error('Failed to load withdrawals:', err);
        setError(
          'Unable to load withdrawal requests. Check your connection and admin permissions, then try again.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedStatus, search, page],
  );
  
  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);
  
  const handleSearch = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };
  
  const handleStatusChange = (value: '' | WithdrawalStatus) => {
    setSelectedStatus(value);
    setPage(1);
  };
  
  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setSelectedStatus('');
    setPage(1);
  };
  
  const pendingCount = withdrawals.filter(
    (item) => item.status === 'pending',
  ).length;
  
  const reviewCount = withdrawals.filter(
    (item) => item.status === 'under_review',
  ).length;
  
  const overdueCount = withdrawals.filter((item) => {
    if (!item.response_deadline) return false;
    
    const deadline = new Date(item.response_deadline).getTime();
    
    return (
      Number.isFinite(deadline) &&
      deadline < Date.now() &&
      ['pending', 'under_review'].includes(item.status)
    );
  
  }).length;

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-zinc-950 dark:text-white sm:p-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Withdrawal Management
              </h1>
    
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Review creator withdrawal requests, inspect beneficiary
                details, and monitor decisions and response deadlines.
              </p>
            </div>
    
            <button
              type="button"
              onClick={() =>
                fetchWithdrawals({ background: true })
              }
              disabled={loading || refreshing}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
            >
              {refreshing ? 'Refreshing...' : 'Refresh requests'}
            </button>
          </div>
        </header>
    
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}
    
        <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Requests on this page
            </p>
            <p className="mt-2 text-2xl font-bold">{withdrawals.length}</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {count.toLocaleString()} matching request(s) in total
            </p>
          </div>
    
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Pending on this page
            </p>
            <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
              {pendingCount}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Awaiting review
            </p>
          </div>
    
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Under review on this page
            </p>
            <p className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">
              {reviewCount}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Being checked by admins
            </p>
          </div>
    
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Overdue on this page
            </p>
            <p className="mt-2 text-2xl font-bold text-red-600 dark:text-red-400">
              {overdueCount}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Pending or review requests past deadline
            </p>
          </div>
        </section>
    
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Find withdrawal requests</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Search by reference, creator username or email, or beneficiary
              account details.
            </p>
          </div>
    
          <form
            onSubmit={handleSearch}
            className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto_auto]"
          >
            <label className="block">
              <span className="sr-only">Search withdrawals</span>
              <input
                type="search"
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                placeholder="Search reference, email, account name..."
                className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
    
            <label className="block">
              <span className="sr-only">Filter by status</span>
              <select
                value={selectedStatus}
                onChange={(event) =>
                  handleStatusChange(
                    event.target.value as '' | WithdrawalStatus,
                  )
                }
                className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option
                    key={option.value || 'all'}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
    
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Search
            </button>
    
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl border border-gray-300 px-5 py-3 font-semibold hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Clear
            </button>
          </form>
        </section>
    
        <section>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Withdrawal requests
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select a request to inspect its full details and available
                administrative actions.
              </p>
            </div>
    
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Page {page} · {count.toLocaleString()} result(s)
            </p>
          </div>
    
          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-gray-500 dark:bg-zinc-900 dark:text-gray-400">
              Loading withdrawal requests...
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <h3 className="font-semibold">
                No withdrawal requests found
              </h3>
    
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Try another status filter or search term.
              </p>
    
              {(search || selectedStatus) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {withdrawals.map((withdrawal) => {
                const deadline = getDeadlineState(
                  withdrawal.response_deadline,
                );
    
                const account = withdrawal.bank_account;
    
                return (
                  <article
                    key={withdrawal.id}
                    className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="break-all text-base font-bold sm:text-lg">
                              {withdrawal.reference}
                            </h3>
    
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                STATUS_STYLES[withdrawal.status]
                              }`}
                            >
                              {getStatusLabel(withdrawal.status)}
                            </span>
                          </div>
    
                          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            Request ID: {withdrawal.id}
                          </p>
    
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Submitted:{' '}
                            {formatDate(
                              withdrawal.requested_at ??
                                withdrawal.created_at,
                            )}
                          </p>
                        </div>
    
                        <div className="sm:text-right">
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            Requested amount
                          </p>
                        
                          <p className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">
                            {formatAmount(
                              withdrawal.requested_amount,
                              withdrawal.payout_currency,
                            )}
                          </p>
                        
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            NGN reserved:{' '}
                            {formatAmount(
                              withdrawal.amount,
                              withdrawal.currency,
                            )}
                          </p>
                        
                          {withdrawal.estimated_payout_amount != null && (
                            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                              Estimated payout:{' '}
                              {formatAmount(
                                withdrawal.estimated_payout_amount,
                                withdrawal.estimated_payout_currency ||
                                  withdrawal.payout_currency,
                              )}
                            </p>
                          )}
                        
                          {withdrawal.exchange_rate_error && (
                            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                              Current estimate unavailable
                            </p>
                          )}
                        </div>
                      </div>
    
                      <div className="grid gap-4 border-t border-gray-100 pt-4 dark:border-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            Beneficiary
                          </p>
    
                          <p className="mt-1 font-semibold">
                            {account?.account_name || 'Not available'}
                          </p>
    
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                            {account?.bank_name || 'Bank not available'}
                          </p>
    
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Account:{' '}
                            {account?.account_number || 'Not available'}
                          </p>
                        </div>
    
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            Response deadline
                          </p>
    
                          <p className={`mt-2 text-sm ${deadline.className}`}>
                            {deadline.label}
                          </p>
    
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Tribe's response deadline is separate from
                            payout completion.
                          </p>
                        </div>
    
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            Payout tracking
                          </p>
    
                          <p className="mt-2 break-all text-sm">
                            {withdrawal.provider_reference ||
                              'No provider reference yet'}
                          </p>
    
                          {account && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {account.is_verified
                                ? 'Beneficiary marked verified'
                                : 'Beneficiary verification needs checking'}
                            </p>
                          )}
                        </div>
                      </div>
    
                      {withdrawal.failure_reason && (
                        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm dark:border-red-900/60 dark:bg-red-950/30">
                          <p className="font-semibold text-red-700 dark:text-red-300">
                            Failure or rejection reason
                          </p>
    
                          <p className="mt-1 whitespace-pre-wrap text-red-700 dark:text-red-300">
                            {withdrawal.failure_reason}
                          </p>
                        </div>
                      )}
    
                      <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Last updated:{' '}
                          {formatDate(withdrawal.updated_at)}
                        </p>
    
                        <AppLink
                          href={`/admin/withdrawals/${withdrawal.id}`}
                          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          View details &amp; actions
                        </AppLink>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
    
          {!loading && withdrawals.length > 0 && (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing {withdrawals.length} request(s) on this page.
              </p>
    
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!previousPage || loading}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  Previous
                </button>
    
                <button
                  type="button"
                  disabled={!nextPage || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
    
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
          <h3 className="font-semibold text-amber-900 dark:text-amber-200">
            Financial safety reminder
          </h3>
    
          <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-300">
            Approving a withdrawal authorizes a future payout; it does not
            confirm that money has been transferred. Only mark a payout
            completed after the provider confirms success. Do not release
            reserved funds while a provider transfer's outcome remains
            unknown.
          </p>
        </div>
      </div>
    </main>
  
  );
}