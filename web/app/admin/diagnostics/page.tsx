'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/utils/api';

type Diagnostic = {
  id: number;
  error_type: string;
  message: string;
  stack_trace: string;
  platform: string;
  app_version: string;
  build_variant: string;
  device_model: string;
  os_version: string;
  startup_stage: string;
  is_fatal: boolean;
  extra_data: Record<string, unknown>;
  occurred_at: string | null;
  created_at: string;
};

type PaginatedResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Diagnostic[];
};

type Filters = {
  error_type: string;
  platform: string;
  build_variant: string;
  is_fatal: string;
};

const API_URL = 'api/diagnostics/admin/';
const PAGE_SIZE = 20;
const REFRESH_INTERVAL = 30000;

const EMPTY_FILTERS: Filters = {
  error_type: '',
  platform: '',
  build_variant: '',
  is_fatal: '',
};

const ERROR_TYPES = [
  'JAVASCRIPT_ERROR',
  'UNHANDLED_PROMISE',
  'STARTUP',
  'REACT_ERROR',
  'NETWORK_ERROR',
  'NATIVE_ERROR',
  'MANUAL_REPORT',
  'UNKNOWN',
];

function formatDate(value: string | null) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleString();
}

function humanize(value: string) {
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function Badge({
  children,
  color = 'gray',
}: {
  children: React.ReactNode;
  color?: 'gray' | 'red' | 'green' | 'blue' | 'yellow';
}) {
  const colors = {
    gray: 'bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    green: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    yellow:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300',
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${colors[color]}`}
    >
      {children}
    </span>
  );
}

export default function AdminDiagnosticsPage() {
  const [reports, setReports] = useState<Diagnostic[]>([]);
  const [selectedReport, setSelectedReport] =
    useState<Diagnostic | null>(null);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const fetchReports = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError('');

      try {
        const params = new URLSearchParams();

        params.set('page', String(page));
        params.set('page_size', String(PAGE_SIZE));

        Object.entries(filters).forEach(([key, value]) => {
          if (value) {
            params.set(key, value);
          }
        });

        const response = (await apiRequest(
          `${API_URL}?${params.toString()}`,
        )) as PaginatedResponse;

        setReports(
          Array.isArray(response.results) ? response.results : [],
        );

        setTotalCount(
          typeof response.count === 'number' ? response.count : 0,
        );
      } catch (err) {
        console.error('Failed to load mobile diagnostics:', err);
        setError(
          'Unable to load diagnostic reports. Check your admin access and connection.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, filters],
  );

  useEffect(() => {
    fetchReports();

    const interval = window.setInterval(() => {
      fetchReports(false);
    }, REFRESH_INTERVAL);

    return () => window.clearInterval(interval);
  }, [fetchReports]);

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));

    setPage(1);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearch('');
    setPage(1);
  };

  const filteredReports = reports.filter((report) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      report.message,
      report.error_type,
      report.platform,
      report.build_variant,
      report.device_model,
      report.app_version,
    ]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  const fatalCount = reports.filter((report) => report.is_fatal).length;

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-zinc-950 dark:text-white sm:p-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-xs font-semibold uppercase tracking-wider text-green-600 dark:text-green-400">
                Diagnostic monitoring
              </span>
            </div>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Mobile Diagnostics
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Monitor errors and startup events reported by Tribe users
              across development, preview and production builds.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchReports(false)}
            disabled={refreshing || loading}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? 'Refreshing...' : '↻ Refresh reports'}
          </button>
        </header>

        {/* Summary */}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Total reports
            </p>

            <p className="mt-2 text-3xl font-bold">
              {totalCount.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              All matching reports
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Fatal reports on this page
            </p>

            <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
              {fatalCount}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Current page only
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Monitoring status
            </p>

            <p className="mt-2 text-xl font-bold text-green-600 dark:text-green-400">
              Automatic refresh
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Every 30 seconds while this page is open
            </p>
          </div>

        </section>

        {/* Filters */}

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Filter reports</h2>

            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Clear filters
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <select
              value={filters.error_type}
              onChange={(event) =>
                updateFilter('error_type', event.target.value)
              }
              className="rounded-xl border border-gray-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">All error types</option>

              {ERROR_TYPES.map((type) => (
                <option key={type} value={type}>
                  {humanize(type)}
                </option>
              ))}
            </select>

            <select
              value={filters.platform}
              onChange={(event) =>
                updateFilter('platform', event.target.value)
              }
              className="rounded-xl border border-gray-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">All platforms</option>
              <option value="android">Android</option>
              <option value="ios">iOS</option>
              <option value="web">Web</option>
            </select>

            <select
              value={filters.build_variant}
              onChange={(event) =>
                updateFilter('build_variant', event.target.value)
              }
              className="rounded-xl border border-gray-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">All builds</option>
              <option value="development">Development</option>
              <option value="preview">Preview</option>
              <option value="production">Production</option>
            </select>

            <select
              value={filters.is_fatal}
              onChange={(event) =>
                updateFilter('is_fatal', event.target.value)
              }
              className="rounded-xl border border-gray-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">All severity levels</option>
              <option value="true">Fatal only</option>
              <option value="false">Non-fatal only</option>
            </select>

          </div>

          <div className="mt-4">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search messages, devices, error types or app versions..."
              className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

        </section>

        {/* Error */}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* Reports */}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-4 dark:border-zinc-800">
            <div>
              <h2 className="font-semibold">Error reports</h2>

              <p className="mt-1 text-xs text-gray-500">
                Select a report to inspect its full diagnostic information.
              </p>
            </div>

            <Badge color="blue">
              {filteredReports.length} displayed
            </Badge>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Loading diagnostic reports...
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-3 text-4xl">✓</div>

              <h3 className="font-semibold">
                No diagnostic reports found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Reports will appear here when the app submits diagnostic
                events matching your filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[950px] text-left text-sm">

                <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-zinc-950 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-4">Error</th>
                    <th className="px-4 py-4">Type</th>
                    <th className="px-4 py-4">Platform</th>
                    <th className="px-4 py-4">Build</th>
                    <th className="px-4 py-4">Device</th>
                    <th className="px-4 py-4">Severity</th>
                    <th className="px-4 py-4">Reported</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

                  {filteredReports.map((report) => (
                    <tr
                      key={report.id}
                      onClick={() => setSelectedReport(report)}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          setSelectedReport(report);
                        }
                      }}
                      className="cursor-pointer transition hover:bg-indigo-50/50 dark:hover:bg-zinc-800/70"
                    >
                      <td className="max-w-[300px] px-4 py-4">
                        <p className="truncate font-medium">
                          {report.message || 'No error message'}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Report #{report.id}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {humanize(report.error_type)}
                      </td>

                      <td className="px-4 py-4 capitalize">
                        {report.platform || 'Unknown'}
                      </td>

                      <td className="px-4 py-4">
                        <Badge color="blue">
                          {humanize(report.build_variant || 'unknown')}
                        </Badge>
                      </td>

                      <td className="px-4 py-4">
                        <p>{report.device_model || 'Unknown device'}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {report.app_version || 'Unknown version'}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {report.is_fatal ? (
                          <Badge color="red">Fatal</Badge>
                        ) : (
                          <Badge color="green">Non-fatal</Badge>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">
                        {formatDate(report.created_at)}
                      </td>
                    </tr>
                  ))}

                </tbody>

              </table>

            </div>
          )}

          {/* Pagination */}

          {!loading && totalCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 p-4 dark:border-zinc-800">

              <p className="text-sm text-gray-500">
                Page {page} of {totalPages} · {totalCount.toLocaleString()} reports
              </p>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700"
                >
                  Next
                </button>

              </div>

            </div>
          )}

        </section>

      </div>

      {/* Details Modal */}

      {selectedReport && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedReport(null);
            }
          }}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="diagnostic-modal-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
          >

            {/* Modal Header */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">

              <div>
                <h2
                  id="diagnostic-modal-title"
                  className="text-xl font-bold"
                >
                  Diagnostic Details
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Report #{selectedReport.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                aria-label="Close details"
                className="rounded-lg border border-gray-200 px-3 py-2 text-lg hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                ×
              </button>

            </div>

            <div className="space-y-6 p-5">

              {/* Message */}

              <section>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge color="blue">
                    {humanize(selectedReport.error_type)}
                  </Badge>

                  {selectedReport.is_fatal ? (
                    <Badge color="red">Fatal error</Badge>
                  ) : (
                    <Badge color="green">Non-fatal</Badge>
                  )}
                </div>

                <h3 className="mb-2 text-sm font-semibold">
                  Error message
                </h3>

                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {selectedReport.message || 'No message provided'}
                </div>
              </section>

              {/* Device Information */}

              <section>
                <h3 className="mb-3 font-semibold">
                  Device and application
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">

                  {[
                    ['Platform', selectedReport.platform],
                    ['Device model', selectedReport.device_model],
                    ['Operating system', selectedReport.os_version],
                    ['App version', selectedReport.app_version],
                    ['Build variant', selectedReport.build_variant],
                    ['Startup stage', selectedReport.startup_stage],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-gray-200 p-3 dark:border-zinc-700"
                    >
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="mt-1 break-words text-sm font-medium">
                        {value || 'Not available'}
                      </p>
                    </div>
                  ))}

                </div>
              </section>

              {/* Dates */}

              <section>
                <h3 className="mb-3 font-semibold">
                  Report timestamps
                </h3>

                <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm dark:bg-zinc-950">

                  <p>
                    <span className="text-gray-500">Occurred at: </span>
                    {formatDate(selectedReport.occurred_at)}
                  </p>

                  <p>
                    <span className="text-gray-500">Received at: </span>
                    {formatDate(selectedReport.created_at)}
                  </p>

                </div>
              </section>

              {/* Stack Trace */}

              <section>
                <h3 className="mb-3 font-semibold">
                  Stack trace
                </h3>

                {selectedReport.stack_trace ? (
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-green-300">
                    {selectedReport.stack_trace}
                  </pre>
                ) : (
                  <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500 dark:bg-zinc-950">
                    No stack trace was provided.
                  </div>
                )}
              </section>

              {/* Extra Data */}

              <section>
                <h3 className="mb-3 font-semibold">
                  Additional diagnostic data
                </h3>

                <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-gray-50 p-4 font-mono text-xs leading-relaxed dark:bg-zinc-950">
                  {JSON.stringify(
                    selectedReport.extra_data ?? {},
                    null,
                    2,
                  )}
                </pre>
              </section>

            </div>

            {/* Modal Footer */}

            <div className="border-t border-gray-200 p-4 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="w-full rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Close details
              </button>
            </div>

          </div>

        </div>
      )}

    </main>
  );
}