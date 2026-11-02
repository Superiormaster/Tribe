"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type {
  CompetitionLeaderboards,
  LeaderboardCompetition,
  LeaderboardSeason,
  TopAssist,
  TopScorer,
} from "@/utils/sports/types/sports";

interface UseCompetitionLeaderboardsOptions {
  competitionId?: string;
  season?: string;
  enabled?: boolean;
}

interface UseCompetitionLeaderboardsReturn {
  competition: LeaderboardCompetition | null;
  availableSeasons: LeaderboardSeason[];
  selectedSeason: LeaderboardSeason | null;
  scorers: TopScorer[];
  assists: TopAssist[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export function useCompetitionLeaderboards({
  competitionId,
  season,
  enabled = true,
}: UseCompetitionLeaderboardsOptions): UseCompetitionLeaderboardsReturn {
  const [competition, setCompetition] =
    useState<LeaderboardCompetition | null>(null);

  const [availableSeasons, setAvailableSeasons] =
    useState<LeaderboardSeason[]>([]);

  const [selectedSeason, setSelectedSeason] =
    useState<LeaderboardSeason | null>(null);

  const [scorers, setScorers] =
    useState<TopScorer[]>([]);

  const [assists, setAssists] =
    useState<TopAssist[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchLeaderboards = useCallback(async () => {
    if (!competitionId || !enabled) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();

      if (season) {
        params.set("season", season);
      }

      const query = params.toString();

      const url =
        `${API_URL}/api/sports/competitions/${competitionId}/leaderboards/` +
        (query ? `?${query}` : "");

      const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      });

      if (!response.ok) {
        const body = await response.text();

        throw new Error(
          `Failed to fetch leaderboards (${response.status}): ${body}`
        );
      }

      const data: CompetitionLeaderboards =
        await response.json();
      console.log("sports player", data)

      setCompetition(data.competition ?? null);

      setAvailableSeasons(
        data.available_seasons ?? []
      );

      setSelectedSeason(
        data.selected_season ?? null
      );

      setScorers(
        data.top_scorers ?? []
      );

      setAssists(
        data.top_assists ?? []
      );

    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load competition leaderboards.";

      setError(message);
      setScorers([]);
      setAssists([]);
      setCompetition(null);
      setSelectedSeason(null);

    } finally {
      setLoading(false);
    }
  }, [
    competitionId,
    season,
    enabled,
  ]);

  useEffect(() => {
    fetchLeaderboards();
  }, [fetchLeaderboards]);

  return {
    competition,
    availableSeasons,
    selectedSeason,
    scorers,
    assists,
    loading,
    error,
    refetch: fetchLeaderboards,
  };
}