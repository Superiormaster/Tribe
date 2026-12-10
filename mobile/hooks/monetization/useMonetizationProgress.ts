import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getMonetizationProgress,
} from "@/utils/monetization/services/monetization";

import type {
  MonetizationProgressResponse,
} from "@/utils/monetization/types/monetization";

export function useMonetizationProgress() {
  const [progress, setProgress] =
    useState<MonetizationProgressResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const result = await getMonetizationProgress();

        setProgress(result);
      } catch (err: unknown) {
        console.error(
          "Failed to load monetization progress:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load monetization progress."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchProgress();
  }, [fetchProgress]);

  const refresh = useCallback(async () => {
    await fetchProgress(true);
  }, [fetchProgress]);

  return {
    progress,
    loading,
    refreshing,
    error,
    refresh,
  };
}

export default useMonetizationProgress;