"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getSeasons,
  getSeasonLeaderboard,
} from "@/lib/challenges/leaderboard";

import type {
  HeadToHeadSeasonSummary,
  HeadToHeadSeasonLeaderboardResponse,
} from "@/utils/types/challenges";

type UseLeaderboardOptions = {
  seasonId?: number | null;
  enabled?: boolean;
};

type UseLeaderboardResult = {
  seasons: HeadToHeadSeasonSummary[];

  leaderboard: HeadToHeadSeasonLeaderboardResponse | null;

  selectedSeason: HeadToHeadSeasonSummary | null;

  loading: boolean;

  seasonsLoading: boolean;

  leaderboardLoading: boolean;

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

  const [seasons, setSeasons] = useState<
    HeadToHeadSeasonSummary[]
  >([]);

  const [leaderboard, setLeaderboard] =
    useState<HeadToHeadSeasonLeaderboardResponse | null>(
      null
    );

  const [seasonsLoading, setSeasonsLoading] =
    useState(enabled);

  const [leaderboardLoading, setLeaderboardLoading] =
    useState(false);

  const [error, setError] = useState<string | null>(
    null
  );

  const fetchLeaderboard = useCallback(async () => {
    if (!enabled) {
      setSeasonsLoading(false);
      setLeaderboardLoading(false);
      return;
    }

    try {
      setError(null);

      setSeasonsLoading(true);

      const seasonsResponse = await getSeasons();

      const availableSeasons =
        seasonsResponse.seasons ?? [];

      setSeasons(availableSeasons);

      setSeasonsLoading(false);

      // No season selected yet.
      // The frontend should display the season selection screen.
      if (seasonId === null) {
        setLeaderboard(null);
        setLeaderboardLoading(false);
        return;
      }

      // Ensure the selected season exists in the available seasons.
      const selectedSeasonExists =
        availableSeasons.some(
          (season) => season.id === seasonId
        );

      if (!selectedSeasonExists) {
        setLeaderboard(null);
        setLeaderboardLoading(false);

        setError(
          "The selected season is unavailable."
        );

        return;
      }

      setLeaderboardLoading(true);

      const leaderboardData =
        await getSeasonLeaderboard(seasonId);

      setLeaderboard(leaderboardData);

    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load season leaderboard.";

      setError(message);

      setLeaderboard(null);

    } finally {
      setSeasonsLoading(false);
      setLeaderboardLoading(false);
    }
  }, [enabled, seasonId]);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  const selectedSeason =
    seasons.find(
      (season) => season.id === seasonId
    ) ?? null;

  return {
    seasons,

    leaderboard,

    selectedSeason,

    loading:
      seasonsLoading || leaderboardLoading,

    seasonsLoading,

    leaderboardLoading,

    error,

    refetch: fetchLeaderboard,
  };
}