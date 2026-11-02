"use client";

import { useCallback, useEffect, useState } from "react";

import { getMyPremiums } from "@/lib/premium/api";

import type {
  CreatorPremium,
} from "@/lib/premium/types";

interface UseMyPremiumsResult {
  premiums: CreatorPremium[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useMyPremiums(): UseMyPremiumsResult {
  const [premiums, setPremiums] = useState<
    CreatorPremium[]
  >([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<
    string | null
  >(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getMyPremiums();

      setPremiums(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load your premium content.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    premiums,
    loading,
    error,
    refresh,
  };
}