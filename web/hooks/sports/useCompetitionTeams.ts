import { useCallback, useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

export interface CompetitionTeam {
  id: number;
  provider_id: number;
  name: string;
  short_name?: string | null;
  code?: string | null;
  logo_url?: string | null;

  country?: {
    id: number;
    name: string;
    code?: string | null;
    flag_url?: string | null;
  } | null;

  [key: string]: any;
}

export interface CompetitionTeamsResponse {
  competition: number;
  competition_provider_id: number;
  competition_name: string;
  season: number;
  count: number;
  results: CompetitionTeam[];
}

interface UseCompetitionTeamsParams {
  competitionId: number | string | null | undefined;
  season?: number;
}

export function useCompetitionTeams({
  competitionId,
  season,
}: UseCompetitionTeamsParams) {
  const [data, setData] =
    useState<CompetitionTeamsResponse | null>(null);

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

    const loadTeams = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();

        if (season) {
          params.set("season", String(season));
        }

        const query = params.toString();

        const url =
          `${API_URL}/api/sports/competitions/${competitionId}/teams/` +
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
            `Failed to load competition teams (${response.status})`
          );
        }

        const result: CompetitionTeamsResponse =
          await response.json();

        if (!controller.signal.aborted) {
          console.log("competition teams", result);
          setData(result);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load competition teams."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadTeams();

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