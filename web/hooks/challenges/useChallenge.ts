"use client";

import { useCallback, useEffect, useState } from "react";

import { getChallenge } from "@/lib/challenges/challenges";

import type { Challenge } from "@/utils/types/challenges";

type UseChallengeOptions = {
  enabled?: boolean;
};

type UseChallengeResult = {
  challenge: Challenge | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useChallenge(
  challengeId: number | null,
  options: UseChallengeOptions = {}
): UseChallengeResult {
  const {
    enabled = true,
  } = options;

  const [challenge, setChallenge] =
    useState<Challenge | null>(null);

  const [loading, setLoading] =
    useState<boolean>(enabled && challengeId !== null);

  const [error, setError] =
    useState<string | null>(null);

  const fetchChallenge = useCallback(async () => {
    if (!enabled || challengeId === null) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChallenge(challengeId);

      setChallenge(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge.";

      setError(message);
      setChallenge(null);
    } finally {
      setLoading(false);
    }
  }, [challengeId, enabled]);

  useEffect(() => {
    void fetchChallenge();
  }, [fetchChallenge]);

  return {
    challenge,
    loading,
    error,
    refetch: fetchChallenge,
  };
}