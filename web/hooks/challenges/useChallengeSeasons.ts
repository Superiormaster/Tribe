"use client";

import { useCallback, useEffect, useState } from "react";

import { getChallengeSeasons } from "@/lib/challenges/seasons";

import type {
  HeadToHeadSeason,
} from "@/utils/types/challenges";

export function useChallengeSeasons(
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;

  const [seasons, setSeasons] =
    useState<HeadToHeadSeason[]>([]);

  const [loading, setLoading] =
    useState(enabled);

  const [error, setError] =
    useState<string | null>(null);

  const fetchSeasons = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChallengeSeasons();

      setSeasons(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge seasons.";

      setError(message);
      setSeasons([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void fetchSeasons();
  }, [fetchSeasons]);

  return {
    seasons,
    loading,
    error,
    refetch: fetchSeasons,
  };
}