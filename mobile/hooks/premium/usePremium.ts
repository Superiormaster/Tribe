import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getPremium,
  getPremiums,
} from "@/lib/premium/api";

import type {
  CreatorPremium,
} from "@/lib/premium/types";

import { usePremiumStore } from "@/stores/premiumStore";

interface UsePremiumListResult {
  premiums: CreatorPremium[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

interface UsePremiumResult {
  premium: CreatorPremium | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePremium(): UsePremiumListResult {
  const premiums = usePremiumStore(
    (state) => state.premiums
  );

  const setPremiums = usePremiumStore(
    (state) => state.setPremiums
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getPremiums();

      setPremiums(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load premium content.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [setPremiums]);

  useEffect(() => {
    if (premiums.length === 0) {
      void refresh();
    }
  }, [premiums.length, refresh]);

  return {
    premiums,
    loading,
    error,
    refresh,
  };
}

export function usePremiumById(
  premiumId: number | null
): UsePremiumResult {
  const selectedPremium = usePremiumStore(
    (state) => state.selectedPremium
  );

  const setSelectedPremium = usePremiumStore(
    (state) => state.setSelectedPremium
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!premiumId) {
      setSelectedPremium(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const premium = await getPremium(premiumId);

      setSelectedPremium(premium);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load premium content.";

      setError(message);
      setSelectedPremium(null);
    } finally {
      setLoading(false);
    }
  }, [premiumId, setSelectedPremium]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    premium:
      selectedPremium?.id === premiumId
        ? selectedPremium
        : null,
    loading,
    error,
    refresh,
  };
}