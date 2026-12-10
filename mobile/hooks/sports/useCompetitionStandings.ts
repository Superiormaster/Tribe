import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type {
  StandingRow,
} from "@/utils/sports/types/sports";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export type CompetitionStanding = StandingRow;

export interface CompetitionStandingsResponse {
  competition: number;
  season: number;
  count: number;
  results: CompetitionStanding[];
  cached?: boolean;
}

interface UseCompetitionStandingsParams {
  competitionId: number | string | null | undefined;
  season?: number;
  group?: string;
}

export function useCompetitionStandings({
  competitionId,
  season,
  group,
}: UseCompetitionStandingsParams) {
  const [data, setData] =
    useState<CompetitionStandingsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!competitionId) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const loadStandings = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();

        if (season) {
          params.set("season", String(season));
        }

        if (group?.trim()) {
          params.set("group", group.trim());
        }

        const query = params.toString();

        const url =
          `${API_URL}/api/sports/competitions/${competitionId}/standings/` +
          (query ? `?${query}` : "");

        const response = await fetch(url, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Failed to load competition standings (${response.status})`
          );
        }

        const result: CompetitionStandingsResponse =
          await response.json();

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (err: unknown) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load competition standings."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadStandings();

    return () => {
      controller.abort();
    };
  }, [competitionId, season, group, refreshKey]);

  return {
    data,
    loading,
    error,
    refetch,
  };
}