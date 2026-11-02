"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getSeasonLeaderboard,
  getMySeasonLeaderboard,
} from "@/lib/challenges/leaderboard";

import type {
  HeadToHeadLeaderboard,
  HeadToHeadSeasonPlayer,
} from "@/utils/types/challenges";

type UseLeaderboardOptions = {
  seasonId?: number | null;
  enabled?: boolean;
};

type UseLeaderboardResult = {
  leaderboard: HeadToHeadLeaderboard | null;
  myRank: HeadToHeadSeasonPlayer | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useLeaderboard(
  options: UseLeaderboardOptions = {}
): UseLeaderboardResult {
  const {
    seasonId = null,
    enabled = true,
  } = options;

  const [leaderboard, setLeaderboard] =
    useState<HeadToHeadLeaderboard | null>(null);

  const [myRank, setMyRank] =
    useState<HeadToHeadSeasonPlayer | null>(null);

  const [loading, setLoading] = useState(
    enabled && seasonId !== null
  );

  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    if (!enabled || seasonId === null) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [leaderboardData, myRankData] = await Promise.all([
        getSeasonLeaderboard(seasonId),
        getMySeasonLeaderboard(seasonId),
      ]);

      setLeaderboard(leaderboardData);
      setMyRank(myRankData);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load season leaderboard.";

      setError(message);
      setLeaderboard(null);
      setMyRank(null);
    } finally {
      setLoading(false);
    }
  }, [enabled, seasonId]);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  return {
    leaderboard,
    myRank,
    loading,
    error,
    refetch: fetchLeaderboard,
  };
}