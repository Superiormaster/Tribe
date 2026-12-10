import { useCallback, useEffect, useState } from "react";

import {
  getChallengeSeasons,
  getChallengeSeason,
} from "@/lib/challenges/seasons";

import type {
  HeadToHeadSeason,
} from "@/utils/types/challenges";

type UseChallengeSeasonOptions = {
  seasonId?: number | null;
  enabled?: boolean;
};

type UseChallengeSeasonResult = {
  season: HeadToHeadSeason | null;
  seasons: HeadToHeadSeason[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  refetchSeasons: () => Promise<void>;
};

export function useChallengeSeason(
  options: UseChallengeSeasonOptions = {}
): UseChallengeSeasonResult {
  const {
    seasonId = null,
    enabled = true,
  } = options;

  const [season, setSeason] =
    useState<HeadToHeadSeason | null>(null);

  const [seasons, setSeasons] =
    useState<HeadToHeadSeason[]>([]);

  const [loading, setLoading] = useState(
    enabled && seasonId !== null
  );

  const [error, setError] =
    useState<string | null>(null);

  const fetchSeason = useCallback(async () => {
    if (!enabled || seasonId === null) {
      setSeason(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getChallengeSeason(seasonId);

      setSeason(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load challenge season.";

      setError(message);
      setSeason(null);
    } finally {
      setLoading(false);
    }
  }, [enabled, seasonId]);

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
    } catch (err: unknown) {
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

  useEffect(() => {
    if (seasonId !== null) {
      void fetchSeason();
    } else {
      setSeason(null);
    }
  }, [seasonId, fetchSeason]);

  return {
    season,
    seasons,
    loading,
    error,
    refetch: fetchSeason,
    refetchSeasons: fetchSeasons,
  };
}