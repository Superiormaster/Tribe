"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getChallengeSeasonHistory,
} from "@/lib/challenges/seasons";

import type {
  HeadToHeadSeason,
} from "@/utils/types/challenges";

export function useChallengeSeasonHistory(
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;

  const [seasons, setSeasons] = useState<HeadToHeadSeason[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChallengeSeasonHistory();

      setSeasons(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load season history.";

      setError(message);
      setSeasons([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  return {
    seasons,
    loading,
    error,
    refetch: fetchHistory,
  };
}