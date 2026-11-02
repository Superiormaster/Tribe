import { useCallback, useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

export interface CompetitionMatchesResponse {
  competition: {
    id: number;
    provider_id: number;
    name: string;
    short_name?: string;
    type?: string;
    logo_url?: string | null;
    country?: {
      id: number;
      name: string;
      code?: string;
      flag_url?: string | null;
    } | null;
    [key: string]: any;
  };

  season: number | null;

  counts: {
    live: number;
    upcoming: number;
    finished: number;
  };

  live: any[];
  upcoming: any[];
  results: any[];
}

interface UseCompetitionMatchesParams {
  competitionId: number | string | null | undefined;
  season?: number;
}

export function useCompetitionMatches({
  competitionId,
  season,
}: UseCompetitionMatchesParams) {
  const [data, setData] =
    useState<CompetitionMatchesResponse | null>(null);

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

    const loadMatches = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();

        if (season) {
          params.set("season", String(season));
        }

        const query = params.toString();

        const url =
          `${API_URL}/api/sports/competitions/${competitionId}/matches/` +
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
            `Failed to load competition matches (${response.status})`
          );
        }

        const result: CompetitionMatchesResponse =
          await response.json();

        if (!controller.signal.aborted) {
          console.log("competition matches", result);
          setData(result);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Unable to load competition matches."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadMatches();

    return () => {
      controller.abort();
    };
  }, [competitionId, season, refreshKey]);

  return {
    data,
    loading,
    error,
    refetch,
  };
}