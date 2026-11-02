"use client";

import { useCallback, useEffect, useState } from "react";

import {
  DEFAULT_CHART_METRIC,
  DEFAULT_REVENUE_PERIOD,
} from "@/utils/monetization/constants/monetization";

import { getRevenueChart } from "@/utils/monetization/services/monetization";

import type { CurrencyCode } from "@/utils/monetization/formatCurrency";

import type {
  ChartMetric,
  RevenueChartResponse,
  RevenuePeriod,
} from "@/utils/monetization/types/monetization";

interface UseRevenueChartOptions {
  currency: CurrencyCode;
}

interface UseRevenueChartReturn {
  data: RevenueChartResponse | null;

  period: RevenuePeriod;
  metric: ChartMetric;

  loading: boolean;
  error: string | null;

  setPeriod: (period: RevenuePeriod) => void;
  setMetric: (metric: ChartMetric) => void;

  refresh: () => Promise<void>;
  clearError: () => void;
}

export function useRevenueChart({
  currency,
}: UseRevenueChartOptions): UseRevenueChartReturn {
  const [data, setData] =
    useState<RevenueChartResponse | null>(null);

  const [period, setPeriod] =
    useState<RevenuePeriod>(DEFAULT_REVENUE_PERIOD);

  const [metric, setMetric] =
    useState<ChartMetric>(DEFAULT_CHART_METRIC);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const loadChart = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getRevenueChart({
        period,
        metric,
        currency,
      });

      setData(response);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load revenue analytics.";

      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [
    period,
    metric,
    currency,
  ]);

  useEffect(() => {
    void loadChart();
  }, [loadChart]);

  const refresh = useCallback(async () => {
    await loadChart();
  }, [loadChart]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    data,

    period,
    metric,

    loading,
    error,

    setPeriod,
    setMetric,

    refresh,
    clearError,
  };
}

export default useRevenueChart;