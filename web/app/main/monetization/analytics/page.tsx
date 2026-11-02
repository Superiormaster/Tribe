"use client";

import {
  ArrowLeft,
  BarChart3,
  CircleHelp,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { useMemo } from "react";

import { useNavigation } from "@/utils/useNavigation";

import RevenueChart from "@/components/monetization/RevenueChart";
import CurrencySelector from "@/components/monetization/CurrencySelector";

import { useMonetization } from "@/hooks/monetization/useMonetization";
import { useRevenueChart } from "@/hooks/monetization/useRevenueChart";

import { formatCurrency } from "@/utils/monetization/formatCurrency";

export default function MonetizationAnalyticsPage() {
  const { back } = useNavigation();

  const {
    currency,
    setCurrency,
  } = useMonetization();

  const currentCurrency = currency;

  const {
    data: revenueData,
    period: revenuePeriod,
    metric: revenueMetric,
    loading: revenueLoading,
    error: revenueError,
    setPeriod: setRevenuePeriod,
    setMetric: setRevenueMetric,
    refresh: refreshRevenue,
  } = useRevenueChart({
    currency: currentCurrency,
  });

  const chartData =
    revenueData?.data ?? [];

  const analytics = useMemo(() => {
    if (!chartData.length) {
      return {
        total: 0,
        previous: 0,
        change: 0,
        average: 0,
      };
    }

    const values = chartData.map(
      (item: any) =>
        Number(
          item.value ??
          item.amount ??
          item.revenue ??
          0
        )
    );

    const total = values.reduce(
      (sum, value) => sum + value,
      0
    );

    const midpoint =
      Math.floor(values.length / 2);

    const currentValues =
      values.slice(midpoint);

    const previousValues =
      values.slice(0, midpoint);

    const currentTotal =
      currentValues.reduce(
        (sum, value) => sum + value,
        0
      );

    const previousTotal =
      previousValues.reduce(
        (sum, value) => sum + value,
        0
      );

    const change =
      previousTotal > 0
        ? ((currentTotal -
            previousTotal) /
            previousTotal) *
          100
        : 0;

    return {
      total,
      previous: previousTotal,
      change,
      average:
        values.length > 0
          ? total / values.length
          : 0,
    };
  }, [chartData]);

  const handleRefresh = async () => {
    await refreshRevenue();
  };

  return (
    <main className="min-h-screen bg-gray-200 text-gray-700 dark:bg-[#0D0D0D] dark:text-white">
      {/* Header */}
      <header className="border-b border-black/[0.06] bg-gray-200 dark:border-white/[0.07] dark:bg-gray-900">
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={back}
                aria-label="Go back"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.08] bg-white/[0.04] text-gray-600 transition hover:bg-white/[0.08] dark:border-white/[0.08] dark:text-white/50 dark:hover:bg-white/[0.06]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-600/10 dark:bg-[#FFD84D]/10">
                <BarChart3 className="h-5 w-5 text-yellow-600 dark:text-[#FFD84D]" />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-gray-800 dark:text-white">
                  Earnings Analytics
                </h1>

                <p className="mt-1 text-xs text-gray-600 dark:text-white/40">
                  Track your creator revenue and performance.
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={revenueLoading}
                aria-label="Refresh analytics"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.08] bg-white/[0.04] text-gray-600 transition hover:bg-white/[0.08] disabled:opacity-40 dark:border-white/[0.08] dark:text-white/50 dark:hover:bg-white/[0.06]"
              >
                <RefreshCw
                  className={[
                    "h-4 w-4",
                    revenueLoading
                      ? "animate-spin"
                      : "",
                  ].join(" ")}
                />
              </button>

              <CurrencySelector
                value={currentCurrency}
                onChange={setCurrency}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Total */}
          <div className="rounded-2xl border border-black/[0.06] bg-white/50 p-5 dark:border-white/[0.07] dark:bg-[#121212]">
            <p className="text-xs text-gray-500 dark:text-white/35">
              Period revenue
            </p>

            <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {formatCurrency(
                analytics.total,
                currentCurrency
              )}
            </p>

            <p className="mt-2 text-[11px] text-gray-500 dark:text-white/30">
              Based on the selected analytics period
            </p>
          </div>

          {/* Average */}
          <div className="rounded-2xl border border-black/[0.06] bg-white/50 p-5 dark:border-white/[0.07] dark:bg-[#121212]">
            <p className="text-xs text-gray-500 dark:text-white/35">
              Average per interval
            </p>

            <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              {formatCurrency(
                analytics.average,
                currentCurrency
              )}
            </p>

            <p className="mt-2 text-[11px] text-gray-500 dark:text-white/30">
              Average across the displayed data points
            </p>
          </div>

          {/* Growth */}
          <div className="rounded-2xl border border-black/[0.06] bg-white/50 p-5 dark:border-white/[0.07] dark:bg-[#121212]">
            <p className="text-xs text-gray-500 dark:text-white/35">
              Period change
            </p>

            <div className="mt-2 flex items-center gap-2">
              {analytics.change >= 0 ? (
                <TrendingUp className="h-5 w-5 text-emerald-400" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-400" />
              )}

              <p
                className={[
                  "text-2xl font-bold tracking-tight",
                  analytics.change >= 0
                    ? "text-emerald-400"
                    : "text-red-400",
                ].join(" ")}
              >
                {analytics.change >= 0
                  ? "+"
                  : ""}
                {analytics.change.toFixed(1)}%
              </p>
            </div>

            <p className="mt-2 text-[11px] text-gray-500 dark:text-white/30">
              Compared with the previous part of this period
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="mt-5">
          <RevenueChart
            data={chartData}
            currency={currentCurrency}
            period={revenuePeriod}
            metric={revenueMetric}
            loading={revenueLoading}
            error={revenueError}
            onPeriodChange={setRevenuePeriod}
            onMetricChange={setRevenueMetric}
            onRetry={refreshRevenue}
          />
        </div>

        {/* Information */}
        <div className="mt-5 rounded-2xl border border-black/[0.06] bg-white/50 p-4 dark:border-white/[0.07] dark:bg-[#121212]">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFD84D]/10">
              <CircleHelp className="h-4 w-4 text-[#FFD84D]" />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-800 dark:text-white">
                About your analytics
              </h2>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-white/35">
                Analytics are based on the monetization data
                available for your selected period and currency.
                Revenue figures may change as eligible activity
                is processed and finalized.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}