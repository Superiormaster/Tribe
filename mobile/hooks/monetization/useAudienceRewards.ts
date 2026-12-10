import { useCallback, useEffect, useState } from "react";

import { apiRequest } from "@/utils/api";

import type {
  AudienceReward,
} from "@/utils/monetization/types/monetization";

import type {
  CurrencyCode,
} from "@/utils/monetization/formatCurrency";

interface UseAudienceRewardsOptions {
  currency: CurrencyCode;
}

interface ConversionRate {
  base_currency: string;
  target_currency: string;
  rate: string;
}

export function useAudienceRewards({
  currency,
}: UseAudienceRewardsOptions) {
  const [rewards, setRewards] = useState<AudienceReward[]>([]);

  const [conversionRate, setConversionRate] =
    useState<ConversionRate | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchRewards = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiRequest(
        `/api/wallets/rewards/?currency=${encodeURIComponent(currency)}`
      );

      const data = response?.results ?? response ?? [];

      setRewards(Array.isArray(data) ? data : []);

      setConversionRate(
        response?.conversion_rate ?? null
      );
    } catch (err: unknown) {
      console.error("Failed to load audience rewards:", err);

      setError("Failed to load audience rewards.");

      setRewards([]);
      setConversionRate(null);
    } finally {
      setLoading(false);
    }
  }, [currency]);

  useEffect(() => {
    void fetchRewards();
  }, [fetchRewards]);

  return {
    rewards,
    conversionRate,
    loading,
    error,
    refresh: fetchRewards,
  };
}