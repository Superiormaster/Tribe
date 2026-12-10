import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type {
  Country,
} from "@/utils/sports/types/sports";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || ""
).replace(/\/+$/, "");

export interface TeamMatch {
  id: number;
  provider_id: number;

  homeTeam?: {
    id: number;
    provider_id?: number;
    name: string;
    logo_url?: string | null;
  };

  awayTeam?: {
    id: number;
    provider_id?: number;
    name: string;
    logo_url?: string | null;
  };

  home_team: {
    id: number;
    provider_id?: number;
    name: string;
    logo_url?: string | null;
  };

  away_team: {
    id: number;
    provider_id?: number;
    name: string;
    logo_url?: string | null;
  };

  competition?: {
    id: number;
    name: string;
    logo_url?: string | null;
    country?: Country | null;
    country_data?: Country | null;
  } | null;

  competition_country?: Country | null;
  country_data?: Country | null;

  kickoff_at: string;

  status: string;
  status_short?: string | null;
  status_long?: string | null;

  is_live: boolean;
  is_finished: boolean;
  is_postponed?: boolean;

  home_score: number | null;
  away_score: number | null;

  venue_name?: string | null;
  venue_city?: string | null;
}

interface TeamMatchesResponse {
  count: number;
  page: number;
  page_size: number;
  results: TeamMatch[];
}

interface UseTeamMatchesOptions {
  teamId?: string | number;
  page?: number;
  pageSize?: number;
  enabled?: boolean;
}

export function useTeamMatches({
  teamId,
  page = 1,
  pageSize = 20,
  enabled = true,
}: UseTeamMatchesOptions) {
  const [matches, setMatches] =
    useState<TeamMatch[]>([]);

  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] =
    useState<string | null>(null);

  const fetchMatches = useCallback(async () => {
    if (!teamId || !enabled) {
      setMatches([]);
      setCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });

      const response = await fetch(
        `${API_URL}/api/sports/teams/${teamId}/matches/?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to load team matches (${response.status})`
        );
      }

      const result: TeamMatchesResponse =
        await response.json();

      console.log("team matches", result);

      setMatches(result.results ?? []);
      setCount(result.count ?? 0);

    } catch (err) {
      setMatches([]);
      setCount(0);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load team matches."
      );

    } finally {
      setLoading(false);
    }
  }, [
    teamId,
    page,
    pageSize,
    enabled,
  ]);

  useEffect(() => {
    void fetchMatches();
  }, [fetchMatches]);

  return {
    matches,
    count,
    loading,
    error,
    refetch: fetchMatches,
  };
}