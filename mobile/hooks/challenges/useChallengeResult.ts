import { useCallback, useEffect, useState } from "react";

import {
  getMyChallengeResults,
  getChallengeResult,
} from "@/lib/challenges/results";

import type { ChallengeResult } from "@/utils/types/challenges";

type UseChallengeResultOptions = {
  resultId?: number | null;
  enabled?: boolean;
};

type UseChallengeResultResult = {
  result: ChallengeResult | null;
  results: ChallengeResult[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  refetchResults: () => Promise<void>;
};

export function useChallengeResult(
  options: UseChallengeResultOptions = {}
): UseChallengeResultResult {
  const {
    resultId = null,
    enabled = true,
  } = options;

  const [result, setResult] = useState<ChallengeResult | null>(null);
  const [results, setResults] = useState<ChallengeResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchResult = useCallback(async () => {
    if (!enabled || resultId === null) return;

    try {
      setLoading(true);
      setError(null);

      const data = await getChallengeResult(resultId);
      setResult(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge result.";

      setError(message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [resultId, enabled]);

  const fetchResults = useCallback(async () => {
    if (!enabled) return;

    try {
      setLoading(true);
      setError(null);

      const data = await getMyChallengeResults();
      setResults(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge results.";

      setError(message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (resultId !== null) {
      void fetchResult();
    }
  }, [resultId, fetchResult]);

  return {
    result,
    results,
    loading,
    error,
    refetch: fetchResult,
    refetchResults: fetchResults,
  };
}