"use client";

import { useCallback, useEffect, useState } from "react";

import { getMonetizationOverview } from "@/utils/monetization/services/monetization";

import type { CurrencyCode } from "@/utils/monetization/formatCurrency";

import type {
  MonetizationDashboardResponse,
  MonetizationDashboard,
  MonetizationStatus,
  Wallet,
  RevenueSource,
  RevenueChartResponse,
  MonetizedContent,
  AudienceReward,
  CreatorGoal,
  MonetizationInsight,
} from "@/utils/monetization/types/monetization";

interface UseMonetizationReturn {
  dashboard: MonetizationDashboard | null;
  wallet: Wallet | null;
  monetization: MonetizationStatus | null;

  revenueSources: RevenueSource[];
  chart: RevenueChartResponse | null;
  topContent: MonetizedContent[];
  audienceRewards: AudienceReward[];

  goal: CreatorGoal | null;
  insights: MonetizationInsight[];

  loading: boolean;
  refreshing: boolean;
  error: string | null;

  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => Promise<void>;

  refresh: () => Promise<void>;
  clearError: () => void;
}

export function useMonetization(): UseMonetizationReturn {
  const [dashboard, setDashboard] =
    useState<MonetizationDashboard | null>(null);
  
  const [monetization, setMonetization] =
    useState<MonetizationStatus | null>(null);

  const [wallet, setWallet] =
    useState<Wallet | null>(null);

  const [revenueSources, setRevenueSources] =
    useState<RevenueSource[]>([]);

  const [chart, setChart] =
    useState<RevenueChartResponse | null>(null);

  const [topContent, setTopContent] =
    useState<MonetizedContent[]>([]);

  const [audienceRewards, setAudienceRewards] =
    useState<AudienceReward[]>([]);

  const [goal, setGoal] =
    useState<CreatorGoal | null>(null);

  const [insights, setInsights] =
    useState<MonetizationInsight[]>([]);

  const [currency, setCurrencyState] =
    useState<CurrencyCode>("NGN");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const loadMonetization = useCallback(
    async (
      selectedCurrency?: CurrencyCode,
      isRefresh = false
    ) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response: Awaited<
          ReturnType<typeof getMonetizationOverview>
        > = await getMonetizationOverview(
          selectedCurrency
        );

        setDashboard(
          response.dashboard
        );
  
        setMonetization(
          response.monetization ?? null
        );

        setWallet(
          response.wallet
        );

        setRevenueSources(
          response.revenueSources ?? []
        );

        setChart(
          response.chart ?? null
        );

        setTopContent(
          response.topContent ?? []
        );

        setAudienceRewards(
          response.audienceRewards ?? []
        );

        setGoal(
          response.goal ?? null
        );

        setInsights(
          response.insights ?? []
        );

        if (response.dashboard?.currency) {
          setCurrencyState(
            response.dashboard.currency as CurrencyCode
          );
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load monetization data.";

        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadMonetization();
  }, [loadMonetization]);

  const setCurrency = useCallback(
    async (nextCurrency: CurrencyCode) => {
      if (nextCurrency === currency) {
        return;
      }

      setCurrencyState(
        nextCurrency
      );

      await loadMonetization(
        nextCurrency,
        true
      );
    },
    [
      currency,
      loadMonetization,
    ]
  );

  const refresh = useCallback(
    async () => {
      await loadMonetization(
        currency,
        true
      );
    },
    [
      currency,
      loadMonetization,
    ]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    dashboard,
    wallet,
    monetization,

    revenueSources,
    chart,
    topContent,
    audienceRewards,

    goal,
    insights,

    loading,
    refreshing,
    error,

    currency,
    setCurrency,

    refresh,
    clearError,
  };
}

export default useMonetization;