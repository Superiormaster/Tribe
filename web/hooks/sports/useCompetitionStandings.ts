import { useCallback, useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

export interface CompetitionStanding {
  id: number;
  rank: number;

  team: {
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
  };

  played: number;
  wins: number;
  draws: number;
  losses: number;

  goals_for: number;
  goals_against: number;
  goal_difference: number;

  points: number;

  form?: string | null;
  status?: string | null;
  group_name?: string | null;
}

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
          console.log("competition standings", result);
          setData(result);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Unable to load competition standings."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadStandings();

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