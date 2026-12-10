import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { getPremiumAccess } from "@/lib/premium/api";

import { usePremiumStore } from "@/stores/premiumStore";

interface UsePremiumAccessResult {
  hasAccess: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePremiumAccess(
  premiumId: number | null
): UsePremiumAccessResult {
  const access = usePremiumStore(
    (state) =>
      premiumId
        ? state.access[premiumId]
        : undefined
  );

  const setAccess = usePremiumStore(
    (state) => state.setAccess
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!premiumId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getPremiumAccess(
        premiumId
      );

      setAccess(premiumId, result);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to check premium access.";

      setError(message);

      setAccess(premiumId, {
        premium_id: premiumId,
        has_access: false,
      });
    } finally {
      setLoading(false);
    }
  }, [premiumId, setAccess]);

  useEffect(() => {
    if (!premiumId) {
      return;
    }

    void refresh();
  }, [premiumId, refresh]);

  return {
    hasAccess: access?.has_access ?? false,
    loading,
    error,
    refresh,
  };
}