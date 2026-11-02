"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CompetitionTable,
  StandingRow,
} from "@/utils/sports/types/sports";

interface UseStandingsOptions {
  competitionId?: string;
  season?: string;
  enabled?: boolean;
}

interface UseStandingsReturn {
  standings: StandingRow[];
  competition: CompetitionTable["competition"] | null;
  season: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export function useStandings({
  competitionId,
  season,
  enabled = true,
}: UseStandingsOptions): UseStandingsReturn {
  const [standings, setStandings] =
    useState<StandingRow[]>([]);

  const [competition, setCompetition] =
    useState<CompetitionTable["competition"] | null>(null);

  const [currentSeason, setCurrentSeason] =
    useState<string | null>(season ?? null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const fetchStandings = useCallback(async () => {
    if (!competitionId || !enabled) {
      return;
    }

    setLoading(true);
    setError(null);
    setCurrentSeason(season ?? null);

    try {
      const params = new URLSearchParams();

      if (season) {
        params.set("season", season);
      }

      const query = params.toString();

      const url =
        `${API_URL}/api/sports/competitions/${competitionId}/standings/` +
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
          `Failed to fetch standings (${response.status}): ${body}`
        );
      }

      const data = await response.json();
      console.log("standings", data)

      setStandings(
        data.results ??
        data.standings ??
        []
      );

      setCurrentSeason(
        data.season
          ? String(data.season)
          : season ?? null
      );

      // The backend currently returns the competition ID,
      // not the complete competition object.
      setCompetition(
        data.competition ?? null
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load standings.";

      setError(message);
      setStandings([]);
      setCompetition(null);
    } finally {
      setLoading(false);
    }
  }, [
    competitionId,
    season,
    enabled,
  ]);

  useEffect(() => {
    void fetchStandings();
  }, [fetchStandings]);

  return {
    standings,
    competition,
    season: currentSeason,
    loading,
    error,
    refetch: fetchStandings,
  };
}