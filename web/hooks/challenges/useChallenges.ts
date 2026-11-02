"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getChallenges,
  type ChallengeListParams,
} from "@/lib/challenges/challenges";

import type { Challenge } from "@/utils/types/challenges";

type UseChallengesOptions = ChallengeListParams & {
  enabled?: boolean;
};

type UseChallengesResult = {
  challenges: Challenge[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useChallenges(
  options: UseChallengesOptions = {}
): UseChallengesResult {
  const {
    status,
    type,
    difficulty,
    enabled = true,
  } = options;

  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  const fetchChallenges = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChallenges({
        status,
        type,
        difficulty,
      });

      setChallenges(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenges.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [enabled, status, type, difficulty]);

  useEffect(() => {
    void fetchChallenges();
  }, [fetchChallenges]);

  return {
    challenges,
    loading,
    error,
    refetch: fetchChallenges,
  };
}