"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getPayouts,
} from "@/utils/monetization/services/monetization";

import type {
  Payout,
} from "@/utils/monetization/types/monetization";

interface UsePayoutsOptions {
  pageSize?: number;
  status?: string;
}

interface UsePayoutsReturn {
  payouts: Payout[];
  count: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePayouts(
  options: UsePayoutsOptions = {}
): UsePayoutsReturn {
  const [
    payouts,
    setPayouts,
  ] = useState<Payout[]>([]);

  const [
    count,
    setCount,
  ] = useState(0);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState<string | null>(null);

  const refresh = useCallback(
    async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await getPayouts({
          page: 1,
          pageSize:
            options.pageSize ?? 5,
          status: options.status,
        });

        setPayouts(
          response.results ?? []
        );

        setCount(
          response.count ?? 0
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load payouts.";

        setError(message);
        setPayouts([]);
        setCount(0);
      } finally {
        setLoading(false);
      }
    },
    [
      options.pageSize,
      options.status,
    ]
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    payouts,
    count,
    loading,
    error,
    refresh,
  };
}

export default usePayouts;