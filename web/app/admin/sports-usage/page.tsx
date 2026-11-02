'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Database,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';

import { apiRequest } from '@/utils/api';

type DailyUsage = {
  date: string;
  provider_limit: number | null;
  provider_remaining: number | null;
  provider_used_estimate: number | null;
  provider_usage_percent: number | null;
  internal_limit: number | null;
  internal_requests_reserved: number;
  internal_remaining: number | null;
  last_request_at: string | null;
};

type UsageResponse = {
  provider: string;
  period_days: number;
  today: DailyUsage | null;
  history: DailyUsage[];
};

const API_URL = 'api/admin/sports-api-usage/';

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '—';
  }

  return value.toLocaleString();
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(
    undefined,
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    },
  );
}

function formatDateTime(value: string | null) {
  if (!value) {
    return 'No request recorded';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unavailable';
  }

  return date.toLocaleString();
}

function getUsageStatus(remaining: number | null) {
  if (remaining === null) {
    return {
      label: 'Unknown',
      className:
        'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300',
    };
  }

  if (remaining <= 0) {
    return {
      label: 'Quota exhausted',
      className:
        'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    };
  }

  if (remaining <= 20) {
    return {
      label: 'Low quota',
      className:
        'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    };
  }

  return {
    label: 'Available',
    className:
      'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  };
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: typeof Activity;
}) {
  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 break-words text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
          <Icon size={22} />
        </div>
      </div>
    </article>
  );
}

export default function SportsAPIUsagePage() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [days, setDays] = useState(3);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadUsage = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      try {
        const response = await apiRequest(
          `${API_URL}?days=${days}`,
        );

        setData(response as UsageResponse);
      } catch (err) {
        console.error('Failed to load sports API usage:', err);

        setError(
          'Unable to load sports API usage. Check your admin session and backend endpoint, then try again.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [days],
  );

  useEffect(() => {
    void loadUsage();
  }, [loadUsage]);

  const today = data?.today ?? null;

  const providerLimit = today?.provider_limit ?? null;
  const providerRemaining = today?.provider_remaining ?? null;
  const providerUsed = today?.provider_used_estimate ?? null;

  const usagePercent = today?.provider_usage_percent ?? null;

  const internalCount =
    today?.internal_requests_reserved ?? null;

  const internalLimit = today?.internal_limit ?? null;
  const internalRemaining = today?.internal_remaining ?? null;

  const status = getUsageStatus(providerRemaining);

  const lowQuota =
    providerRemaining !== null &&
    providerRemaining <= 20;

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-zinc-950 dark:text-white sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                <Activity size={26} />
              </div>

              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  Sports API Usage
                </h1>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Monitor API-Football quota consumption and Tribe request limits.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadUsage(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={18}
              className={
                refreshing ? 'animate-spin' : ''
              }
            />

            {refreshing ? 'Refreshing...' : 'Refresh usage'}
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertTriangle
              size={20}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                Could not load quota information
              </p>

              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={() => void loadUsage(true)}
                className="mt-3 rounded-lg border border-red-300 px-3 py-2 font-medium hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-950"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {lowQuota && !error && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            <ShieldAlert
              size={22}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                {providerRemaining === 0
                  ? 'Provider quota exhausted'
                  : 'Provider quota is running low'}
              </p>

              <p className="mt-1 text-sm">
                {providerRemaining === 0
                  ? 'No provider requests remain according to the latest stored quota value.'
                  : `Only ${formatNumber(providerRemaining)} provider requests remain according to the latest stored quota value.`}
                {' '}Review your usage before increasing sports API traffic.
              </p>
            </div>
          </div>
        )}

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">
                Usage period
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select how many daily records to display.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[3, 7, 14, 30].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDays(option)}
                  aria-pressed={days === option}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    days === option
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-gray-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {option} days
                </button>
              ))}
            </div>
          </div>
        </section>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Daily API limit"
                value={formatNumber(providerLimit)}
                description="Latest limit reported for today"
                icon={Database}
              />

              <StatCard
                title="Provider requests used"
                value={formatNumber(providerUsed)}
                description="Estimated from the provider's daily limit and remaining quota"
                icon={TrendingUp}
              />

              <StatCard
                title="Provider requests remaining"
                value={formatNumber(providerRemaining)}
                description="Latest remaining quota stored by Tribe"
                icon={Activity}
              />

              <StatCard
                title="Tribe internal usage"
                value={
                  internalCount !== null && internalLimit !== null
                    ? `${formatNumber(internalCount)} / ${formatNumber(internalLimit)}`
                    : '—'
                }
                description={
                  internalRemaining !== null
                    ? `${formatNumber(internalRemaining)} internal requests remaining`
                    : 'Internal quota status'
                }
                icon={ShieldAlert}
              />
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold">
                    Provider quota consumption
                  </h2>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3">
                  <p className="text-3xl font-bold">
                    {usagePercent !== null
                      ? `${usagePercent.toFixed(1)}%`
                      : '—'}
                  </p>

                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {providerUsed !== null &&
                    providerLimit !== null
                      ? `${formatNumber(providerUsed)} of ${formatNumber(providerLimit)} estimated used`
                      : 'Usage percentage unavailable'}
                  </p>
                </div>

                <div
                  className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800"
                  role="progressbar"
                  aria-label="Provider quota consumption"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={usagePercent ?? 0}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      usagePercent !== null &&
                      usagePercent >= 80
                        ? 'bg-red-500'
                        : usagePercent !== null &&
                            usagePercent >= 60
                          ? 'bg-amber-500'
                          : 'bg-indigo-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        Math.max(usagePercent ?? 0, 0),
                        100,
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  This percentage reflects the latest stored provider quota, not a separate count of Tribe-only provider calls.
                </p>
              </article>

              <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="font-semibold">
                  Last recorded request
                </h2>

                <div className="mt-5 flex items-center gap-4">
                  <div className="rounded-xl bg-gray-100 p-3 text-gray-700 dark:bg-zinc-800 dark:text-gray-300">
                    <Clock size={24} />
                  </div>

                  <div>
                    <p className="font-semibold">
                      {formatDateTime(
                        today?.last_request_at ?? null,
                      )}
                    </p>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Based on the latest saved internal usage record.
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-gray-100 pt-4 dark:border-zinc-800">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Provider
                  </p>

                  <p className="mt-1 font-semibold">
                    {data?.provider ?? 'API-Football'}
                  </p>
                </div>
              </article>
            </section>

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-col gap-3 border-b border-gray-200 p-5 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Daily usage history
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {data?.history.length ?? 0} daily records
                  </p>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <CalendarDays size={18} />
                  Most recent day appears last.
                </div>
              </div>

              {data?.history.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-gray-50 text-gray-600 dark:bg-zinc-950 dark:text-gray-400">
                      <tr>
                        <th className="px-5 py-4 font-semibold">
                          Date
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          API limit
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Estimated used
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Remaining
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Usage
                        </th>

                        <th className="px-5 py-4 font-semibold">
                          Tribe internal requests
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                      {data.history.map((record) => {
                        const rowStatus = getUsageStatus(
                          record.provider_remaining,
                        );

                        return (
                          <tr
                            key={record.date}
                            className="hover:bg-gray-50 dark:hover:bg-zinc-800/50"
                          >
                            <td className="whitespace-nowrap px-5 py-4 font-medium">
                              <div className="flex items-center gap-2">
                                {record.date ===
                                data.today?.date ? (
                                  <CheckCircle2
                                    size={16}
                                    className="text-green-600"
                                  />
                                ) : (
                                  <CalendarDays
                                    size={16}
                                    className="text-gray-400"
                                  />
                                )}

                                {formatDate(record.date)}
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              {formatNumber(
                                record.provider_limit,
                              )}
                            </td>

                            <td className="px-5 py-4">
                              {formatNumber(
                                record.provider_used_estimate,
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <span className="font-semibold">
                                {formatNumber(
                                  record.provider_remaining,
                                )}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${rowStatus.className}`}
                              >
                                {record.provider_usage_percent !==
                                null
                                  ? `${record.provider_usage_percent}%`
                                  : rowStatus.label}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              {record.internal_limit !== null
                                ? `${formatNumber(
                                    record.internal_requests_reserved,
                                  )} / ${formatNumber(
                                    record.internal_limit,
                                  )}`
                                : formatNumber(
                                    record.internal_requests_reserved,
                                  )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                  No usage history is available yet.
                </div>
              )}
            </section>

            <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={20}
                  className="mt-0.5 shrink-0"
                />

                <div>
                  <p className="font-semibold">
                    Understanding these figures
                  </p>

                  <p className="mt-1 leading-6">
                    Provider usage is estimated from the stored daily limit and remaining quota. Tribe internal requests count reserved requests, which can include requests that later fail. A missing provider value means the quota has not been recorded; it does not mean zero usage. Historical accuracy depends on what your backend saved for each date.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}